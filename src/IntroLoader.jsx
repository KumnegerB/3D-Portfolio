import React, {useEffect, useRef, useState} from 'react';

export default function IntroLoader({onComplete,label="LOADING PORTFOLIO"}){
 const logo=useRef(null),completeRef=useRef(onComplete),[departing,setDeparting]=useState(false);
 completeRef.current=onComplete;
 useEffect(()=>{
  let animation,flightTimer,finishTimer,cancelled=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finish=()=>{if(!cancelled)completeRef.current()};
  flightTimer=setTimeout(()=>{
   const source=logo.current,target=document.querySelector('[data-brand-logo]');
   setDeparting(true);
   if(!source||!target||reduced){finishTimer=setTimeout(finish,reduced?200:500);return}
   const from=source.getBoundingClientRect(),to=target.getBoundingClientRect();
   const dx=(to.left+to.width/2)-(from.left+from.width/2),dy=(to.top+to.height/2)-(from.top+from.height/2),scale=to.width/from.width;
   animation=source.animate([{transform:'translate(-50%, -50%) translate(0, 0) scale(1)'},{transform:`translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${scale})`}],{duration:1450,easing:'cubic-bezier(.76, 0, .24, 1)',fill:'forwards'});
   animation.finished.then(finish).catch(()=>{});
  },reduced?150:1000);
  return()=>{cancelled=true;clearTimeout(flightTimer);clearTimeout(finishTimer);animation?.cancel()};
 },[]);
 return <div className={'intro-loader '+(departing?'is-departing':'')} aria-hidden="true"><div className="intro-loader-bg"/><div className="intro-loader-ring"/><img ref={logo} className="intro-loader-logo" src="/assets/KBLogo1.png" alt=""/><div className="intro-loader-label">{label}</div></div>;
}
