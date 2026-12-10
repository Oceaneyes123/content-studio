/**
 * @deprecated Use `StudioSubtitles` + `groupWordsToCards` from `src/engine` instead.
 * Kept aligned with `STYLE_BIBLE.md` uniform `#FFFFFF` single-line spec for any legacy callers.
 */
import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

export type CaptionCue = {
  /** Start time in seconds (supports `from` or `start`). */
  from?: number;
  start?: number;
  /** End time in seconds (supports `to` or `end`). */
  to?: number;
  end?: number;
  /** Full line text (split on whitespace if `words` is omitted). */
  text?: string;
  /** Explicit word array (overrides `text`). */
  words?: string[];
  /** Zero-based indices of emphasis words (rendered in yellow). */
  emphasis?: number[];
  /** Case-insensitive words to highlight in yellow automatically. */
  emphasisWords?: string[];
  /** Override base text color (default `#FFFFFF`). */
  color?: string;
  /** Override emphasis color (default `#FACC15`). */
  emphasisColor?: string;
};

export type SubtitlesProps = {
  cues: CaptionCue[];
  /** Bottom offset in px (default 510 -> ~70% y on 1080x1920). */
  bottom?: number;
  /** Font size in px (default 74 -> ~3.85% of 1920px height). */
  fontSize?: number;
  /** Outer stroke width in px (default 13). */
  strokePx?: number;
};

export const Subtitles: React.FC<SubtitlesProps> = ({
  cues,
  bottom = 510,
  fontSize = 74,
  strokePx = 13,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const active = cues.find((c) => {
    const s = c.from ?? c.start ?? 0;
    const e = c.to ?? c.end ?? 0;
    return t >= s && t < e;
  });
  if (!active) return null;

  const words = active.words ?? (active.text ? active.text.trim().split(/\s+/) : []);
  if (words.length === 0) return null;

  const startSec = active.from ?? active.start ?? 0;
  const elapsed = Math.max(0, t - startSec);
  const pop = interpolate(elapsed, [0, 0.08], [0.92, 1.0], { extrapolateRight: "clamp" });
  const emphSet = new Set(active.emphasis ?? []);
  const emphWords = new Set((active.emphasisWords ?? []).map((w) => w.toLowerCase()));
  const baseColor = active.color ?? "#FFFFFF";
  const emphColor = active.emphasisColor ?? baseColor;

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: bottom,
      }}
    >
      <div
        style={{
          maxWidth: "84%",
          display: "inline-flex",
          flexWrap: "nowrap",
          justifyContent: "center",
          columnGap: "0.26em",
          rowGap: "0.08em",
          textAlign: "center",
          fontFamily: "'Montserrat', 'Arial Rounded MT Bold', 'Nunito', sans-serif",
          fontSize,
          fontWeight: 900,
          lineHeight: 1.15,
          letterSpacing: "0.01em",
          whiteSpace: "nowrap",
          WebkitTextStroke: `${strokePx}px #030000`,
          paintOrder: "stroke fill",
          textShadow: "0 6px 4px rgba(0, 0, 0, 0.85)",
          transform: `scale(${pop.toFixed(4)})`,
          transformOrigin: "center bottom",
        }}
      >
        {words.map((w, i) => {
          const clean = w.replace(/[^a-zA-Z0-9'-]/g, "").toLowerCase();
          const isEmph = emphSet.has(i) || emphWords.has(clean);
          return (
            <span
              key={`${i}-${w}`}
              style={{
                color: isEmph ? emphColor : baseColor,
                whiteSpace: "nowrap",
              }}
            >
              {w}
            </span>
          );
        })}
      </div>
    </div>
  );
};
