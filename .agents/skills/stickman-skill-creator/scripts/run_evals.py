#!/usr/bin/env python3
"""Run static and visual-render evals for a 3D stickman skill and track benchmark history."""

import argparse
import datetime
import json
import subprocess
import sys
from pathlib import Path


def collect_skill_text(skill_dir: Path) -> str:
    chunks = []
    skill_md = skill_dir / "SKILL.md"
    if skill_md.exists():
        chunks.append(skill_md.read_text(encoding="utf-8"))
    ref_dir = skill_dir / "references"
    if ref_dir.exists():
        for md in sorted(ref_dir.glob("*.md")):
            chunks.append(md.read_text(encoding="utf-8"))
    return "\n\n".join(chunks)


def run_static_case(case: dict, corpus: str) -> dict:
    failures = []
    for token in case.get("must_contain", []):
        if token not in corpus:
            failures.append(f"Missing required token: '{token}'")
    for token in case.get("must_not_contain", []):
        if token in corpus:
            failures.append(f"Found forbidden token: '{token}'")
    return {"id": case["id"], "type": "static", "passed": len(failures) == 0, "failures": failures}


def run_render_case(case: dict, skill_dir: Path, creator_root: Path) -> dict:
    render_script = creator_root / "scripts" / "render_preview.py"
    out_dir = creator_root / "artifacts" / "eval-renders" / skill_dir.name / case["id"]
    times = ",".join(str(t) for t in case.get("times", [0.0, 1.0]))
    presets = ",".join(case.get("presets", ["front", "three-quarter", "side", "shot"]))

    cmd = [
        sys.executable,
        str(render_script),
        "--scene",
        case["scene"],
        "--out",
        str(out_dir),
        "--width",
        str(case.get("width", 540)),
        "--height",
        str(case.get("height", 960)),
        "--times",
        times,
        "--presets",
        presets,
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    report_path = out_dir / "report.json"
    failures = []
    report = {}
    if report_path.exists():
        report = json.loads(report_path.read_text(encoding="utf-8"))
        assertions = case.get("assertions", {})
        max_errs = assertions.get("max_console_errors", 0)
        min_ratio = assertions.get("min_non_blank_ratio", 0.02)
        if len(report.get("console_errors", [])) > max_errs:
            failures.append(f"Console errors {len(report['console_errors'])} > {max_errs}")
        if report.get("min_non_blank_ratio", 0.0) < min_ratio:
            failures.append(f"min_non_blank_ratio {report.get('min_non_blank_ratio')} < {min_ratio}")
    else:
        failures.append(f"render_preview.py failed (exit {proc.returncode}): {proc.stderr.strip()}")

    return {
        "id": case["id"],
        "type": "render",
        "passed": len(failures) == 0 and proc.returncode == 0,
        "failures": failures,
        "contact_sheet": report.get("contact_sheet"),
    }


def run_node_case(case: dict, skill_dir: Path) -> dict:
    script = (skill_dir / case["script"]).resolve()
    proc = subprocess.run(["node", str(script)], capture_output=True, text=True)
    failures = []
    if proc.returncode != 0:
        failures.append(f"node {script.name} failed (exit {proc.returncode}): {proc.stderr.strip() or proc.stdout.strip()}")
    return {"id": case["id"], "type": "node", "passed": len(failures) == 0, "failures": failures}


def main() -> int:
    parser = argparse.ArgumentParser(description="Run evals and record benchmark results for a stickman skill.")
    parser.add_argument("skill_dir", help="Path to the skill directory containing evals/evals.json")
    args = parser.parse_args()

    creator_root = Path(__file__).resolve().parent.parent
    skill_dir = Path(args.skill_dir).resolve()
    evals_path = skill_dir / "evals" / "evals.json"
    if not evals_path.exists():
        print(f"ERROR: Missing {evals_path}", file=sys.stderr)
        return 1

    spec = json.loads(evals_path.read_text(encoding="utf-8"))
    corpus = collect_skill_text(skill_dir)
    results = []
    for case in spec.get("cases", []):
        ctype = case.get("type", "static")
        if ctype == "static":
            results.append(run_static_case(case, corpus))
        elif ctype == "render":
            results.append(run_render_case(case, skill_dir, creator_root))
        elif ctype == "node":
            results.append(run_node_case(case, skill_dir))
        else:
            results.append({"id": case.get("id", "unknown"), "type": ctype, "passed": False, "failures": [f"Unknown eval type: {ctype}"]})

    passed_count = sum(1 for r in results if r["passed"])
    total = len(results)
    pass_rate = round((passed_count / total) * 100, 1) if total else 0.0

    bench_dir = creator_root / "artifacts" / "benchmarks"
    bench_dir.mkdir(parents=True, exist_ok=True)
    bench_file = bench_dir / f"{skill_dir.name}.json"
    history = json.loads(bench_file.read_text(encoding="utf-8")) if bench_file.exists() else []
    prev_rate = history[-1]["pass_rate"] if history else None

    entry = {
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "skill": spec.get("skill", skill_dir.name),
        "version": spec.get("version", "0.1.0"),
        "passed": passed_count,
        "total": total,
        "pass_rate": pass_rate,
        "delta_vs_prev": round(pass_rate - prev_rate, 1) if prev_rate is not None else None,
        "results": results,
    }
    history.append(entry)
    bench_file.write_text(json.dumps(history, indent=2), encoding="utf-8")

    print(json.dumps(entry, indent=2))
    return 0 if passed_count == total else 1


if __name__ == "__main__":
    raise SystemExit(main())
