import contextlib
import io
import json
from pathlib import Path
import tempfile
import unittest

import numpy as np

from voice.colab.render_narration_colab import (
    BatchItem, _NarrationJob, _stitch_job_if_ready, parse_args,
    read_wav_float32, stitch_batches, write_wav_atomic,
)
from voice.join_qa import (
    digest, layout, qa_dir, receipt_for_existing, scan, write_receipt,
)


class JoinQATest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.master = self.root / "narration.wav"
        self.sr = 16000

    def tone(self, hz=140, amp=.16, seconds=2, quiet=.15, sr=None):
        sr = sr or self.sr
        t = np.arange(round(sr*seconds))/sr
        audio = (amp*np.sin(2*np.pi*hz*t)).astype(np.float32)
        n = round(sr*quiet)
        if n:
            audio[:n] = audio[-n:] = 0
        return audio

    def stitch(self, data, gap=180, fade=25, counts=None, rates=None):
        paths = []
        for i, samples in enumerate(data, 1):
            p = self.root / f"batch_{i:03d}.wav"
            write_wav_atomic(p, samples, rates[i-1] if rates else self.sr)
            paths.append(p)
        lengths = []
        stitch_batches(paths, self.master, target_sr=self.sr, target_channels=1,
                       gap_ms=gap, crossfade_ms=fade, wav_bits=16, batch_lengths=lengths)
        return write_receipt(self.master, self.sr, lengths, counts or [8]*len(data), gap, fade)

    def flags(self, report, i=0):
        return {f["code"] for f in report["joins"][i]["flags"]}

    def test_clean_seam_and_single_batch(self):
        self.stitch([self.tone(), self.tone()])
        report = scan(self.master)
        self.assertEqual(report["status"], "no_flags")
        self.assertEqual(report["asr_status"], "not_checked")
        self.assertFalse((qa_dir(self.master) / "review.wav").exists())
        self.stitch([self.tone()])
        self.assertEqual(scan(self.master)["status"], "no_joins")

    def test_level_pitch_pace_pause_and_review_reel(self):
        self.stitch([self.tone(), self.tone(hz=260, amp=.035, quiet=.65), self.tone(hz=260, amp=.035, quiet=.15)],
                    counts=[8, 16, 16])
        report = scan(self.master)
        self.assertTrue({"level_jump", "pitch_jump", "pace_change", "long_pause"}.issubset(self.flags(report)))
        self.assertEqual(report["flagged_count"], 2)
        self.assertEqual(report["joins"][0]["start_sample"], 32000)
        clip = report["reel_clips"][0]
        master, _ = read_wav_float32(self.master)
        reel, _ = read_wav_float32(qa_dir(self.master) / "review.wav")
        np.testing.assert_array_equal(reel[:round(clip["reel_end_s"]*self.sr)], master[round(clip["source_start_s"]*self.sr):round(clip["source_end_s"]*self.sr)])
        clip2 = report["reel_clips"][1]
        self.assertAlmostEqual(clip2["reel_start_s"] - clip["reel_end_s"], .4)
        np.testing.assert_array_equal(reel[round(clip2["reel_start_s"]*self.sr):], master[round(clip2["source_start_s"]*self.sr):round(clip2["source_end_s"]*self.sr)])
        self.stitch([self.tone(), self.tone()])
        self.assertEqual(scan(self.master)["flagged_count"], 0)
        self.assertFalse((qa_dir(self.master) / "review.wav").exists())

    def test_click_and_silence(self):
        self.stitch([self.tone(), np.zeros(32000, dtype=np.float32)], gap=0, fade=0)
        audio, _ = read_wav_float32(self.master)
        audio[32000] = .8
        write_wav_atomic(self.master, audio, self.sr)
        write_receipt(self.master, self.sr, [32000, 32000], [8, 8], 0, 0)
        report = scan(self.master)
        self.assertIn("possible_click", self.flags(report))
        self.assertIn("right_no_active_audio", self.flags(report))

    def test_crossfade_and_resampling_match_actual_layout(self):
        receipt = self.stitch([self.tone(sr=22050, seconds=1.11), self.tone(seconds=.1), self.tone()],
                              gap=0, fade=150, rates=[22050, self.sr, self.sr])
        rows = json.loads(receipt.read_text())["batches"]
        report = scan(self.master)
        self.assertEqual(report["join_count"], 2)
        self.assertEqual(rows[-1]["end_sample"], len(read_wav_float32(self.master)[0]))
        self.assertEqual(layout([100, 15], 1000, 0, 30), [(0, 100), (85, 100)])

    def test_exact_alignment_marks_missing_or_extra_words(self):
        self.stitch([self.tone(), self.tone()])
        timing = self.root / "timing.json"
        data = {"audio_sha256": digest(self.master), "duration_seconds": 4.18,
                "words": [{"start": 1.5, "end": 1.7}, {"start": 2.3, "end": 2.5}],
                "mismatches": [{"asr_range": [1, 1], "script": ["missing"], "asr": []},
                               {"asr_range": [1, 2], "script": [], "asr": ["extra"]}]}
        timing.write_text(json.dumps(data))
        report = scan(self.master, timing_path=timing)
        self.assertTrue({"possible_missing_words", "possible_extra_words"}.issubset(self.flags(report)))
        data["audio_sha256"] = "wrong"
        timing.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError, "stale"):
            scan(self.master, timing_path=timing)

    def test_receipt_rejects_changed_master_and_bad_offsets(self):
        receipt = self.stitch([self.tone(), self.tone()])
        payload = json.loads(receipt.read_text())
        payload["batches"][1]["start_sample"] += 1
        receipt.write_text(json.dumps(payload))
        with self.assertRaisesRegex(ValueError, "layout"):
            scan(self.master)
        write_receipt(self.master, self.sr, [32000, 32000], [8, 8], 180, 25)
        audio, _ = read_wav_float32(self.master)
        write_wav_atomic(self.master, audio*.95, self.sr)
        with self.assertRaisesRegex(ValueError, "exact narration"):
            scan(self.master)

    def test_runner_automatic_and_skip(self):
        self.stitch([self.tone(), self.tone(hz=260, amp=.035)])
        job = _NarrationJob("test", [BatchItem(i, "a b c d e f g h", 8, 15, 2)
                                    for i in (1, 2)], self.master, self.root,
                            self.root/"manifest.json", {}, 1, "test", True)
        with contextlib.redirect_stdout(io.StringIO()):
            _stitch_job_if_ready(job, parse_args(["--sample-rate", str(self.sr), "--instruct", "test"]))
        self.assertTrue((qa_dir(self.master)/"report.json").exists())
        self.assertTrue((qa_dir(self.master)/"review.wav").exists())
        with contextlib.redirect_stdout(io.StringIO()):
            _stitch_job_if_ready(job, parse_args(["--sample-rate", str(self.sr), "--instruct", "test", "--skip-join-qa"]))
        self.assertTrue((qa_dir(self.master)/"stitch.json").exists())
        self.assertFalse((qa_dir(self.master)/"report.json").exists())
        self.assertFalse((qa_dir(self.master)/"review.wav").exists())

    def test_legacy_requires_exact_reconstruction(self):
        receipt = self.stitch([self.tone(), self.tone()])
        receipt.unlink()
        manifest = self.root / "manifest.json"
        manifest.write_text(json.dumps({"batches": [{"index": i, "filename": f"batch_{i:03d}.wav", "word_count": 8}
                                                     for i in (1,2)]}))
        with self.assertRaisesRegex(ValueError, "exactly reproduced"):
            receipt_for_existing(self.master, manifest, 350, 25, 16)
        self.assertFalse(receipt.exists())
        self.assertEqual(receipt_for_existing(self.master, manifest, 180, 25, 16), receipt)
        self.assertEqual(scan(self.master)["status"], "no_flags")


if __name__ == "__main__":
    unittest.main()
