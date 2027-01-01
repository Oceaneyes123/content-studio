"""Unit and synthetic FFmpeg media pipeline tests for Clipping Studio worker."""

from __future__ import annotations

import json
import subprocess
from pathlib import Path

from clipping.captions_ass import (
    SAFE_MARGIN_L,
    SAFE_MARGIN_R,
    SAFE_MARGIN_V,
    build_ass_content,
    escape_ass_text,
    format_ass_time,
    group_caption_cards,
    map_words_to_clip_time,
)
from clipping.config import sanitize_log_text
from clipping.framing import analyze_clip_framing, compute_crop_rect, smooth_crop_trajectory
from clipping.highlights import (
    build_utterances,
    compute_iou,
    compute_weighted_score,
    deduplicate_and_cluster,
    heuristic_candidates,
    recommend_candidates,
    sliding_windows,
    verify_and_ground_candidates,
)
from clipping.ingest import extract_audio_wav, probe_media, sha256_file
from clipping.render import build_crop_x_expression, render_clip
from clipping.transcribe import normalize_words
from clipping.worker import _assert_allowed, _execute_job


def test_normalize_words_monotonic_and_integer_ms() -> None:
    raw = [
        {
            "words": [
                {"word": " Hello ", "start": 0.123, "end": 0.456, "probability": 0.91},
                {"word": "world", "start": 0.400, "end": 0.800, "probability": 0.88},
                {"word": "   ", "start": 0.8, "end": 0.9},
            ]
        }
    ]
    words = normalize_words(raw)
    assert len(words) == 2
    assert words[0]["word"] == "Hello"
    assert words[0]["startMs"] == 123
    assert words[1]["startMs"] >= words[0]["endMs"]


def test_sliding_window_overlap_stitching() -> None:
    utts = [
        {"id": f"U{i+1:04d}", "startMs": i * 60_000, "endMs": (i + 1) * 60_000 - 100, "text": "word", "tags": []}
        for i in range(25)
    ]
    wins = sliding_windows(utts, window_ms=12 * 60_000, overlap_ms=2 * 60_000)
    assert len(wins) >= 2
    ids_w0 = {u["id"] for u in wins[0]}
    ids_w1 = {u["id"] for u in wins[1]}
    assert len(ids_w0 & ids_w1) >= 2


def test_verify_grounding_rejects_hallucinated_quote() -> None:
    words = [
        {"index": i, "word": tok, "startMs": i * 1000, "endMs": i * 1000 + 800}
        for i, tok in enumerate(
            "Here is the real secret behind growing your channel fast every single week without burning out on daily uploads.".split()
        )
    ]
    utts = build_utterances(words)
    good = {
        "startUtteranceId": utts[0]["id"],
        "endUtteranceId": utts[-1]["id"],
        "verbatimOpeningQuote": "Here is the real secret",
        "scoreHook": 85,
        "scoreClarity": 80,
        "scoreEmotion": 70,
        "scorePayoff": 82,
        "scorePacing": 75,
        "scoreFreshness": 65,
        "scoreRelevance": 78,
    }
    hallucinated = {
        **good,
        "verbatimOpeningQuote": "Completely invented fake sentence never spoken",
    }
    res = verify_and_ground_candidates([good, hallucinated], utts, words, min_duration_ms=10_000, max_duration_ms=60_000)
    assert len(res) == 1
    assert res[0]["hookExcerpt"].startswith("Here is the real secret")
    assert res[0]["scoreOverall"] == compute_weighted_score(
        {"hook": 85, "clarity": 80, "emotion": 70, "payoff": 82, "pacing": 75, "freshness": 65, "relevance": 78}
    )


def test_iou_dedupe_and_overlap_grouping() -> None:
    assert abs(compute_iou(0, 100, 0, 100) - 1.0) < 1e-6
    assert compute_iou(0, 100, 200, 300) == 0.0
    items = [
        {"startMs": 1000, "endMs": 31000, "scoreOverall": 90},
        {"startMs": 1500, "endMs": 31000, "scoreOverall": 80},  # IoU > 0.85 -> drop
        {"startMs": 15000, "endMs": 45000, "scoreOverall": 85},  # IoU ~ 0.36 -> grouped
    ]
    out = deduplicate_and_cluster(items, dedupe_iou=0.85, group_iou=0.35)
    assert len(out) == 2
    assert out[0]["overlapGroupId"] == out[1]["overlapGroupId"]
    assert out[0]["overlapGroupId"] is not None


def test_heuristic_fallback_produces_candidates() -> None:
    words = [
        {"index": i, "word": tok, "startMs": i * 600, "endMs": i * 600 + 480}
        for i, tok in enumerate(
            ("Why do 90 percent of creators fail in their first month? Here is the biggest mistake nobody talks about and how to fix it right now today.").split()
        )
    ]
    utts = build_utterances(words)
    cands = heuristic_candidates(utts, words, min_duration_ms=10_000, max_duration_ms=60_000)
    assert len(cands) >= 1


def test_smoothing_deadzone_and_crop_rect() -> None:
    noisy = [0.5, 0.52, 0.48, 0.51, 0.85, 0.86]
    smoothed = smooth_crop_trajectory(noisy, deadzone=0.06, alpha=0.25)
    assert smoothed[1] == 0.5
    assert smoothed[2] == 0.5
    assert smoothed[3] == 0.5
    assert smoothed[4] > 0.5

    x, y, w, h = compute_crop_rect(1920, 1080, 0.5)
    assert y == 0
    assert h == 1080
    assert w % 2 == 0
    assert 0 <= x <= 1920 - w


def test_ass_safe_margins_and_word_highlight() -> None:
    assert format_ass_time(65432) == "0:01:05.43"
    words = [
        {"index": 0, "word": "Stop", "startMs": 1000, "endMs": 1300},
        {"index": 1, "word": "scrolling", "startMs": 1320, "endMs": 1700},
        {"index": 2, "word": "now.", "startMs": 1720, "endMs": 2100},
    ]
    mapped = map_words_to_clip_time(words, [{"inMs": 1000, "outMs": 2500}], overrides={"1": "WATCHING"})
    assert mapped[1]["word"] == "WATCHING"
    assert mapped[0]["startMs"] == 0

    cards = group_caption_cards(mapped, max_words=3)
    assert len(cards) == 1
    ass = build_ass_content(mapped, template_id="hormozi-pop", hook_banner_text="BIG HOOK")
    assert "PlayResX: 1080" in ass
    assert "PlayResY: 1920" in ass
    assert f",{SAFE_MARGIN_L},{SAFE_MARGIN_R},{SAFE_MARGIN_V},1" in ass
    assert "HookBanner" in ass
    assert "Dialogue: 1," in ass
    assert "WATCHING" in ass


def test_sanitize_log_text_redacts_secrets() -> None:
    raw = r"Error at C:\Users\Dave\secret.txt with Bearer abc123TOKEN and api_key=MYSECRETKEY"
    clean = sanitize_log_text(raw)
    assert "Dave" not in clean
    assert "abc123TOKEN" not in clean
    assert "MYSECRETKEY" not in clean


def test_synthetic_ffmpeg_pipeline_end_to_end(tmp_path: Path) -> None:
    src = tmp_path / "synthetic.mp4"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-f",
            "lavfi",
            "-i",
            "testsrc2=size=1280x720:rate=25:duration=6",
            "-f",
            "lavfi",
            "-i",
            "sine=frequency=440:duration=6",
            "-c:v",
            "libx264",
            "-preset",
            "ultrafast",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-shortest",
            str(src),
        ],
        check=True,
        timeout=60,
    )

    meta = probe_media(src)
    assert meta["hasVideo"] and meta["hasAudio"]
    assert meta["width"] == 1280 and meta["height"] == 720

    wav = extract_audio_wav(src, tmp_path / "audio_16k.wav")
    assert Path(wav["audioWavPath"]).is_file()
    assert len(wav["audioSha256"]) == 64

    framing = analyze_clip_framing(src, tmp_path / "framing.json", 0, 5000)
    assert Path(framing["framingDataPath"]).is_file()
    assert framing["shotCount"] >= 1
    assert framing["recommendedFramingMode"] in ("CENTER_CARD_16_9", "AUTO_ACTIVE_SPEAKER", "SPLIT_TWO_SPEAKER")

    words_file = tmp_path / "words.json"
    words_file.write_text(
        json.dumps(
            {
                "words": [
                    {"index": 0, "word": "Testing", "startMs": 200, "endMs": 800},
                    {"index": 1, "word": "vertical", "startMs": 850, "endMs": 1400},
                    {"index": 2, "word": "captions.", "startMs": 1450, "endMs": 2100},
                ]
            }
        ),
        encoding="utf-8",
    )

    rendered = _execute_job({
        "type": "RENDER_FINAL",
        "entityId": "synthetic",
        "id": "job-synthetic",
        "payload": {
            "sourceId": "source-synthetic",
            "sourceSha256": sha256_file(src),
            "transcriptVersionId": "transcript-synthetic",
            "sourceVideoPath": str(src),
            "startMs": 0,
            "endMs": 5000,
            "wordsJsonPath": str(words_file),
            "wordsSha256": sha256_file(words_file),
            "framingDataPath": framing["framingDataPath"],
            "framingSha256": sha256_file(framing["framingDataPath"]),
            "framingMode": framing["recommendedFramingMode"],
            "denoiseAudio": True,
        },
    }, tmp_path, [], lambda *_: None, lease_id="lease-synthetic")
    out_meta = probe_media(rendered["outputPath"])
    assert out_meta["width"] == 1080
    assert out_meta["height"] == 1920
    assert out_meta["hasAudio"] is True
    assert abs(out_meta["durationMs"] - 5000) < 400
    assert len(rendered["sha256"]) == 64


def test_piecewise_crop_expression_covers_multiple_shots() -> None:
    framing = {
        "shots": [
            {"startRelMs": 0, "endRelMs": 3000, "centerXNorm": 0.25, "trajectory": [{"relMs": 0, "cxNorm": 0.25}]},
            {"startRelMs": 3000, "endRelMs": 6000, "centerXNorm": 0.75, "trajectory": [{"relMs": 3000, "cxNorm": 0.75}]},
        ]
    }
    expr = build_crop_x_expression(1920, 1080, 608, framing, "AUTO_ACTIVE_SPEAKER", None)
    assert "if(lt(t\\,3.000)\\," in expr
    assert "176" in expr  # 0.25 * 1920 - 304 = 176
    assert "1136" in expr  # 0.75 * 1920 - 304 = 1136


def test_escape_ass_text_preserves_braces() -> None:
    escaped = escape_ass_text("hello {world}")
    assert "(" not in escaped
    assert r"\{" in escaped and r"\}" in escaped


def test_llm_proxy_fallback_warning_is_surfaced(tmp_path: Path) -> None:
    words_file = tmp_path / "words.json"
    words_file.write_text(
        json.dumps(
            {
                "words": [
                    {"index": i, "word": tok, "startMs": i * 600, "endMs": i * 600 + 450}
                    for i, tok in enumerate(
                        "Why do 90 percent of creators fail early? Here is the biggest mistake nobody talks about and how to fix it right now.".split()
                    )
                ]
            }
        ),
        encoding="utf-8",
    )

    def broken_proxy(_sys: str, _usr: str) -> tuple[str, str, str]:
        raise RuntimeError("DPAPI key missing")

    res = recommend_candidates(words_file, llm_proxy_fn=broken_proxy)
    assert res["llmProvider"] == "heuristic"
    assert res["fallbackWarning"] is not None
    assert "DPAPI key missing" in res["fallbackWarning"]


def test_worker_assert_allowed_blocks_escape(tmp_path: Path) -> None:
    allowed = tmp_path / "media"
    allowed.mkdir()
    outside = tmp_path / "secret.mp4"
    outside.write_text("no")
    try:
        _assert_allowed(outside, [allowed], "Source video")
        assert False, "Should have raised RuntimeError"
    except RuntimeError:
        pass


def test_multisegment_watermark_and_no_audio_render(tmp_path: Path) -> None:
    src = tmp_path / "src_audio.mp4"
    wm = tmp_path / "wm.png"
    src_silent = tmp_path / "src_silent.mp4"
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=25:duration=6",
            "-f", "lavfi", "-i", "sine=frequency=440:duration=6",
            "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-shortest", str(src),
        ],
        check=True,
        timeout=60,
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-f", "lavfi", "-i", "color=c=red:s=80x80:d=1",
            "-frames:v", "1", str(wm),
        ],
        check=True,
        timeout=30,
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-f", "lavfi", "-i", "testsrc2=size=1280x720:rate=25:duration=4",
            "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p",
            "-an", str(src_silent),
        ],
        check=True,
        timeout=30,
    )

    # Multi-segment with non-overlapping afade + watermark overlay.
    out_multi = render_clip(
        src,
        tmp_path / "multi_wm.mp4",
        0,
        5000,
        segments_json=[{"inMs": 0, "outMs": 2000}, {"inMs": 3000, "outMs": 5000}],
        watermark_asset_path=wm,
        is_preview=True,
    )
    assert out_multi["width"] == 540 and out_multi["height"] == 960
    assert abs(out_multi["durationMs"] - 4000) < 250

    # Video without audio track must render cleanly without [0:a]atrim crash.
    out_silent = render_clip(
        src_silent,
        tmp_path / "silent_multi.mp4",
        0,
        3000,
        segments_json=[{"inMs": 0, "outMs": 1200}, {"inMs": 2000, "outMs": 3200}],
        is_preview=True,
    )
    assert out_silent["width"] == 540 and out_silent["height"] == 960
    assert probe_media(out_silent["outputPath"])["hasAudio"] is False
