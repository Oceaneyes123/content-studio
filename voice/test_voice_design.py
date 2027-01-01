import tempfile
import unittest
from pathlib import Path

from voice.colab.colab_narrate_worker import _build_generate_kwargs, _plan_fingerprint
from voice.colab.render_narration_colab import _resolve_voice_settings, parse_args


def generation_args(*options):
    voice = _resolve_voice_settings(parse_args(list(options)))
    return _build_generate_kwargs(
        "Kumusta?", reference_path=voice["ref_audio_path"], ref_text=voice["ref_text"],
        instruct=voice["instruct"], num_step=32, guidance_scale=1.5,
        use_prompt_continuation=voice["use_prompt_continuation"],
    )


class VoiceDesignTest(unittest.TestCase):
    def test_design_uses_only_text_and_controls(self):
        args = generation_args("--instruct", "Warm Filipino voice")
        self.assertEqual(args["text"], "(Warm Filipino voice)Kumusta?")
        self.assertTrue({"reference_wav_path", "prompt_wav_path", "prompt_text"}.isdisjoint(args))

    def test_rejects_empty_direction_or_missing_reference(self):
        for options in ([], ["--instruct", " () "], ["--instruct", "Warm", "--ref-text", "Hi"],
                        ["--instruct", "Warm", "--ref-audio", "missing-voice-file.wav"]):
            with self.subTest(options=options), self.assertRaises(SystemExit):
                generation_args(*options)

    def test_clone_continuation_and_direction(self):
        with tempfile.TemporaryDirectory() as folder:
            audio = Path(folder) / "speaker.wav"
            audio.touch()
            options = ["--ref-audio", str(audio), "--ref-text", "Hello"]
            clone = generation_args(*options)
            self.assertEqual(clone["prompt_wav_path"], str(audio))
            self.assertEqual(clone["prompt_text"], "Hello")
            directed = generation_args(*options, "--instruct", "Warm")
            self.assertEqual(directed["reference_wav_path"], str(audio))
            self.assertNotIn("prompt_text", directed)

    def test_cache_distinguishes_instruction_and_reference(self):
        plan = {"instruct": "Warm", "batches": [{"index": 1, "text": "Kumusta?"}]}
        design = _plan_fingerprint(plan, None)
        self.assertNotEqual(design, _plan_fingerprint(plan, b"audio"))
        self.assertNotEqual(design, _plan_fingerprint(dict(plan, instruct="Bright"), None))
