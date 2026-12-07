import React, {useEffect, useRef, useState} from 'react';
import LogoScene from './LogoScene.jsx';

export default function LogoBackdrop({theme,heroBeam}){
 const backdrop=useRef(null),[inBackground,setInBackground]=useState(false);
 useEffect(()=>{let frame;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
  const anchor=document.getElementById('logo-anchor'),node=backdrop.current;if(!anchor||!node)return;
  const rect=anchor.getBoundingClientRect(),height=Math.max(window.innerHeight,1),travel=Math.max(0,Math.min(1,window.scrollY/(height*.8))),eased=travel*travel*(3-2*travel);
  const width=rect.width,boxHeight=rect.height;if(!width||!boxHeight)return;
  const centerScale=Math.max(1,Math.min(Math.min(window.innerWidth*.84,900)/width,Math.min(height*.88,850)/boxHeight));
  const project=document.getElementById('projects'),projectRect=project?.getBoundingClientRect(),clamp=value=>Math.max(0,Math.min(1,value));
  let projectMix=0;if(projectRect){const entering=clamp((height*.75-projectRect.top)/(height*.75)),leaving=clamp((projectRect.bottom-height*.25)/(height*.75));projectMix=entering*leaving;projectMix=projectMix*projectMix*(3-2*projectMix)}
  const targetX=window.innerWidth/2+(Math.max(80,window.innerWidth*.13)-window.innerWidth/2)*projectMix,targetScale=centerScale+(Math.max(.72,centerScale*.58)-centerScale)*projectMix;
  const dx=(targetX-(rect.left+width/2))*eased,dy=(height/2-(rect.top+boxHeight/2))*eased,scale=1+(targetScale-1)*eased;
  node.style.left=rect.left+'px';node.style.top=rect.top+'px';node.style.width=width+'px';node.style.height=boxHeight+'px';node.style.transform=`translate3d(${dx}px,${dy}px,0) scale(${scale})`;node.style.opacity=String(1-eased*(.6-projectMix*.16));node.style.pointerEvents=travel<.05?'auto':'none';
  setInBackground(window.scrollY>=height*.8);
 });};window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);update();return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',update);window.removeEventListener('resize',update)}},[]);
 return <div className="logo-backdrop" ref={backdrop}><LogoScene inBackground={inBackground} theme={theme} heroBeam={heroBeam}/></div>;
}
