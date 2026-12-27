"""Utterance chunking, grounded LLM highlight detection, quote verification, and IoU deduplication."""

from __future__ import annotations

import hashlib
import json
import os
import re
import urllib.error
import urllib.request
import wave
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any

import numpy as np

SCORE_WEIGHTS = {
    "hook": 0.28,
    "clarity": 0.18,
    "payoff": 0.16,
    "relevance": 0.14,
    "emotion": 0.10,
    "pacing": 0.08,
    "freshness": 0.06,
}


def compute_weighted_score(scores: dict[str, float]) -> float:
    total = 0.0
    for key, weight in SCORE_WEIGHTS.items():
        val = max(0.0, min(100.0, float(scores.get(key, 50.0))))
        total += val * weight
    return round(total, 1)


def compute_iou(a_start: int, a_end: int, b_start: int, b_end: int) -> float:
    inter = max(0, min(a_end, b_end) - max(a_start, b_start))
    union = max(a_end, b_end) - min(a_start, b_start)
    if union <= 0:
        return 0.0
    return inter / union


def _norm_text(text: str) -> str:
    return re.sub(r"[^a-z0-9 ]+", " ", text.lower()).strip()


def quote_similarity(expected_quote: str, actual_text: str) -> float:
    a = _norm_text(expected_quote)
    b = _norm_text(actual_text)
    if not a or not b:
        return 0.0
    if a in b:
        return 1.0
    # Compare against the opening words window of actual_text.
    a_tokens = a.split()
    b_tokens = b.split()
    window = " ".join(b_tokens[: max(len(a_tokens) + 4, 12)])
    return SequenceMatcher(None, a, window).ratio()


def _compute_energy_map(audio_wav_path: str | Path | None, step_ms: int = 500) -> list[float]:
    if not audio_wav_path:
        return []
    p = Path(audio_wav_path)
    if not p.is_file():
        return []
    try:
        with wave.open(str(p), "rb") as wf:
            if wf.getsampwidth() != 2 or wf.getnchannels() != 1:
                return []
            sr = wf.getframerate()
            chunk_frames = max(1, int(sr * (step_ms / 1000.0)))
            rms_vals: list[float] = []
            while True:
                raw = wf.readframes(chunk_frames)
                if not raw:
                    break
                arr = np.frombuffer(raw, dtype=np.int16).astype(np.float32)
                if arr.size == 0:
                    continue
                rms_vals.append(float(np.sqrt(np.mean(arr * arr))))
            return rms_vals
    except Exception:
        return []


def build_utterances(
    words: list[dict[str, Any]],
    audio_wav_path: str | Path | None = None,
    pause_split_ms: int = 450,
) -> list[dict[str, Any]]:
    """Group word-level transcript into numbered utterances U0001..Uxxxx with acoustic tags."""
    if not words:
        return []
    rms_vals = _compute_energy_map(audio_wav_path, step_ms=500)
    median_rms = float(np.median(rms_vals)) if rms_vals else 0.0

    utterances: list[dict[str, Any]] = []
    bucket: list[dict[str, Any]] = []

    def flush(next_gap_ms: int = 0) -> None:
        if not bucket:
            return
        uid = f"U{len(utterances) + 1:04d}"
        start_ms = int(bucket[0]["startMs"])
        end_ms = int(bucket[-1]["endMs"])
        text = " ".join(str(w["word"]).strip() for w in bucket)
        tags: list[str] = []
        if rms_vals and median_rms > 0:
            i0 = max(0, start_ms // 500)
            i1 = min(len(rms_vals), max(i0 + 1, (end_ms // 500) + 1))
            if i1 > i0 and max(rms_vals[i0:i1]) > median_rms * 2.1:
                tags.append("[ENERGY_SPIKE]")
        if next_gap_ms >= 900:
            tags.append(f"[PAUSE {next_gap_ms / 1000.0:.1f}s]")
        utterances.append(
            {
                "id": uid,
                "startWordIdx": int(bucket[0]["index"]),
                "endWordIdx": int(bucket[-1]["index"]),
                "startMs": start_ms,
                "endMs": end_ms,
                "text": text,
                "tags": tags,
            }
        )
        bucket.clear()

    for i, w in enumerate(words):
        bucket.append(w)
        token = str(w.get("word", "")).strip()
        gap_ms = 0
        if i + 1 < len(words):
            gap_ms = int(words[i + 1]["startMs"]) - int(w["endMs"])
        terminal = bool(re.search(r"[.!?]$", token))
        if terminal or gap_ms >= pause_split_ms or len(bucket) >= 28:
            flush(gap_ms)
    flush(0)
    return utterances


def sliding_windows(
    utterances: list[dict[str, Any]],
    window_ms: int = 12 * 60_000,
    overlap_ms: int = 2 * 60_000,
) -> list[list[dict[str, Any]]]:
    if not utterances:
        return []
    total_end = utterances[-1]["endMs"]
    if total_end <= window_ms:
        return [utterances]
    stride = max(60_000, window_ms - overlap_ms)
    windows: list[list[dict[str, Any]]] = []
    start = 0
    while start < total_end:
        end = start + window_ms
        chunk = [u for u in utterances if u["endMs"] >= start and u["startMs"] <= end]
        if chunk:
            windows.append(chunk)
        if end >= total_end:
            break
        start += stride
    return windows


def _format_ts(ms: int) -> str:
    s = max(0, ms) / 1000.0
    m, sec = divmod(int(s), 60)
    return f"{m:02d}:{sec:02d}.{int((s % 1) * 10)}"


def _strip_json_fence(raw: str) -> str:
    match = re.search(r"```(?:json)?\s*([\s\S]*?)```", raw.strip(), flags=re.IGNORECASE)
    return match.group(1).strip() if match else raw.strip()


def _http_json(url: str, payload: dict[str, Any], headers: dict[str, str], timeout: int = 45) -> dict[str, Any]:
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", **headers},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _call_llm(system_prompt: str, user_prompt: str) -> tuple[str, str, str]:
    provider = (os.environ.get("CLIPPING_LLM_PROVIDER") or "gemini").lower()
    model = os.environ.get("CLIPPING_LLM_MODEL") or {
        "gemini": "gemini-2.5-flash",
        "openai": "gpt-4.1-mini",
        "anthropic": "claude-sonnet-4-5",
        "ollama": "qwen2.5:14b",
    }.get(provider, "gemini-2.5-flash")

    if provider == "gemini" and os.environ.get("GEMINI_API_KEY"):
        key = os.environ["GEMINI_API_KEY"]
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
        res = _http_json(
            url,
            {
                "systemInstruction": {"parts": [{"text": system_prompt}]},
                "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
            },
            {},
        )
        text = str(res["candidates"][0]["content"]["parts"][0]["text"])
        return text, provider, model

    if provider == "openai" and os.environ.get("OPENAI_API_KEY"):
        res = _http_json(
            "https://api.openai.com/v1/chat/completions",
            {
                "model": model,
                "temperature": 0.2,
                "response_format": {"type": "json_object"},
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            },
            {"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}"},
        )
        text = str(res["choices"][0]["message"]["content"])
        return text, provider, model

    if provider == "anthropic" and os.environ.get("ANTHROPIC_API_KEY"):
        res = _http_json(
            "https://api.anthropic.com/v1/messages",
            {
                "model": model,
                "max_tokens": 2500,
                "temperature": 0.2,
                "system": system_prompt,
                "messages": [{"role": "user", "content": user_prompt}],
            },
            {
                "x-api-key": os.environ["ANTHROPIC_API_KEY"],
                "anthropic-version": "2023-06-01",
            },
        )
        text = str(res["content"][0]["text"])
        return text, provider, model

    if provider == "ollama":
        base = os.environ.get("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
        res = _http_json(
            f"{base}/api/chat",
            {
                "model": model,
                "stream": False,
                "format": "json",
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            },
            {},
        )
        return str(res["message"]["content"]), provider, model

    raise RuntimeError("No LLM API key configured in worker environment.")


def _snap_breathing_room(
    start_ms: int,
    end_ms: int,
    words: list[dict[str, Any]],
    start_word_idx: int,
    end_word_idx: int,
    pre_roll_ms: int = 120,
    post_roll_ms: int = 180,
) -> tuple[int, int]:
    prev_end = words[start_word_idx - 1]["endMs"] if start_word_idx > 0 else 0
    next_start = words[end_word_idx + 1]["startMs"] if end_word_idx + 1 < len(words) else end_ms + post_roll_ms
    snapped_start = max(prev_end, max(0, start_ms - pre_roll_ms))
    snapped_end = min(next_start, end_ms + post_roll_ms)
    if snapped_end <= snapped_start:
        return start_ms, end_ms
    return snapped_start, snapped_end


def verify_and_ground_candidates(
    raw_candidates: list[dict[str, Any]],
    utterances: list[dict[str, Any]],
    words: list[dict[str, Any]],
    min_duration_ms: int = 15000,
    max_duration_ms: int = 60000,
    min_similarity: float = 0.88,
) -> list[dict[str, Any]]:
    """Anchor LLM utterance IDs to real Faster Whisper word timestamps and reject hallucinated quotes."""
    by_id = {u["id"]: u for u in utterances}
    grounded: list[dict[str, Any]] = []

    for item in raw_candidates:
        s_id = str(item.get("startUtteranceId", "")).strip()
        e_id = str(item.get("endUtteranceId", "")).strip()
        if s_id not in by_id or e_id not in by_id:
            continue
        u_start = by_id[s_id]
        u_end = by_id[e_id]
        if u_end["endWordIdx"] < u_start["startWordIdx"]:
            continue

        span_words = words[u_start["startWordIdx"] : u_end["endWordIdx"] + 1]
        if not span_words:
            continue
        span_text = " ".join(w["word"] for w in span_words)
        verbatim = str(item.get("verbatimOpeningQuote", "")).strip()
        if verbatim and quote_similarity(verbatim, span_text) < min_similarity:
            # Reject fabricated or badly misaligned quote.
            continue

        start_ms, end_ms = _snap_breathing_room(
            u_start["startMs"],
            u_end["endMs"],
            words,
            u_start["startWordIdx"],
            u_end["endWordIdx"],
        )
        duration_ms = end_ms - start_ms
        if duration_ms < min_duration_ms or duration_ms > max_duration_ms:
            continue

        scores = {
            "hook": float(item.get("scoreHook", 65)),
            "clarity": float(item.get("scoreClarity", 65)),
            "emotion": float(item.get("scoreEmotion", 60)),
            "payoff": float(item.get("scorePayoff", 65)),
            "pacing": float(item.get("scorePacing", 65)),
            "freshness": float(item.get("scoreFreshness", 60)),
            "relevance": float(item.get("scoreRelevance", 65)),
        }
        hook_excerpt = " ".join(w["word"] for w in span_words[:14]).strip()
        grounded.append(
            {
                "startMs": start_ms,
                "endMs": end_ms,
                "hookExcerpt": hook_excerpt,
                "suggestedTitle": str(item.get("suggestedTitle", ""))[:160] or hook_excerpt[:72],
                "hookCategory": str(item.get("hookCategory", "STORY"))[:40].upper(),
                "topicTag": str(item.get("topicTag", ""))[:80],
                "rationale": str(item.get("rationale", "Strong standalone moment."))[:1000],
                "contextNote": str(item.get("contextWarning", ""))[:500],
                "scoreOverall": compute_weighted_score(scores),
                "scoreHook": round(scores["hook"], 1),
                "scoreClarity": round(scores["clarity"], 1),
                "scoreEmotion": round(scores["emotion"], 1),
                "scorePayoff": round(scores["payoff"], 1),
                "scorePacing": round(scores["pacing"], 1),
                "scoreFreshness": round(scores["freshness"], 1),
                "scoreRelevance": round(scores["relevance"], 1),
            }
        )
    return grounded


def deduplicate_and_cluster(
    candidates: list[dict[str, Any]],
    dedupe_iou: float = 0.85,
    group_iou: float = 0.35,
) -> list[dict[str, Any]]:
    """Drop near-identical duplicates (IoU >= 0.85) and group overlapping variants (0.35 <= IoU < 0.85)."""
    ordered = sorted(candidates, key=lambda c: (-float(c["scoreOverall"]), int(c["startMs"])))
    kept: list[dict[str, Any]] = []
    group_counter = 0

    for cand in ordered:
        drop = False
        max_iou = 0.0
        matched_group: str | None = None
        for existing in kept:
            iou = compute_iou(cand["startMs"], cand["endMs"], existing["startMs"], existing["endMs"])
            if iou >= dedupe_iou:
                drop = True
                break
            if iou > max_iou:
                max_iou = iou
            if iou >= group_iou and matched_group is None:
                if not existing.get("overlapGroupId"):
                    group_counter += 1
                    existing["overlapGroupId"] = f"G{group_counter}"
                matched_group = existing["overlapGroupId"]
        if drop:
            continue
        cand["overlapGroupId"] = matched_group
        cand["maxOverlapIou"] = round(max_iou, 3)
        kept.append(cand)
    return kept


def heuristic_candidates(
    utterances: list[dict[str, Any]],
    words: list[dict[str, Any]],
    min_duration_ms: int = 15000,
    max_duration_ms: int = 60000,
    max_results: int = 12,
) -> list[dict[str, Any]]:
    """Zero-API-key fallback scorer using hook keywords, questions, numbers, and acoustic spikes."""
    if not utterances or not words:
        return []
    hook_terms = re.compile(
        r"\b(secret|mistake|never|always|actually|truth|nobody|stop|why|how|here's|percent|million|billion|crazy|wild|biggest)\b",
        re.IGNORECASE,
    )
    raw: list[dict[str, Any]] = []
    for i, u_start in enumerate(utterances):
        for j in range(i, len(utterances)):
            u_end = utterances[j]
            dur = u_end["endMs"] - u_start["startMs"]
            if dur < min_duration_ms:
                continue
            if dur > max_duration_ms:
                break
            text = " ".join(u["text"] for u in utterances[i : j + 1])
            matches = len(hook_terms.findall(text))
            has_q = "?" in u_start["text"]
            has_num = bool(re.search(r"\d", u_start["text"]))
            has_spike = any("[ENERGY_SPIKE]" in " ".join(u["tags"]) for u in utterances[i : j + 1])
            hook_score = min(92, 55 + (14 if has_q else 0) + (10 if has_num else 0) + min(15, matches * 5))
            emotion_score = 76 if has_spike else 58
            clarity_score = 75 if len(u_start["text"].split()) >= 5 else 60
            cat = "QUESTION" if has_q else ("STATISTIC" if has_num else ("CONTRARIAN" if matches else "STORY"))
            raw.append(
                {
                    "startUtteranceId": u_start["id"],
                    "endUtteranceId": u_end["id"],
                    "verbatimOpeningQuote": " ".join(u_start["text"].split()[:10]),
                    "suggestedTitle": " ".join(u_start["text"].split()[:8]),
                    "hookCategory": cat,
                    "rationale": f"Heuristic highlight ({cat.lower()} opener, {'energy spike' if has_spike else 'clean boundary'}).",
                    "scoreHook": hook_score,
                    "scoreClarity": clarity_score,
                    "scoreEmotion": emotion_score,
                    "scorePayoff": 70,
                    "scorePacing": 72,
                    "scoreFreshness": 60,
                    "scoreRelevance": 68,
                }
            )
            break  # One best-length candidate per starting utterance.

    grounded = verify_and_ground_candidates(raw, utterances, words, min_duration_ms, max_duration_ms, min_similarity=0.8)
    clustered = deduplicate_and_cluster(grounded)
    return clustered[:max_results]


SYSTEM_PROMPT = """You are a senior short-form video editor selecting viral, standalone vertical clip moments from a transcript.
Rules:
1. NEVER invent dialogue or timestamps. Reference ONLY exact startUtteranceId and endUtteranceId values from the input.
2. Copy the first 6-12 words of startUtteranceId verbatim into "verbatimOpeningQuote".
3. Respect minDurationMs and maxDurationMs strictly.
4. Prefer moments with a self-contained hook, clear tension/insight, emotional energy, and crisp payoff.
Return JSON: {"candidates": [ { "startUtteranceId": "U0001", "endUtteranceId": "U0005", "verbatimOpeningQuote": "...", "suggestedTitle": "...", "hookCategory": "QUESTION|CONTRARIAN|STORY|STATISTIC", "topicTag": "...", "rationale": "...", "contextWarning": "...", "scoreHook": 0-100, "scoreClarity": 0-100, "scoreEmotion": 0-100, "scorePayoff": 0-100, "scorePacing": 0-100, "scoreFreshness": 0-100, "scoreRelevance": 0-100 } ]}"""


def recommend_candidates(
    words_json_path: str | Path,
    audio_wav_path: str | Path | None = None,
    campaign_rules: dict[str, Any] | None = None,
    max_results: int = 20,
    llm_proxy_fn: Any | None = None,
) -> dict[str, Any]:
    data = json.loads(Path(words_json_path).read_text(encoding="utf-8"))
    words = data.get("words", [])
    min_dur = int((campaign_rules or {}).get("minDurationMs") or 15000)
    max_dur = int((campaign_rules or {}).get("maxDurationMs") or 60000)
    utterances = build_utterances(words, audio_wav_path)
    prompt_hash = hashlib.sha256(
        json.dumps({"min": min_dur, "max": max_dur, "rules": campaign_rules or {}}, sort_keys=True).encode("utf-8")
    ).hexdigest()[:12]

    windows = sliding_windows(utterances)
    all_candidates: list[dict[str, Any]] = []
    used_provider = "heuristic"
    used_model = "local-v1"
    fallback_warning: str | None = None

    try:
        for chunk in windows:
            transcript_lines = [
                f"[{u['id']} {_format_ts(u['startMs'])}-{_format_ts(u['endMs'])}] {u['text']} {' '.join(u['tags'])}".strip()
                for u in chunk
            ]
            rules_summary = json.dumps(campaign_rules or {"minDurationMs": min_dur, "maxDurationMs": max_dur})
            user_prompt = (
                f"Campaign rules: {rules_summary}\n"
                f"Select 5-8 strong standalone clips ({min_dur / 1000:.0f}s to {max_dur / 1000:.0f}s).\n\n"
                + "\n".join(transcript_lines)
            )
            if llm_proxy_fn is not None:
                raw_text, used_provider, used_model = llm_proxy_fn(SYSTEM_PROMPT, user_prompt)
            else:
                raw_text, used_provider, used_model = _call_llm(SYSTEM_PROMPT, user_prompt)
            parsed = json.loads(_strip_json_fence(raw_text))
            items = parsed.get("candidates", []) if isinstance(parsed, dict) else []
            verified = verify_and_ground_candidates(items, chunk, words, min_dur, max_dur)
            all_candidates.extend(verified)
    except (RuntimeError, urllib.error.URLError, urllib.error.HTTPError, json.JSONDecodeError, KeyError, IndexError) as exc:
        fallback_warning = f"LLM unavailable ({type(exc).__name__}: {str(exc)[:180]}); used local heuristic fallback."
        all_candidates = heuristic_candidates(utterances, words, min_dur, max_dur, max_results)
        used_provider = "heuristic"
        used_model = "local-fallback"

    if not all_candidates:
        if not fallback_warning:
            fallback_warning = "LLM returned no grounded candidates passing quote/duration verification; used local heuristic fallback."
        all_candidates = heuristic_candidates(utterances, words, min_dur, max_dur, max_results)
        used_provider = "heuristic"
        used_model = "local-fallback"

    ranked = deduplicate_and_cluster(all_candidates)[:max_results]
    return {
        "candidates": ranked,
        "llmProvider": used_provider,
        "llmModel": used_model,
        "promptHash": prompt_hash,
        "utteranceCount": len(utterances),
        "fallbackWarning": fallback_warning,
    }
