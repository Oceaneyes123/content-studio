import {useCallback, useEffect, useState} from "react";
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from "remotion";
import words from "../../../../../../productions/bakit-nga-ba/mercury-drug-sa-sm/jesse-stress-revised-ending/caption-words.json";
import {groupWordsToCards, StudioSceneComposer} from "../../engine";
import {cue, FPS, PLAN} from "./PLAN";
import {buildSets, type BrandImages} from "./sets";

const captions = groupWordsToCards(words, {
  maxWords: 2, maxChars: 18, maxGapSec: .22, endTimeLimit: PLAN.durationSec,
});

function ContextLabel() {
  const t = useCurrentFrame() / FPS;
  const rumor = t >= cue.legend && t < cue.correction;
  const statement = t >= cue.letter && t < cue.venture;
  if (!rumor && !statement) return null;
  return (
    <AbsoluteFill style={{pointerEvents: "none", padding: "140px 80px", alignItems: "flex-start"}}>
      <div style={{
        background: rumor ? "#893b4a" : "#315477", border: "4px solid #2d243a", borderRadius: 14,
        padding: "12px 24px", fontFamily: "Arial, sans-serif", fontSize: 44, fontWeight: 800,
        color: "#fff5dc", boxShadow: "0 6px 0 #2d243a",
      }}>
        {rumor ? "Kuwentong kumalat" : "Pahayag ng SM · 2002"}
      </div>
    </AbsoluteFill>
  );
}

export function MercurySmShort() {
  const [logos, setLogos] = useState<BrandImages>();
  const [handle] = useState(() => delayRender("Load storefront wordmarks"));
  useEffect(() => {
    let active = true;
    const loadLogo = async (file: string) => {
      const image = new Image();
      image.src = staticFile(`mercury-sm/${file}`);
      await image.decode();
      return image;
    };
    Promise.all([
      loadLogo("mercury-drug-wordmark.png"),
      loadLogo("sm-supermalls.svg"),
      loadLogo("watsons.svg"),
    ]).then(([mercury, sm, watsons]) => {
      if (active) setLogos({mercury, sm, watsons});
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
    <AbsoluteFill>
      <StudioSceneComposer plan={PLAN} buildSets={episodeSets} captions={captions} audioSrc="mercury-sm-music-up/mix.wav" />
      <ContextLabel />
    </AbsoluteFill>
  );
}
