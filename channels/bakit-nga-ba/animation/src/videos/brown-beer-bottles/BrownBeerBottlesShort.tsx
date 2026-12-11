import { useCallback, useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import words from "../../../../../../productions/bakit-nga-ba/45-brown-na-bote-ng-beer/caption-words.json";
import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import { PLAN } from "./PLAN";
import { buildSets, type BrandImages } from "./sets";

const captions = groupWordsToCards(words, {
  maxWords: 2,
  maxChars: 15,
  maxGapSec: 0.22,
  endTimeLimit: PLAN.durationSec,
});

export function BrownBeerBottlesShort() {
  const [logos, setLogos] = useState<BrandImages>();
  const [handle] = useState(() => delayRender("Load the official beer logos"));

  useEffect(() => {
    let active = true;
    async function loadLogo(filename: string) {
      const image = new Image();
      image.src = staticFile(`brown-beer-bottles/${filename}`);
      await image.decode();
      return image;
    }

    Promise.all([loadLogo("pale-pilsen-logo.png"), loadLogo("red-horse-logo.png")])
      .then(([palePilsen, redHorse]) => {
        if (active) setLogos({ palePilsen, redHorse });
      })
      .catch((error: unknown) => {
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
    <StudioSceneComposer
      plan={PLAN}
      buildSets={episodeSets}
      captions={captions}
      audioSrc="brown-beer-bottles/mix.wav"
    />
  );
}
