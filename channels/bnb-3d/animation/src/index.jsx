import React,{useLayoutEffect,useRef} from 'react';
import {Composition,registerRoot,useCurrentFrame,useVideoConfig} from 'remotion';
import {bakery} from './videos/bakery/bakery';
function Shot({create=bakery}){
 const ref=useRef(null), rig=useRef(null);
 const frame=useCurrentFrame(), {fps,width,height}=useVideoConfig();
 useLayoutEffect(()=>{
  rig.current=create(ref.current);
  return ()=>rig.current.dispose();
 },[create]);
 useLayoutEffect(()=>rig.current.draw(frame/fps),[frame,fps]);
 return <canvas ref={ref} width={width} height={height}/>;
}
import {TitoBoy,duration} from "./videos/tito-boy/Episode";
import {Nanay,duration as nanayFrames} from "./videos/nanay/Episode";
import {Spaghetti,duration as spaghettiFrames} from "./videos/spaghetti/Episode";
import {pandesal} from './videos/00-unang-pandesal-preview/film';
function UnangPandesal(){return <Shot create={pandesal}/>;}
import {saranggola} from './videos/01-saranggola-preview/film';
import {TawilisPreview,previewFrames} from './videos/04-sardinas-sa-lawa-ng-taal/Episode';
import {FastFoodIce,calculateIceMetadata,defaultProps,episodeFrames} from './videos/05-bakit-maraming-yelo/Episode';
import {SnrCake,calculateSnrCakeMetadata,defaultProps as snrDefaultProps,episodeFrames as snrFrames} from './videos/06-bakit-nagkakagulo-sa-cake-ng-snr/Episode';
import {BuyOneTakeOne,calculateBuyOneTakeOneMetadata,defaultProps as b1t1DefaultProps,episodeFrames as b1t1Frames} from './videos/07-bakit-paborito-ng-grocery-ang-buy-one-take-one/Episode';
import {Episode as Checkout,calculateEpisodeMetadata as calculateCheckoutMetadata} from './videos/08-bakit-may-tsokolate-sa-cashier/Episode';
import checkoutProps from './videos/08-bakit-may-tsokolate-sa-cashier/preview.json';
function Saranggola(){return <Shot create={saranggola}/>;}
registerRoot(()=> <>
 <Composition id="Checkout" component={Checkout} width={1080} height={1920} fps={30} durationInFrames={Math.ceil(checkoutProps.seconds * 30)} defaultProps={checkoutProps} calculateMetadata={calculateCheckoutMetadata}/>
 <Composition id="BuyOneTakeOne" component={BuyOneTakeOne} width={1080} height={1920} fps={30} durationInFrames={b1t1Frames} defaultProps={b1t1DefaultProps} calculateMetadata={calculateBuyOneTakeOneMetadata}/>
 <Composition id="SnrCake" component={SnrCake} width={1080} height={1920} fps={30} durationInFrames={snrFrames} defaultProps={snrDefaultProps} calculateMetadata={calculateSnrCakeMetadata}/>
 <Composition id="FastFoodIce" component={FastFoodIce} width={1080} height={1920} fps={30} durationInFrames={episodeFrames} defaultProps={defaultProps} calculateMetadata={calculateIceMetadata}/>
 <Composition id="TawilisPreview" component={TawilisPreview} width={1080} height={1920} fps={30} durationInFrames={previewFrames}/>
 <Composition id="SaranggolaPreview" component={Saranggola} width={1080} height={1920} fps={30} durationInFrames={300}/>
 <Composition id="UnangPandesalPreview" component={UnangPandesal} width={1080} height={1920} fps={30} durationInFrames={300}/>
 <Composition id="Spaghetti" component={Spaghetti} width={1080} height={1920} fps={30} durationInFrames={spaghettiFrames}/>
 <Composition id="Nanay" component={Nanay} width={1080} height={1920} fps={30} durationInFrames={nanayFrames}/>
 <Composition id="TitoBoy" component={TitoBoy} width={1080} height={1920} fps={30} durationInFrames={duration}/><Composition id="Bakery" component={Shot} width={1080} height={1920} fps={30} durationInFrames={300}/></>);


