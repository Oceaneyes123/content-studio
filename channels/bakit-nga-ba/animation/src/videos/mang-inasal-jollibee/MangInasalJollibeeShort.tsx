import { useCallback, useEffect, useState } from "react";
import { Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { StudioSceneComposer } from "../../engine";
import { ExpansionMap, mangInasalLogo } from "./ExpansionMap";
import { FPS, PLAN } from "./PLAN";
import { buildSets, type StoreLogos } from "./sets";

const context = [
  { start: 19.74, end: 23.42, text: "Iloilo, 2003", top: 1490 },
  { start: 42.83, end: 45.40, text: "2010" },
  { start: 60.17, end: 62.35, text: "70% stake" },
  { start: 62.36, end: 64.09, text: "₱3 billion" },
];

export function MangInasalJollibeeShort() {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const label = context.find(({ start, end }) => t >= start && t < end);
  const [logos, setLogos] = useState<StoreLogos>();
  const [handle] = useState(() => delayRender("Load Video 48 storefront logos"));
  useEffect(() => {
    let active = true;
    const load = async (src: string) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    };
    Promise.all([
      load(staticFile("jollibee-mcdonalds/jollibee-logo.svg")),
      load(staticFile("jollibee-mcdonalds/jollibee-wordmark.svg")),
      load(mangInasalLogo),
    ]).then(([bee, jollibee, inasal]) => {
      if (active) setLogos({ bee, jollibee, inasal });
    }).catch((error: unknown) => {
      if (active) cancelRender(error instanceof Error ? error : new Error(String(error)));
    });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (logos) continueRender(handle);
  }, [handle, logos]);
  const episodeSets = useCallback(() => logos ? buildSets(logos) : [], [logos]);
  if (!logos) return null;
  return (
    <>
      <StudioSceneComposer plan={PLAN} buildSets={episodeSets} captions={[]}
        audioSrc="48-mang-inasal-jollibee/narration.wav" />
      <Audio src={staticFile("48-mang-inasal-jollibee/audible-score-foley.ogg")} />
      <ExpansionMap frame={frame} />
      {label && (
        <div style={{ position: "absolute", top: label.top ?? 258, left: 86, right: 86, textAlign: "center",
          pointerEvents: "none", fontFamily: "'Arial Black', Arial, sans-serif", fontWeight: 900,
          fontSize: 68, color: "#fff7df", WebkitTextStroke: "12px #242236", paintOrder: "stroke fill",
          filter: "drop-shadow(0 7px 4px #24223655)" }}>
          {label.text}
        </div>
      )}
    </>
  );
}
