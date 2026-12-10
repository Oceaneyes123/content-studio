"""Extract the words to record from Content Studio and imported scripts."""

import re


TIMESTAMP_PREFIX = re.compile(r"^\s*\[\s*\d+(?::\d+)*(?:\.\d+)?\s*[-–]\s*\d+(?::\d+)*(?:\.\d+)?\s*\]\s*")
HEADING = re.compile(r"^\s*#{1,6}\s+")
VOICEOVER = re.compile(r"^\s*(?:#+\s*)?voiceover\b.*:\s*$", re.IGNORECASE)
NARRATION = re.compile(
    r"^\s*#{1,6}\s*(?:hakbang\s*2\b.*|(?:aprubadong\s+|draft\s+na\s+)?salaysay\b.*|narration\b.*)$",
    re.IGNORECASE,
)
SCRIPT = re.compile(r"^\s*#{1,6}\s+script\s*#*\s*$", re.IGNORECASE)
SPEAKER = re.compile(r"^\*\*([^*]+)\*\*\s*·\s*(.*)$")


def parse_script_text(raw: str, *, raw_text: bool = False) -> str:
    """Support plain narration, named Markdown sections and legacy narrator blocks."""
    if raw_text:
        return raw.strip()

    lines = raw.splitlines()
    for header in (VOICEOVER, NARRATION, SCRIPT):
        for index, line in enumerate(lines):
            if header.match(line):
                end = next((i for i in range(index + 1, len(lines)) if HEADING.match(lines[i])), len(lines))
                lines = lines[index + 1:end]
                break
        else:
            continue
        break

    lines = [TIMESTAMP_PREFIX.sub("", line).strip() for line in lines]
    if any(SPEAKER.fullmatch(line) for line in lines):
        narration = []
        is_narrator = False
        for line in lines:
            if HEADING.match(line) or line == "**Script**":
                is_narrator = False
            elif speaker := SPEAKER.fullmatch(line):
                is_narrator = speaker[1].casefold() == "narrator"
                if is_narrator and speaker[2]:
                    narration.append(speaker[2])
            elif is_narrator and line and not line.startswith("["):
                narration.append(line)
        return "\n\n".join(narration)

    if any(HEADING.match(line) for line in lines):
        return ""
    return "\n\n".join(" ".join(paragraph.split()) for paragraph in "\n".join(lines).split("\n\n") if paragraph.strip())
