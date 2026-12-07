import React,{useEffect,useRef} from 'react';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';

export default function CursorDrone({intro, scanning=false, flight, heroBeam}){
 const host=useRef(null),introRef=useRef(intro),scanningRef=useRef(scanning);
 introRef.current=intro;
 scanningRef.current=scanning;
 useEffect(()=>{const el=host.current;if(!el)return;const size=128;let renderer;try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true})}catch{return}renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.setSize(size,size);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;el.appendChild(renderer.domElement);const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.01,100);camera.position.set(4,3,6);camera.lookAt(0,0,0);scene.add(new THREE.HemisphereLight(0xffffff,0xa4b7c4,3));const sun=new THREE.DirectionalLight(0xffffff,3);sun.position.set(4,7,8);scene.add(sun);const fill=new THREE.DirectionalLight(0xb6daff,2);fill.position.set(-5,3,-4);scene.add(fill);
 let disposed=false,frame=0,ready=false,modelRig=null,rotor=null,angle=0,sound=null,x=innerWidth*.72-size/2,y=innerHeight*.28-size/2,targetX=x,targetY=y,selectionActive=false,focus=null,hoverTarget=null,lastScan=0,contactArrived=false,hitAt=-Infinity,bank=0,drag=null,entryStarted=false,entering=false,wasFlying=false;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,clock=new THREE.Clock();
 Promise.all([new GLTFLoader().loadAsync('/models/cursor-drone/scene.gltf'),fetch('/models/cursor-drone/rotor-indices.json').then(r=>{if(!r.ok)throw Error('Missing rotor data');return r.json()})]).then(([gltf,indices])=>{if(disposed)return;const model=gltf.scene,background=model.getObjectByName('Plane');if(background)background.visible=false;const mesh=model.getObjectByName('helicopter_box_0');if(!mesh?.geometry)return;model.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(mesh);if(box.isEmpty())return;const bounds=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3()),longest=Math.max(bounds.x,bounds.y,bounds.z);if(!longest)return;model.position.sub(center);modelRig=new THREE.Group();modelRig.add(model);modelRig.scale.setScalar(3.1/longest);scene.add(modelRig);for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){if('metalness'in material)material.metalness=0;if('roughness'in material)material.roughness=Math.max(material.roughness,.65);if(material.color)material.color.multiplyScalar(2.4);material.needsUpdate=true}const position=mesh.geometry.attributes.position,normal=mesh.geometry.attributes.normal;rotor={position,normal,base:position.array.slice(),baseNormal:normal?.array.slice(),left:indices.left,right:indices.right};ready=true}).catch(error=>console.warn('Drone model could not be loaded:',error));
 const svgNS='http://www.w3.org/2000/svg',beam=document.createElementNS(svgNS,'svg'),defs=document.createElementNS(svgNS,'defs'),gradient=document.createElementNS(svgNS,'linearGradient'),beamPath=document.createElementNS(svgNS,'path');beam.setAttribute('class','drone-selection-beam');beam.setAttribute('aria-hidden','true');gradient.setAttribute('id','drone-beam-gradient');gradient.setAttribute('gradientUnits','userSpaceOnUse');for(const [offset,color,opacity] of [['0%','#b7ffcf','.28'],['70%','#94ffb5','.12'],['100%','#a8ffd1','0']]){const stop=document.createElementNS(svgNS,'stop');stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);stop.setAttribute('stop-opacity',opacity);gradient.appendChild(stop)}defs.appendChild(gradient);beamPath.setAttribute('fill','url(#drone-beam-gradient)');beam.append(defs,beamPath);document.body.appendChild(beam);
 const projection=document.createElement('div');projection.className='drone-projection';projection.setAttribute('aria-hidden','true');[...'THANK YOU!'].forEach((character,index)=>{const letter=document.createElement('span');letter.textContent=character===' '?'\u00a0':character;if(character!==' '){letter.className='drone-projection-letter';letter.style.setProperty('--flicker-time',`${5.5+(index*2.37)%7}s`);letter.style.setProperty('--flicker-delay',`${-(index*1.73)%8}s`)}projection.appendChild(letter)});document.body.appendChild(projection);
 const unlockSound=()=>{if(sound){if(sound.context.state==='suspended')sound.context.resume().catch(()=>{});return}try{const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;const context=new AudioContext(),gain=context.createGain(),filter=context.createBiquadFilter(),motor=context.createOscillator(),harmonic=context.createOscillator(),harmonicLevel=context.createGain();gain.gain.value=0;filter.type='lowpass';filter.frequency.value=550;motor.type='sawtooth';motor.frequency.value=82;harmonic.type='triangle';harmonic.frequency.value=124;harmonicLevel.gain.value=.32;motor.connect(filter);harmonic.connect(harmonicLevel).connect(filter);filter.connect(gain).connect(context.destination);motor.start();harmonic.start();sound={context,gain};if(context.state==='suspended')context.resume().catch(()=>{})}catch(error){console.warn('Drone sound unavailable:',error)}};
 const selectionChange=()=>{const selection=window.getSelection();selectionActive=!!selection&&selection.rangeCount>0&&!selection.isCollapsed};const onHoverTarget=e=>{hoverTarget=e.detail?.element||null};window.addEventListener('portfolio-drone-target',onHoverTarget);const onHit=()=>{hitAt=performance.now()};const hitTarget=el.querySelector('.drone-hit-target');const dragStart=e=>{if(e.pointerType==='mouse'&&e.button!==0)return;delete hitTarget.dataset.dragged;drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,originX:x,originY:y,x,y,moved:false};hitTarget.setPointerCapture(e.pointerId)};const dragMove=e=>{if(!drag||drag.id!==e.pointerId)return;const deltaX=e.clientX-drag.startX,deltaY=e.clientY-drag.startY;drag.moved ||= Math.hypot(deltaX,deltaY)>6;drag.x=Math.max(0,Math.min(innerWidth-size,drag.originX+deltaX*.42));drag.y=Math.max(0,Math.min(innerHeight-size,drag.originY+deltaY*.42))};const dragEnd=e=>{if(!drag||drag.id!==e.pointerId)return;const moved=drag.moved;drag=null;if(moved){hitTarget.dataset.dragged='true';setTimeout(()=>{if(hitTarget)delete hitTarget.dataset.dragged},0)}};hitTarget.addEventListener('pointerdown',dragStart);hitTarget.addEventListener('pointermove',dragMove);hitTarget.addEventListener('pointerup',dragEnd);hitTarget.addEventListener('pointercancel',dragEnd);hitTarget.addEventListener('lostpointercapture',dragEnd);window.addEventListener('portfolio-drone-hit',onHit);window.addEventListener('pointerdown',unlockSound,{capture:true,passive:true});window.addEventListener('keydown',unlockSound,{capture:true});document.addEventListener('selectionchange',selectionChange);
 const textBounds=node=>{const range=document.createRange();range.selectNodeContents(node);const rect=range.getBoundingClientRect();return rect.width&&rect.height?rect:node.getBoundingClientRect()};
 const scan=()=>{const contact=document.getElementById('contact'),contactRect=contact?.getBoundingClientRect();if(contactRect&&contactRect.top<innerHeight*.58&&contactRect.bottom>innerHeight*.2){if(focus?.kind!=='contact')contactArrived=false;focus={kind:'contact'};return}contactArrived=false;let best=null,bestScore=Infinity;for(const node of document.querySelectorAll('[data-drone-focus]')){const r=node.id==='logo-anchor'?node.getBoundingClientRect():textBounds(node);if(!r.width||!r.height||r.bottom<60||r.top>innerHeight-40||getComputedStyle(node).visibility==='hidden')continue;const score=Math.abs((r.top+r.bottom)/2-innerHeight*.46);if(score<bestScore){best={kind:node.id==='logo-anchor'?'logo':'element',node};bestScore=score}}focus=best};
 const drawBeam=(tx,ty,spread,drop)=>{
  const sx=x+size/2,sy=y+size*.57;
  const length=Math.max(1,Math.hypot(tx-sx,ty-sy));
  const px=-(ty-sy)/length,py=(tx-sx)/length;
  gradient.setAttribute('x1',sx);
  gradient.setAttribute('y1',sy);
  gradient.setAttribute('x2',tx);
  gradient.setAttribute('y2',ty);
  beamPath.setAttribute('d',`M ${sx+px*7} ${sy+py*7} L ${tx+px*spread} ${ty+py*spread} Q ${tx} ${ty+drop} ${tx-px*spread} ${ty-py*spread} L ${sx-px*7} ${sy-py*7} Z`);
 };
 const draw=now=>{const dt=Math.min(clock.getDelta(),.05);
  const caseFlight=flight?.current;
  if(!caseFlight&&(wasFlying||now-lastScan>300)){lastScan=now;scan()}
  wasFlying=Boolean(caseFlight);
  const shown=ready&&(!introRef.current||scanningRef.current)&&!document.hidden;
  let rect=null,hovering=!!hoverTarget?.isConnected,isContact=focus?.kind==='contact'&&!hovering;if(selectionActive){const sel=window.getSelection();if(sel&&!sel.isCollapsed&&sel.rangeCount)rect=sel.getRangeAt(0).getBoundingClientRect()}else if(hovering){rect=hoverTarget.getBoundingClientRect()}else if((focus?.kind==='element'||focus?.kind==='logo')&&focus.node.isConnected){const box=focus.node.getBoundingClientRect();if(focus.kind==='logo'){const width=Math.min(180,box.width*.3),height=Math.min(180,box.height*.4),cx=box.left+box.width*.5,cy=box.top+box.height*.48;rect={left:cx-width/2,right:cx+width/2,top:cy-height/2,bottom:cy+height/2,width,height}}else rect=textBounds(focus.node)}const space=document.querySelector('.drone-projection-space'),spaceRect=isContact&&space?space.getBoundingClientRect():null;if(isContact&&!selectionActive&&spaceRect){targetX=Math.max(0,Math.min(innerWidth-size,spaceRect.left+spaceRect.width/2-size/2));targetY=Math.max(40,Math.min(innerHeight-size,spaceRect.top+spaceRect.height*.22-size/2))}else if(focus?.kind==='logo'&&!hovering&&!selectionActive&&rect){const heading=document.querySelector('.hero-copy h1'),headingRect=heading?textBounds(heading):null;if(headingRect){targetX=Math.max(0,Math.min(innerWidth-size,headingRect.left+Math.min(110,headingRect.width*.25)-size/2));targetY=Math.max(55,Math.min(innerHeight-size,headingRect.top-size-20))}}else if(rect&&rect.width&&rect.height){const floatX=reduced?0:Math.sin(now*.0005)*18,floatY=reduced?0:Math.sin(now*.0007)*8;targetX=Math.max(0,Math.min(innerWidth-size,rect.left+rect.width/2-size/2+floatX));targetY=Math.max(55,Math.min(innerHeight-size,rect.top-size-18+floatY))}if(!entryStarted&&shown&&!scanningRef.current){entryStarted=true;entering=!reduced;if(!reduced){x=-size-30;y=Math.max(0,Math.min(innerHeight-size,targetY-35))}}if(caseFlight){
   targetX=caseFlight.x-size/2;
   targetY=caseFlight.y-size*.57;
   if(ready){entryStarted=true;entering=false;}
  }else if(drag){targetX=drag.x;targetY=drag.y}
  const dx=targetX-x,dy=targetY-y,distance=Math.hypot(dx,dy);
  const speed=caseFlight?14:drag?5:1.8;
  const smoothing=reduced||caseFlight?.stationary?1:1-Math.exp(-dt*speed);
  x+=dx*smoothing;
  y+=dy*smoothing;
  if(entering&&distance<18)entering=false;
  el.style.transform=`translate3d(${x}px,${y}px,0)`;el.style.opacity=shown?'1':'0';el.style.visibility=shown?'visible':'hidden';if(sound&&sound.context.state!=='closed')sound.gain.gain.setTargetAtTime(shown?(distance>3?.014:.005):0,sound.context.currentTime,.15);
  if(isContact&&!selectionActive&&spaceRect&&distance<14)contactArrived=true;
  const projecting=shown&&!scanningRef.current&&isContact&&!selectionActive&&!!spaceRect&&contactArrived;
  projection.style.opacity=projecting?'1':'0';
  if(spaceRect){projection.style.left=`${spaceRect.left+spaceRect.width/2}px`;projection.style.top=`${spaceRect.top+spaceRect.height*.72}px`}
  if(projecting)rect=projection.getBoundingClientRect();

  let beamOpacity=0;
  const logoLight=heroBeam.current;
  logoLight.active=false;
  beam.classList.toggle('is-case-beam',Boolean(caseFlight));
  if(shown&&caseFlight?.opacity){
   drawBeam(caseFlight.aimX,caseFlight.aimY,caseFlight.spread,14);
   beamOpacity=caseFlight.opacity;
  }else if(shown&&!entering&&!caseFlight&&rect&&rect.width>0&&rect.height>0&&rect.bottom>0&&rect.top<innerHeight&&rect.right>0&&rect.left<innerWidth){
   const tx=rect.left+rect.width/2,ty=rect.top+rect.height/2;
   const length=Math.hypot(tx-(x+size/2),ty-(y+size*.57));
   const range=focus?.kind==='logo'&&!hovering&&!selectionActive?Math.hypot(innerWidth,innerHeight):Math.min(420,innerHeight*.7);
   if((ty>y+size*.57+8||hovering)&&length<range){
    const spread=hovering?Math.min(180,Math.max(6,rect.width*.52)):Math.min(180,Math.max(22,rect.width*.5+10));
    if(focus?.kind==='logo'&&!hovering&&!selectionActive&&!scanningRef.current){
     const logo=document.querySelector('.logo-backdrop .earth-canvas')?.getBoundingClientRect();
     const targetX=logo?.width?logo.left+logo.width*.5:tx;
     const targetY=logo?.height?logo.top+logo.height*.48:ty;
     drawBeam(targetX,targetY,spread,Math.min(20,rect.height*.45));
     logoLight.active=true;
     logoLight.sourceX=x+size/2;
     logoLight.sourceY=y+size*.57;
     logoLight.targetX=targetX;
     logoLight.targetY=targetY;
     logoLight.spread=spread;
    }else drawBeam(tx,ty,spread,Math.min(20,rect.height*.45));
    beamOpacity=1;
   }
  }
  beam.style.opacity=beamOpacity;
 if(modelRig){if(!reduced){bank=THREE.MathUtils.damp(bank,THREE.MathUtils.clamp(-dx*.004,-.28,.28),5,dt);const hitElapsed=Number.isFinite(hitAt)?(now-hitAt)/1000:3,hitStrength=hitElapsed>=0&&hitElapsed<2?Math.exp(-hitElapsed*2):0;modelRig.rotation.z=bank+Math.sin(hitElapsed*16)*.8*hitStrength;modelRig.rotation.x=Math.sin(hitElapsed*12)*.55*hitStrength;const cameraYaw=Math.atan2(camera.position.x,camera.position.z);
  const yaw=caseFlight?.turn===undefined?Math.sin(hitElapsed*9)*.35*hitStrength:cameraYaw+caseFlight.turn;
  modelRig.rotation.y=THREE.MathUtils.damp(modelRig.rotation.y,yaw,22,dt);
  modelRig.position.y=Math.sin(now*.003)*.04-Math.sin(Math.min(Math.max(hitElapsed,0),2)*5)*.28*hitStrength;if(rotor){angle+=dt*18;for(const [indices,cx,direction] of [[rotor.left,-.249,-1],[rotor.right,.249,1]]){const cos=Math.cos(angle*direction),sin=Math.sin(angle*direction);for(const index of indices){const i=index*3,vx=rotor.base[i]-cx,vy=rotor.base[i+1];rotor.position.array[i]=cx+vx*cos-vy*sin;rotor.position.array[i+1]=vx*sin+vy*cos;if(rotor.normal&&rotor.baseNormal){const nx=rotor.baseNormal[i],ny=rotor.baseNormal[i+1];rotor.normal.array[i]=nx*cos-ny*sin;rotor.normal.array[i+1]=nx*sin+ny*cos}}}rotor.position.needsUpdate=true;if(rotor.normal)rotor.normal.needsUpdate=true}}renderer.render(scene,camera)}frame=requestAnimationFrame(draw)};frame=requestAnimationFrame(draw);
 return()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('pointerdown',unlockSound,true);window.removeEventListener('keydown',unlockSound,true);window.removeEventListener('portfolio-drone-hit',onHit);window.removeEventListener('portfolio-drone-target',onHoverTarget);document.removeEventListener('selectionchange',selectionChange);hitTarget.removeEventListener('pointerdown',dragStart);hitTarget.removeEventListener('pointermove',dragMove);hitTarget.removeEventListener('pointerup',dragEnd);hitTarget.removeEventListener('pointercancel',dragEnd);hitTarget.removeEventListener('lostpointercapture',dragEnd);beam.remove();projection.remove();if(sound&&sound.context.state!=='closed')sound.context.close().catch(()=>{});scene.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{Object.values(m).forEach(v=>{if(v?.isTexture)v.dispose()});m.dispose()})});renderer.dispose();el.removeChild(renderer.domElement)};
 },[]);return <div ref={host} className={'cursor-drone'+(scanning?' is-scanning':'')}><button type="button" className="drone-hit-target" aria-label="Drag or tap the drone" onClick={e=>{e.stopPropagation();if(e.currentTarget.dataset.dragged==='true'){delete e.currentTarget.dataset.dragged;return}window.dispatchEvent(new Event('portfolio-drone-hit'))}}/></div>;
}
