import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

export interface WordTiming {
  word: string;
  start: number;
  end: number;
}

export interface CaptionCard {
  text: string;
  start: number;
  end: number;
}

/**
 * Automatically groups word-level Whisper alignments into crisp 1-to-3 word
 * single-line cards (<= 18 characters, splitting cleanly on punctuation or pauses).
 */
export function groupWordsToCards(
  words: WordTiming[],
  opts: { maxWords?: number; maxChars?: number; maxGapSec?: number; endTimeLimit?: number } = {}
): CaptionCard[] {
  const maxWords = opts.maxWords ?? 3;
  const maxChars = opts.maxChars ?? 18;
  const maxGap = opts.maxGapSec ?? 0.28;
  const limit = opts.endTimeLimit ?? Infinity;

  const cards: CaptionCard[] = [];
  let curWords: string[] = [];
  let curStart = 0;
  let curEnd = 0;

  const flush = () => {
    if (curWords.length > 0) {
      cards.push({
        text: curWords.join(" "),
        start: curStart,
        end: Math.min(limit, curEnd + 0.06),
      });
      curWords = [];
    }
  };

  for (const w of words) {
    if (w.start >= limit) break;
    const clean = w.word.trim();
    if (!clean) continue;

    if (curWords.length === 0) {
      curWords = [clean];
      curStart = w.start;
      curEnd = Math.min(limit, w.end);
    } else {
      const candidateLen = curWords.join(" ").length + 1 + clean.length;
      const gap = w.start - curEnd;
      const prevWord = curWords[curWords.length - 1];
      const prevEndedClause = /[.,!?;:…]$/.test(prevWord);

      if (
        curWords.length >= maxWords ||
        candidateLen > maxChars ||
        gap > maxGap ||
        prevEndedClause
      ) {
        flush();
        curWords = [clean];
        curStart = w.start;
        curEnd = Math.min(limit, w.end);
      } else {
        curWords.push(clean);
        curEnd = Math.min(limit, w.end);
      }
    }
  }
  flush();

  // Prevent 1-frame overlaps between consecutive cards
  for (let i = 0; i < cards.length - 1; i++) {
    if (cards[i].end > cards[i + 1].start) {
      cards[i].end = cards[i + 1].start;
    }
  }
  return cards;
}

export interface StudioSubtitlesProps {
  cards: CaptionCard[];
  /** Vertical placement in % of frame height (default 76% safe lower-center band). */
  topPercent?: number;
}

/**
 * Benchmark-compliant vertical short captions:
 *  - Single-line ("nowrap"), uniform #FFFFFF fill (zero distracting yellow flashes)
 *  - Heavy geometric sans weight (900) with crisp thick #0E0E12 stroke
 *  - Snappy 4-frame scale micro-pop on card entry
 *  - Strictly inside horizontal [9%, 91%] and vertical [72%, 80%] safe zones
 */
export const StudioSubtitles: React.FC<StudioSubtitlesProps> = ({
  cards,
  topPercent = 76,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const active = cards.find((c) => t >= c.start && t < c.end);
  if (!active) return null;

  const elapsedFrames = (t - active.start) * fps;
  const popProgress = Math.min(1, Math.max(0, elapsedFrames / 3.5));
  // Subtle overshoot pop: 0.92 -> 1.03 -> 1.00
  const scale =
    popProgress < 0.7
      ? 0.92 + (popProgress / 0.7) * 0.11
      : 1.03 - ((popProgress - 0.7) / 0.3) * 0.03;

  const charCount = active.text.length;
  const fontSize = charCount > 16 ? 62 : charCount > 13 ? 70 : 76;

  return (
    <div
      style={{
        position: "absolute",
        left: "9%",
        right: "9%",
        top: `${topPercent}%`,
        transform: `translateY(-50%) scale(${scale.toFixed(4)})`,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        pointerEvents: "none",
        zIndex: 20,
      }}
    >
      <span
        style={{
          fontFamily:
            "'Montserrat', 'Poppins', 'Arial Rounded MT Bold', 'Segoe UI', system-ui, sans-serif",
          fontWeight: 900,
          fontSize: `${fontSize}px`,
          lineHeight: 1.08,
          letterSpacing: "-0.015em",
          color: "#FFFFFF",
          whiteSpace: "nowrap",
          WebkitTextStroke: "15px #0E0E12",
          paintOrder: "stroke fill",
          textShadow: "0 6px 14px rgba(10, 8, 16, 0.55)",
        }}
      >
        {active.text}
      </span>
    </div>
  );
};
