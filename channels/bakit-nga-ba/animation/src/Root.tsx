import { Composition } from "remotion";
import { FoodHolesShort } from "./videos/food-holes/FoodHolesShort";
import { FPS, FRAMES } from "./videos/food-holes/PLAN";
import { MercurySmShort } from "./videos/mercury-sm/MercurySmShort";
import { FPS as MERCURY_FPS, FRAMES as MERCURY_FRAMES } from "./videos/mercury-sm/PLAN";
import { JollibeeMcDonaldsShort } from "./videos/jollibee-mcdonalds/JollibeeMcDonaldsShort";
import { FPS as JB_FPS, FRAMES as JB_FRAMES } from "./videos/jollibee-mcdonalds/PLAN";
import { BrownBeerBottlesShort } from "./videos/brown-beer-bottles/BrownBeerBottlesShort";
import { FPS as BEER_FPS, FRAMES as BEER_FRAMES } from "./videos/brown-beer-bottles/PLAN";
import { ChippyHeadspaceShort } from "./videos/chippy-headspace/ChippyHeadspaceShort";
import { FPS as CHIPPY_FPS, FRAMES as CHIPPY_FRAMES } from "./videos/chippy-headspace/PLAN";

import { YakultBottleShort } from "./videos/yakult-bottle/YakultBottleShort";
import { FPS as YAKULT_FPS, FRAMES as YAKULT_FRAMES } from "./videos/yakult-bottle/PLAN";
import { MangInasalJollibeeShort } from "./videos/mang-inasal-jollibee/MangInasalJollibeeShort";
import { FPS as INASAL_FPS, FRAMES as INASAL_FRAMES } from "./videos/mang-inasal-jollibee/PLAN";

export const RemotionRoot = () => (
  <>
    <Composition id="FoodHolesShort" component={FoodHolesShort} fps={FPS} durationInFrames={FRAMES} width={1080} height={1920} />
    <Composition id="MercurySmShort" component={MercurySmShort} fps={MERCURY_FPS} durationInFrames={MERCURY_FRAMES} width={1080} height={1920} />
    <Composition id="JollibeeMcDonaldsShort" component={JollibeeMcDonaldsShort} fps={JB_FPS} durationInFrames={JB_FRAMES} width={1080} height={1920} />
    <Composition id="BrownBeerBottlesShort" component={BrownBeerBottlesShort} fps={BEER_FPS} durationInFrames={BEER_FRAMES} width={1080} height={1920} />
    <Composition id="ChippyHeadspaceShort" component={ChippyHeadspaceShort} fps={CHIPPY_FPS} durationInFrames={CHIPPY_FRAMES} width={1080} height={1920} />
    <Composition id="YakultBottleShort" component={YakultBottleShort} fps={YAKULT_FPS} durationInFrames={YAKULT_FRAMES} width={1080} height={1920} />
    <Composition id="MangInasalJollibeeShort" component={MangInasalJollibeeShort} fps={INASAL_FPS} durationInFrames={INASAL_FRAMES} width={1080} height={1920} />
  </>
);
