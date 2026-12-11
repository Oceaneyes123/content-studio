import { Audio, staticFile, useCurrentFrame } from "remotion";
import words from "../../../../../../productions/bakit-nga-ba/47-maliit-na-bote-ng-yakult/caption-words.json";
import { groupWordsToCards, StudioSceneComposer } from "../../engine";
import { FPS, PLAN } from "./PLAN";
import { buildSets } from "./sets";

const captions = groupWordsToCards(words, {
  maxWords: 2, maxChars: 16, maxGapSec: .22, endTimeLimit: PLAN.durationSec,
});

export function YakultBottleShort() {
  const t = useCurrentFrame() / FPS;
  return (
    <>
      <StudioSceneComposer plan={PLAN} buildSets={buildSets} captions={captions}
        audioSrc="yakult-bottle/narration.wav" />
      <Audio src={staticFile("yakult-bottle/foley.ogg")} />
      {t >= 41 && t < 43.6 && (
        <div style={{
          position: "absolute", top: "10%", left: "10%", right: "10%", textAlign: "center",
          fontFamily: "Arial, sans-serif", fontSize: 37, fontWeight: 800,
          color: "#fff5df", background: "#203b47", padding: "18px 12px", borderRadius: 22,
        }}>
          Australia 65 mL · Philippines 80 mL
        </div>
      )}
    </>
  );
}
