import {useEffect} from 'react';

// Smooth deliberate mouse-wheel steps; keep trackpad, touch and keyboard native.
export default function useGentleScroll(){
 useEffect(()=>{let frame=0,target=window.scrollY,lastTime=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cancel=()=>{if(frame)cancelAnimationFrame(frame);frame=0;lastTime=0;target=window.scrollY};
  const animate=time=>{frame=0;const dt=lastTime?Math.min(time-lastTime,50):16;lastTime=time;const current=window.scrollY,difference=target-current;if(Math.abs(difference)<1){window.scrollTo({top:target,behavior:'instant'});lastTime=0;return}const blend=1-Math.exp(-dt/150);window.scrollTo({top:current+difference*blend,behavior:'instant'});frame=requestAnimationFrame(animate)};
  const nestedCanScroll=(node,delta)=>{const start=node instanceof Element?node:node?.parentElement||null;if(start?.closest('.drone-chat-panel'))return true;for(let el=start;el&&el!==document.body;el=el.parentElement){const style=getComputedStyle(el);if(/auto|scroll/.test(style.overflowY)&&el.scrollHeight>el.clientHeight+1&&((delta<0&&el.scrollTop>0)||(delta>0&&el.scrollTop+el.clientHeight<el.scrollHeight-1)))return true}return false};
  const wheel=e=>{if(reduced.matches||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented||Math.abs(e.deltaX)>Math.abs(e.deltaY)||nestedCanScroll(e.target,e.deltaY)){cancel();return}if(e.deltaMode===0&&Math.abs(e.deltaY)<40){cancel();return}e.preventDefault();const unit=e.deltaMode===1?16:e.deltaMode===2?window.innerHeight:1,max=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);if(!frame)target=window.scrollY;target=Math.max(0,Math.min(max,target+e.deltaY*unit*.65));if(!frame){lastTime=0;frame=requestAnimationFrame(animate)}};
  window.addEventListener('wheel',wheel,{passive:false});window.addEventListener('touchstart',cancel,{passive:true});window.addEventListener('pointerdown',cancel,{passive:true});window.addEventListener('keydown',cancel);return()=>{cancel();window.removeEventListener('wheel',wheel);window.removeEventListener('touchstart',cancel);window.removeEventListener('pointerdown',cancel);window.removeEventListener('keydown',cancel)};
 },[]);
}
