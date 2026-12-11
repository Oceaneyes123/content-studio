import { Audio, staticFile, useCurrentFrame } from "remotion";
import { StudioSceneComposer } from "../../engine";
import { FPS, PLAN } from "./PLAN";
import { buildSets } from "./sets";

const context = [
  { start: 12.55, end: 15.85, text: "Jollibee × Mang Inasal" },
  { start: 19.74, end: 23.42, text: "Iloilo, 2003" },
  { start: 42.83, end: 45.40, text: "2010" },
  { start: 60.17, end: 62.35, text: "70% stake" },
  { start: 62.36, end: 64.09, text: "₱3 billion" },
];

export function MangInasalJollibeeShort() {
  const t = useCurrentFrame() / FPS;
  const label = context.find(({ start, end }) => t >= start && t < end);
  return (
    <>
      <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={[]}
        audioSrc="48-mang-inasal-jollibee/narration.wav" />
      <Audio src={staticFile("48-mang-inasal-jollibee/score-foley.ogg")} />
      {label && (
        <div style={{ position: "absolute", top: 258, left: 86, right: 86, textAlign: "center",
          pointerEvents: "none", fontFamily: "'Arial Black', Arial, sans-serif", fontWeight: 900,
          fontSize: 68, color: "#fff7df", WebkitTextStroke: "12px #242236", paintOrder: "stroke fill",
          filter: "drop-shadow(0 7px 4px #24223655)" }}>
          {label.text}
        </div>
      )}
    </>
  );
}
