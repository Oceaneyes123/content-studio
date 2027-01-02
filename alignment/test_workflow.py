import contextlib
import io
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import wave

from alignment.align_narration import build_timing, main, sha256
from skills.scriptwriting.script_text import parse_script_text
from voice.colab.render_narration_colab import _resolve_voice_settings, parse_args


class ContentStudioWorkflowTest(unittest.TestCase):
    def test_script_formats(self):
        scripts = {
            "Plain text.\n\nSecond paragraph.": "Plain text.\n\nSecond paragraph.",
            "# Episode\n\n## Visuals\nSkip this.\n## Narration\n[0-2] Speak this.\n## Notes\nSkip this.": "Speak this.",
            "# Episode\n## Mga sanggunian\nSources here.\n## Salaysay\nBakit nga ba?": "Bakit nga ba?",
            "# Episode\n## Hakbang 2 · Draft na salaysay\nIto iyon.": "Ito iyon.",
            "# Episode\n**Narrator** · One.\n**Maya** · Two.\n**Narrator** · Three.": "One.\n\nThree.",
            "# Preview\n## Visuals\nSkip this.": "",
        }
        for raw, spoken in scripts.items():
            with self.subTest(raw=raw):
                self.assertEqual(parse_script_text(raw), spoken)

    def test_portable_voice_profile_uses_recording_and_transcript(self):
        profile_path = Path("voice/voice-profiles/bakit-nga-ba/reid.json")
        args = parse_args(["--profile", str(profile_path)])
        with patch("voice.colab.render_narration_colab.resolve_voicestudio_voice") as local_profile:
            profile = _resolve_voice_settings(args)
        local_profile.assert_not_called()
        self.assertEqual(profile["voice_id"], "5a14e5ad")
        self.assertEqual(profile["ref_audio_path"], profile_path.with_name("reid.mp3"))
        self.assertTrue(profile["use_prompt_continuation"])

    def test_unmatched_words_keep_measured_time_and_text(self):
        fitted = build_timing("Bákit nga ba?", [{"words": [
            {"word": " bakit", "start": 0.2, "end": 0.4},
            {"word": " lang", "start": 0.4, "end": 0.7},
            {"word": " ba", "start": 0.7, "end": 0.9},
        ]}], duration=1.2)
        self.assertEqual([word["word"] for word in fitted["words"]], ["Bákit", "lang", "ba?"])
        self.assertEqual(fitted["mismatches"], [{
            "asr_range": [1, 2], "script_range": [1, 2], "asr": ["lang"], "script": ["nga"],
        }])
        self.assertEqual(fitted["words"][1], {"word": "lang", "start": 0.4, "end": 0.7})

    def test_overlapping_asr_words_keep_their_times_with_distinct_cues(self):
        fitted = build_timing("First second", [
            {"words": [{"word": "First", "start": 0.1, "end": 0.5}]},
            {"words": [{"word": "second", "start": 0.4, "end": 0.8}]},
        ], duration=1)
        self.assertEqual(fitted["word_timing_issues"], [1])
        self.assertEqual(fitted["words"][1]["start"], 0.4)
        self.assertEqual(fitted["segments"][1]["start"], 0.5)

    def test_cache_generates_both_outputs_and_rejects_a_changed_wav(self):
        with tempfile.TemporaryDirectory() as temp:
            directory = Path(temp)
            script = directory / "SCRIPT.md"
            audio = directory / "narration.wav"
            cache = directory / "asr_raw.json"
            script.write_text("## Salaysay\nBakit nga ba?", encoding="utf-8")
            with wave.open(str(audio), "wb") as wav:
                wav.setparams((1, 2, 8000, 0, "NONE", "not compressed"))
                wav.writeframes(b"\0\0" * 8000)
            digest = sha256(audio)
            cache.write_text(json.dumps({"sourceSha256": digest, "segments": [{"words": [
                {"word": "bakit", "start": 0, "end": 0.25},
                {"word": "nga", "start": 0.25, "end": 0.45},
                {"word": "ba", "start": 0.45, "end": 0.75},
            ]}]}), encoding="utf-8")

            from voice.join_qa import qa_dir, scan, write_receipt
            write_receipt(audio, 8000, [4000, 4000], [1, 2], 0, 0)
            scan(audio)
            self.assertEqual(json.loads((qa_dir(audio)/"report.json").read_text())["asr_status"], "not_checked")

            argv = ["align_narration", "--script", str(script), "--audio", str(audio),
                    "--language", "tl", "--asr-json", str(cache)]
            with patch.object(sys, "argv", argv), contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(main(), 0)
            timing = directory / "timing.json"
            initial = timing.read_text(encoding="utf-8")
            self.assertEqual(json.loads(initial)["audio_sha256"], digest)
            updated = json.loads((qa_dir(audio)/"report.json").read_text())
            self.assertEqual(updated["timing_sha256"], sha256(timing))
            self.assertEqual(updated["asr_status"], "alignment_mismatches_checked")
            self.assertEqual((directory / "timing.srt").read_text(encoding="utf-8"),
                             "1\n00:00:00,000 --> 00:00:00,750\nBakit nga ba?\n\n")

            with audio.open("ab") as file:
                file.write(b"changed")
            with patch.object(sys, "argv", argv), contextlib.redirect_stderr(io.StringIO()) as error:
                with self.assertRaisesRegex(SystemExit, "1"):
                    main()
            self.assertIn("ASR cache was generated for a different WAV", error.getvalue())
            self.assertEqual(timing.read_text(encoding="utf-8"), initial)
