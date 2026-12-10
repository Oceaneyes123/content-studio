// Starter Remotion Composition: copy to `src/videos/<slug>/<Slug>Short.tsx`
// and change the engine import below to `../../engine`.
import React, { useMemo } from "react";
import { StudioSceneComposer, groupWordsToCards } from "../../../../src/engine";
import { EPISODE_PLAN, EPISODE_DURATION_SEC, EPISODE_FRAMES } from "./PLAN";
import { buildEpisodeSets } from "./sets";

export { EPISODE_FRAMES };

export const EpisodeStarterExample: React.FC<{
  wordsData?: { words: { word: string; start: number; end: number }[] };
  audioPath?: string;
}> = ({ wordsData = { words: [] }, audioPath }) => {
  const captions = useMemo(
    () => groupWordsToCards(wordsData.words, { endTimeLimit: EPISODE_DURATION_SEC }),
    [wordsData]
  );

  return (
    <StudioSceneComposer
      plan={EPISODE_PLAN}
      buildSets={buildEpisodeSets}
      captions={captions}
      audioSrc={audioPath}
    />
  );
};
