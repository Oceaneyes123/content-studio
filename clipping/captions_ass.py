"""ASS v4+ word-level highlight caption generator constrained to vertical platform safe margins."""

from __future__ import annotations

import re
from typing import Any

PLAY_RES_X = 1080
PLAY_RES_Y = 1920
SAFE_MARGIN_L = 84
SAFE_MARGIN_R = 164
SAFE_MARGIN_V = 440

TEMPLATES: dict[str, dict[str, Any]] = {
    "hormozi-pop": {
        "wordsPerCard": 3,
        "fontName": "Arial Black",
        "fontSize": 70,
        "primaryColor": "&H00FFFFFF",
        "highlightColor": "&H004DD8FF",  # warm amber-gold in BGR (&HBBGGRR)
        "outlineColor": "&H00000000",
        "backColor": "&H90000000",
        "borderStyle": 1,
        "outline": 6,
        "shadow": 3,
        "uppercase": True,
        "popScale": 108,
    },
    "clean-pill": {
        "wordsPerCard": 3,
        "fontName": "Segoe UI",
        "fontSize": 60,
        "primaryColor": "&H00F4F1F0",
        "highlightColor": "&H00FFB8C7",  # soft lavender accent in BGR
        "outlineColor": "&H66141418",
        "backColor": "&HB0141418",
        "borderStyle": 3,
        "outline": 14,
        "shadow": 0,
        "uppercase": False,
        "popScale": 104,
    },
    "podcast-minimal": {
        "wordsPerCard": 5,
        "fontName": "Segoe UI",
        "fontSize": 56,
        "primaryColor": "&H00FFFFFF",
        "highlightColor": "&H00ADD691",  # soft mint highlight in BGR
        "outlineColor": "&H00000000",
        "backColor": "&H80000000",
        "borderStyle": 1,
        "outline": 4,
        "shadow": 2,
        "uppercase": False,
        "popScale": 103,
    },
}


def format_ass_time(ms: int) -> str:
    safe = max(0, int(round(ms)))
    total_cs = safe // 10
    cs = total_cs % 100
    total_s = total_cs // 100
    s = total_s % 60
    total_m = total_s // 60
    m = total_m % 60
    h = total_m // 60
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def escape_ass_text(text: str) -> str:
    """Escape ASS override braces and backslashes without altering text into parentheses."""
    return (
        text.replace("\r", " ")
        .replace("\n", " ")
        .replace("\\", r"\ ")
        .replace("{", r"\{")
        .replace("}", r"\}")
        .strip()
    )


def map_words_to_clip_time(
    words: list[dict[str, Any]],
    segments: list[dict[str, int]],
    overrides: dict[str, str] | None = None,
) -> list[dict[str, Any]]:
    """Map source-timeline words into contiguous clip-local milliseconds respecting segment trims."""
    clip_words: list[dict[str, Any]] = []
    offset_ms = 0
    ov = overrides or {}
    for seg in segments:
        seg_in = int(seg["inMs"])
        seg_out = int(seg["outMs"])
        if seg_out <= seg_in:
            continue
        for w in words:
            w_start = int(w["startMs"])
            w_end = int(w["endMs"])
            if w_end <= seg_in or w_start >= seg_out:
                continue
            local_start = offset_ms + max(0, w_start - seg_in)
            local_end = offset_ms + min(seg_out - seg_in, w_end - seg_in)
            if local_end <= local_start:
                continue
            key = str(w.get("index", ""))
            raw_text = str(ov.get(key, w.get("word", ""))).strip()
            if not raw_text:
                continue
            clip_words.append(
                {
                    "index": w.get("index"),
                    "word": raw_text,
                    "startMs": local_start,
                    "endMs": local_end,
                }
            )
        offset_ms += seg_out - seg_in
    return clip_words


def group_caption_cards(
    clip_words: list[dict[str, Any]],
    max_words: int = 3,
    pause_break_ms: int = 350,
) -> list[list[dict[str, Any]]]:
    """Group clip-local words into rhythmic phrase cards (matches captions.js pause/punctuation logic)."""
    cards: list[list[dict[str, Any]]] = []
    group: list[dict[str, Any]] = []

    def flush() -> None:
        if group:
            cards.append(list(group))
            group.clear()

    for w in clip_words:
        if group and (w["startMs"] - group[-1]["endMs"]) > pause_break_ms:
            flush()
        group.append(w)
        if len(group) >= max_words or re.search(r"[.!?,;:]$", w["word"]):
            flush()
    flush()
    return cards


def build_ass_content(
    clip_words: list[dict[str, Any]],
    template_id: str = "hormozi-pop",
    hook_banner_text: str = "",
    margin_v: int = SAFE_MARGIN_V,
    margin_l: int = SAFE_MARGIN_L,
    margin_r: int = SAFE_MARGIN_R,
) -> str:
    tpl = TEMPLATES.get(template_id, TEMPLATES["hormozi-pop"])
    safe_mv = max(SAFE_MARGIN_V, int(margin_v))
    safe_ml = max(SAFE_MARGIN_L, int(margin_l))
    safe_mr = max(SAFE_MARGIN_R, int(margin_r))

    header = "\n".join(
        [
            "[Script Info]",
            "Title: Clipping Studio Captions",
            "ScriptType: v4.00+",
            f"PlayResX: {PLAY_RES_X}",
            f"PlayResY: {PLAY_RES_Y}",
            "ScaledBorderAndShadow: yes",
            "WrapStyle: 0",
            "",
            "[V4+ Styles]",
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
            f"Style: Default,{tpl['fontName']},{tpl['fontSize']},{tpl['primaryColor']},{tpl['highlightColor']},{tpl['outlineColor']},{tpl['backColor']},1,0,0,0,100,100,0,0,{tpl['borderStyle']},{tpl['outline']},{tpl['shadow']},2,{safe_ml},{safe_mr},{safe_mv},1",
            f"Style: HookBanner,{tpl['fontName']},54,&H00FFFFFF,&H00FFFFFF,&H00121218,&HC0121218,1,0,0,0,100,100,0,0,3,16,0,8,90,90,210,1",
            "",
            "[Events]",
            "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
        ]
    )

    events: list[str] = []
    if hook_banner_text.strip():
        banner = escape_ass_text(hook_banner_text.strip()[:90])
        events.append(f"Dialogue: 2,{format_ass_time(0)},{format_ass_time(2500)},HookBanner,,0,0,0,,{banner}")

    cards = group_caption_cards(clip_words, max_words=int(tpl["wordsPerCard"]))
    pop = int(tpl["popScale"])
    hl = tpl["highlightColor"]
    base_c = tpl["primaryColor"]
    upper = bool(tpl["uppercase"])

    for card in cards:
        for active_idx, active_word in enumerate(card):
            t0 = int(active_word["startMs"])
            if active_idx + 1 < len(card):
                t1 = max(t0 + 40, int(card[active_idx + 1]["startMs"]))
            else:
                t1 = max(t0 + 80, int(active_word["endMs"]))

            parts: list[str] = []
            for j, w in enumerate(card):
                tok = escape_ass_text(w["word"])
                if upper:
                    tok = tok.upper()
                if j == active_idx:
                    parts.append(f"{{\\c{hl}&\\fscx{pop}\\fscy{pop}}}{tok}{{\\c{base_c}&\\fscx100\\fscy100}}")
                else:
                    parts.append(tok)
            line = " ".join(parts)
            events.append(f"Dialogue: 1,{format_ass_time(t0)},{format_ass_time(t1)},Default,,0,0,0,,{line}")

    return header + "\n" + "\n".join(events) + "\n"
