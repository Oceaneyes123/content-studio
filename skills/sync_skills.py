"""Check portable skill bodies, or refresh them from their authoring guides."""

import argparse
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INSTALLED = ROOT / ".agents/skills"


def sources():
    for source in sorted(ROOT.glob("channels/*/skills/*/SKILL.md")):
        yield source, INSTALLED / source.parent.name / "SKILL.md"
    for source in sorted(ROOT.glob("skills/scriptwriting/storytelling/*/SKILL.md")):
        yield source, INSTALLED / source.parent.name / "SKILL.md"
    workshop = ROOT / "stickman-skill-creator"
    for name in ("urban-clay-diorama", "clay-video-animation"):
        yield workshop / "skills" / name / "SKILL.md", INSTALLED / name / "SKILL.md"
    # The workshop is a junction on some machines and a tracked copy on others.
    for source in [workshop / "SKILL.md", *sorted(workshop.glob("skills/*/SKILL.md"))]:
        yield source, INSTALLED / workshop.name / source.relative_to(workshop)


def portable_body(source, destination):
    def rebase(match):
        link = match[1]
        if link.startswith(("#", "/")) or ":" in link:
            return match[0]
        path, separator, anchor = link.partition("#")
        relative = os.path.relpath(source.parent / path, destination.parent)
        return "](" + Path(relative).as_posix() + separator + anchor + ")"

    body = source.read_text(encoding="utf-8-sig").split("\n---\n", 1)[1]
    return re.sub(r"\]\(([^)\n]+)\)", rebase, body)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Refresh existing skill bodies, preserving discovery metadata")
    args = parser.parse_args()
    errors = []
    for source, destination in sources():
        if not destination.is_file():
            errors.append(f"Missing discovery entry for {source}")
            continue
        if source.samefile(destination):
            continue
        current = destination.read_text(encoding="utf-8-sig")
        metadata, _ = current.split("\n---\n", 1)
        expected = metadata + "\n---\n" + portable_body(source, destination)
        if expected != current:
            if args.write:
                destination.write_text(expected, encoding="utf-8", newline="\n")
            else:
                errors.append(f"Out of sync: {destination}")
    entries = sorted(INSTALLED.glob("*/SKILL.md")) + sorted(INSTALLED.glob("*/skills/*/SKILL.md"))
    for entry in entries:
        text = entry.read_text(encoding="utf-8-sig")
        if "## Standalone workflow" not in text:
            errors.append(f"Missing standalone workflow: {entry}")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"Checked {len(entries)} portable skill entries")


if __name__ == "__main__":
    main()
