import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from voice.tagalog_stress import DICTIONARY, apply_stress, main


class TagalogStressTest(unittest.TestCase):
    def setUp(self):
        self.dictionary = json.loads(DICTIONARY.read_text(encoding="utf-8"))

    def test_marks_exact_tokens_and_preserves_case_punctuation_and_existing_marks(self):
        source = "Matamis, MABILIS! Hilaw at malamig. Kalansi\u0301ng, tinitipid, tipid-sulit. Pero aminin mo,"
        expected = "Matamís, MABILÍS! Hiláw at malamíg. Kalansi\u0301ng, tinitipid, tipid-sulit. Pero aminin mo,"
        self.assertEqual(apply_stress(source, self.dictionary), (expected, {}))

    def test_reports_only_unmarked_words_that_need_context(self):
        source = "May bútas ito. Butas ang baso. Kíta ng tindahan o mahal kitá? Buo ang buhay."
        marked, review = apply_stress(source, self.dictionary)
        self.assertEqual(marked, source)
        self.assertEqual(set(review), {"butas", "buo", "buhay"})
        self.assertEqual(set(review["butas"]), {"bútas", "butás"})

    def test_writes_take_copy_without_overwriting_script_or_existing_input(self):
        with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(io.StringIO()):
            script = Path(tmp) / "SCRIPT.md"
            output = Path(tmp) / "take" / "tts-input.txt"
            source = "# Episode\n## Salaysay\nMalamig ang baso. Pero aminin mo,\n## Notes\nMantika.\n"
            script.write_text(source, encoding="utf-8")
            self.assertEqual(main([str(script), str(output)]), 0)
            expected = "Malamíg ang baso. Pero aminin mo,\n"
            self.assertEqual(output.read_text(encoding="utf-8"), expected)
            with contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
                main([str(script), str(output)])
            self.assertEqual(script.read_text(encoding="utf-8"), source)
            self.assertEqual(output.read_text(encoding="utf-8"), expected)

    def test_rejects_dictionary_entry_that_changes_wording(self):
        with tempfile.TemporaryDirectory() as tmp:
            directory = Path(tmp)
            script = directory / "script.txt"
            script.write_text("Matamis.", encoding="utf-8")
            dictionary = directory / "dict.json"
            dictionary.write_text('{"matamis": {"apply": "matabang"}}', encoding="utf-8")
            output = directory / "tts.txt"
            with patch("voice.tagalog_stress.DICTIONARY", dictionary), contextlib.redirect_stderr(io.StringIO()) as stderr:
                with self.assertRaises(SystemExit):
                    main([str(script), str(output)])
            self.assertIn("changed the approved wording", stderr.getvalue())
            self.assertFalse(output.exists())
