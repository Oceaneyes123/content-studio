import { useCallback, useEffect, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import words from "../../../../../../productions/bakit-nga-ba/44-jollibee-mcdonalds/jesse-stress/caption-words.json";
import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import { cue, FPS, PLAN } from "./PLAN";
import { buildSets, type BrandImages } from "./sets";

const captions = groupWordsToCards(words, {
  maxWords: 2,
  maxChars: 18,
  maxGapSec: 0.22,
  endTimeLimit: PLAN.durationSec,
});

function ContextLabel() {
  const t = useCurrentFrame() / FPS;
  const myth = t >= cue.misconception && t < cue.hotelling;
  const hotelling = t >= cue.hotelling && t < cue.research;
  const foodCourt = t >= cue.foodCourt && t < cue.moreCustomers;
  if (!myth && !hotelling && !foodCourt) return null;

  const bg = myth ? "#893b4a" : hotelling ? "#315477" : "#a86a24";
  const text = myth ? "Iniisip ng marami" : hotelling ? "Hotelling's Law" : "Mini Food Court";
  return (
    <AbsoluteFill style={{ pointerEvents: "none", padding: "140px 80px", alignItems: "flex-start" }}>
      <div
        style={{
          background: bg,
          border: "4px solid #2d243a",
          borderRadius: 14,
          padding: "12px 24px",
          fontFamily: "Arial, sans-serif",
          fontSize: 44,
          fontWeight: 800,
          color: "#fff5dc",
          boxShadow: "0 6px 0 #2d243a",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
}

export function JollibeeMcDonaldsShort() {
  const [logos, setLogos] = useState<BrandImages>();
  const [handle] = useState(() => delayRender("Load Jollibee and McDonald's logos"));

  useEffect(() => {
    let active = true;
    const loadLogo = async (file: string) => {
      const image = new Image();
      image.src = staticFile(`jollibee-mcdonalds/${file}`);
      await image.decode();
      return image;
    };
    Promise.all([
      loadLogo("jollibee-logo.svg"),
      loadLogo("jollibee-wordmark.svg"),
      loadLogo("mcdonalds-arches.svg"),
    ])
      .then(([jollibeeLogo, jollibeeWordmark, mcdonaldsArches]) => {
        if (active) setLogos({ jollibeeLogo, jollibeeWordmark, mcdonaldsArches });
      })
      .catch((error: unknown) => {
        if (active) cancelRender(error instanceof Error ? error : new Error(String(error)));
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (logos) continueRender(handle);
  }, [handle, logos]);

  const episodeSets = useCallback(() => (logos ? buildSets(logos) : []), [logos]);
  if (!logos) return null;

  return (
    <AbsoluteFill>
      <StudioSceneComposer
        plan={PLAN}
        buildSets={episodeSets}
        captions={captions}
        audioSrc="jollibee-mcdonalds/mix.wav"
      />
      <ContextLabel />
    </AbsoluteFill>
  );
}
