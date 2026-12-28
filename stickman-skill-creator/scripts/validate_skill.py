#!/usr/bin/env python3
"""Validate a 3D stickman skill folder (frontmatter, links, budget, evals)."""

import argparse
import json
import re
import sys
from pathlib import Path


def parse_frontmatter(text: str) -> tuple[dict, str]:
    match = re.match(r"^---\s*\n(.*?)\n---\s*\n(.*)$", text, re.DOTALL)
    if not match:
        return {}, text
    raw_fm, body = match.group(1), match.group(2)
    data = {}
    current_key = None
    for line in raw_fm.splitlines():
        if re.match(r"^[a-zA-Z0-9_-]+\s*:", line):
            key, val = line.split(":", 1)
            current_key = key.strip()
            data[current_key] = val.strip().lstrip(">-").strip()
        elif current_key and line.startswith((" ", "\t")):
            data[current_key] = (data[current_key] + " " + line.strip()).strip()
    return data, body


def validate_skill(skill_dir: Path) -> dict:
    errors: list[str] = []
    warnings: list[str] = []

    skill_md = skill_dir / "SKILL.md"
    if not skill_md.exists():
        return {"ok": False, "errors": [f"Missing SKILL.md in {skill_dir}"], "warnings": []}

    text = skill_md.read_text(encoding="utf-8")
    lines = text.splitlines()
    if len(lines) > 250:
        warnings.append(f"SKILL.md is {len(lines)} lines (> 250). Move detailed specs into references/.")

    fm, body = parse_frontmatter(text)
    name = fm.get("name", "")
    desc = fm.get("description", "")
    if not name:
        errors.append("Frontmatter missing required 'name' field.")
    elif not re.match(r"^[a-z0-9-]+$", name):
        errors.append(f"Frontmatter 'name' must be lowercase kebab-case: got '{name}'.")
    if not desc or len(desc) < 20:
        errors.append("Frontmatter 'description' must clearly explain what the skill does and when to use it (>= 20 chars).")

    # Check relative markdown links
    for link_match in re.finditer(r"\[[^\]]+\]\(([^)]+)\)", body):
        target = link_match.group(1).strip()
        if target.startswith(("http://", "https://", "mailto:", "#", "file://")):
            continue
        clean_target = target.split("#", 1)[0]
        if not clean_target:
            continue
        resolved = (skill_dir / clean_target).resolve()
        if not resolved.exists():
            errors.append(f"Broken relative link in SKILL.md: '{target}' -> {resolved}")

    # Validate evals.json if present
    evals_path = skill_dir / "evals" / "evals.json"
    if evals_path.exists():
        try:
            evals = json.loads(evals_path.read_text(encoding="utf-8"))
            if not isinstance(evals.get("cases"), list) or not evals["cases"]:
                errors.append("evals/evals.json must contain a non-empty 'cases' array.")
        except json.JSONDecodeError as exc:
            errors.append(f"Invalid JSON in evals/evals.json: {exc}")
    else:
        warnings.append("No evals/evals.json found. Add evals to benchmark regressions.")

    return {
        "ok": len(errors) == 0,
        "skill": name or skill_dir.name,
        "line_count": len(lines),
        "errors": errors,
        "warnings": warnings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate a stickman skill folder.")
    parser.add_argument("skill_dir", help="Path to the skill directory containing SKILL.md")
    args = parser.parse_args()

    result = validate_skill(Path(args.skill_dir).resolve())
    print(json.dumps(result, indent=2))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
