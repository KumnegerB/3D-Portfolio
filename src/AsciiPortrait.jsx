import React, {useEffect, useRef, useState} from 'react';

export default function AsciiPortrait(){
 const image=useRef(null),output=useRef(null),[active,setActive]=useState(false);
 useEffect(()=>{const img=image.current,canvas=output.current;if(!img||!canvas)return;
  let cells=[],frame=0,resizeFrame=0,lastDraw=0,visible=false,pointer={x:0,y:0,inside:false};
  const ctx=canvas.getContext('2d'),ramp=' .,:;irsXA253hMHGS#9B&@';
  const render=time=>{frame=0;if(!visible)return;if(time-lastDraw<32){frame=requestAnimationFrame(render);return}lastDraw=time;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.font='12px monospace';ctx.textBaseline='top';let moving=false;
   for(const c of cells){const dx=pointer.x-(c.x+c.ox),dy=pointer.y-(c.y+c.oy),distance=Math.hypot(dx,dy),inRange=pointer.inside&&distance<85;if(inRange){const force=(1-distance/85)*.25;c.vx+=dx*force*.04;c.vy+=(dy+16)*force*.04}c.vx=(c.vx-c.ox*.085)*.78;c.vy=(c.vy-c.oy*.085)*.78;c.ox+=c.vx;c.oy+=c.vy;if(inRange||Math.abs(c.ox)+Math.abs(c.oy)+Math.abs(c.vx)+Math.abs(c.vy)>.12)moving=true;ctx.fillStyle=c.color;ctx.fillText(c.char,c.x+c.ox,c.y+c.oy)}
   if(moving)frame=requestAnimationFrame(render);
  };
  const schedule=()=>{if(visible&&!frame)frame=requestAnimationFrame(render)};
  const build=()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{if(!img.complete||!img.naturalWidth||!img.clientWidth||!img.clientHeight)return;
   const cols=135,cw=7.2,ch=12,rows=Math.max(1,Math.round(cols*(img.clientHeight/img.clientWidth)*(cw/ch))),sample=document.createElement('canvas');sample.width=cols;sample.height=rows;const input=sample.getContext('2d',{willReadFrequently:true});
   const sourceAspect=img.naturalWidth/img.naturalHeight,targetAspect=img.clientWidth/img.clientHeight;let sx=0,sy=0,sw=img.naturalWidth,sh=img.naturalHeight;if(sourceAspect>targetAspect){sw=sh*targetAspect;sx=(img.naturalWidth-sw)/2}else{sh=sw/targetAspect;sy=(img.naturalHeight-sh)/2}
   input.drawImage(img,sx,sy,sw,sh,0,0,cols,rows);const data=input.getImageData(0,0,cols,rows).data;canvas.width=Math.round(cols*cw);canvas.height=rows*ch;cells=[];
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=(y*cols+x)*4;if(data[i+3]<45)continue;const lum=(data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722)/255,level=Math.round(55+lum*200),char=ramp[Math.min(ramp.length-1,Math.floor(Math.pow(lum,.8)*(ramp.length-1)))];if(char!==' ')cells.push({x:x*cw,y:y*ch,ox:0,oy:0,vx:0,vy:0,char,color:`rgb(${level},${level},${level})`})}schedule();
  })};
  const onEnter=()=>{visible=true;schedule()},onLeave=e=>{pointer.inside=false;if(e.pointerType==='mouse')setActive(false);schedule()},onMove=e=>{const rect=canvas.getBoundingClientRect();pointer={x:(e.clientX-rect.left)*canvas.width/rect.width,y:(e.clientY-rect.top)*canvas.height/rect.height,inside:true};visible=true;schedule()};
  const parent=img.parentElement;const onPress=e=>{const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*canvas.width/rect.width,y=(e.clientY-rect.top)*canvas.height/rect.height;for(const c of cells){const dx=c.x-x,dy=c.y-y,distance=Math.hypot(dx,dy),angle=distance>.1?Math.atan2(dy,dx):Math.random()*Math.PI*2,strength=8+8*Math.max(0,1-distance/Math.hypot(canvas.width,canvas.height));c.vx+=Math.cos(angle)*strength+(Math.random()-.5)*4;c.vy+=Math.sin(angle)*strength+(Math.random()-.5)*4}pointer.inside=false;visible=true;schedule()};parent.addEventListener('pointerdown',onPress);parent.addEventListener('pointerenter',onEnter);parent.addEventListener('pointerleave',onLeave);parent.addEventListener('pointermove',onMove);parent.addEventListener('focus',onEnter);const observer=new ResizeObserver(build);observer.observe(img);img.addEventListener('load',build);build();
  return()=>{cancelAnimationFrame(frame);cancelAnimationFrame(resizeFrame);observer.disconnect();img.removeEventListener('load',build);parent.removeEventListener('pointerdown',onPress);parent.removeEventListener('pointerenter',onEnter);parent.removeEventListener('pointerleave',onLeave);parent.removeEventListener('pointermove',onMove);parent.removeEventListener('focus',onEnter)};
 },[]);
 return <button type="button" className={'story-portrait ascii-portrait '+(active?'is-ascii':'')} onClick={e=>{if(e.detail===0||matchMedia('(hover: none)').matches)setActive(value=>!value)}} aria-pressed={active} aria-label="Show or hide ASCII portrait"><img ref={image} src="/assets/cyberpunk-portrait-cutout.png" alt="Cyberpunk portrait of a hooded figure in a spiked mask"/><canvas ref={output} className="ascii-art" aria-hidden="true"/></button>;
}
