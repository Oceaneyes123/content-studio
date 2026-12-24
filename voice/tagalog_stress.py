"""Prepare a separate Tagalog TTS input using the studio stress dictionary."""

import argparse
import json
import re
from pathlib import Path
from unicodedata import normalize

from skills.scriptwriting.script_text import parse_script_text

DICTIONARY = Path(__file__).with_name("tagalog-stress.json")
WORD = re.compile(r"[^\W_]+(?:[\u0300-\u036f]|[^\W_]|[-’'][^\W_])*")
STRESS_MARK = re.compile(r"[\u0300\u0301\u0302]")


def apply_stress(text, dictionary):
    """Return the marked text and the unmarked entries that need review."""
    review = {}

    def mark_token(match):
        word = match.group()
        key = word.casefold()
        if key not in dictionary:
            return word
        entry = dictionary[key]
        if "review" in entry:
            review[key] = entry["review"]
            return word
        form = entry["apply"]
        if word.isupper():
            return form.upper()
        if word.istitle():
            return form.capitalize()
        return form if word.islower() else word

    return WORD.sub(mark_token, text), review


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("script", type=Path, help="Approved Markdown script or plain narration.")
    parser.add_argument("output", type=Path, help="New take-local tts-input.txt.")
    args = parser.parse_args(argv)
    try:
        text = parse_script_text(args.script.read_text(encoding="utf-8-sig"))
        if not text:
            raise ValueError("No narration found in the script.")
        dictionary = json.loads(DICTIONARY.read_text(encoding="utf-8"))
        marked, review = apply_stress(text, dictionary)
        if STRESS_MARK.sub("", normalize("NFD", marked)) != STRESS_MARK.sub("", normalize("NFD", text)):
            raise ValueError("A dictionary entry changed the approved wording.")
        args.output.parent.mkdir(parents=True, exist_ok=True)
        with args.output.open("x", encoding="utf-8") as file:
            file.write(marked + "\n")
    except (OSError, ValueError) as error:
        parser.exit(1, f"{error}\n")

    print(f"Wrote {args.output}")
    for word, variants in sorted(review.items()):
        choices = "; ".join(f"{form} ({meaning})" for form, meaning in variants.items())
        print(f"Review {word}: {choices}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
