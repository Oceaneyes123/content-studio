import { Composition } from "remotion";
import { FoodHolesShort } from "./videos/food-holes/FoodHolesShort";
import { FPS, FRAMES } from "./videos/food-holes/PLAN";
import { MercurySmShort } from "./videos/mercury-sm/MercurySmShort";
import { FPS as MERCURY_FPS, FRAMES as MERCURY_FRAMES } from "./videos/mercury-sm/PLAN";
import { JollibeeMcDonaldsShort } from "./videos/jollibee-mcdonalds/JollibeeMcDonaldsShort";
import { FPS as JB_FPS, FRAMES as JB_FRAMES } from "./videos/jollibee-mcdonalds/PLAN";

export const RemotionRoot = () => (
  <>
    <Composition id="FoodHolesShort" component={FoodHolesShort} fps={FPS} durationInFrames={FRAMES} width={1080} height={1920} />
    <Composition id="MercurySmShort" component={MercurySmShort} fps={MERCURY_FPS} durationInFrames={MERCURY_FRAMES} width={1080} height={1920} />
    <Composition id="JollibeeMcDonaldsShort" component={JollibeeMcDonaldsShort} fps={JB_FPS} durationInFrames={JB_FRAMES} width={1080} height={1920} />
  </>
);
