import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import { makeLogoGeometry } from './logoGeometry.js';
import logoContours from './logoContours.json';

const logoColors = {
 dark: { hero: [0x636d70, 0x515b60], background: [0xffffff, 0xdddddd], beam: 0xb7ffcf },
 light: { hero: [0x272e32, 0x181f24], background: [0x080808, 0x101010], beam: 0x287c51 },
};

export default function LogoScene({inBackground=false,theme="dark",heroBeam,intro=false}){
 const host=useRef(null),backgroundRef=useRef(inBackground),materialRef=useRef(null),themeRef=useRef(theme),introRef=useRef(intro),wakeRef=useRef(null),[status,setStatus]=useState('Preparing 3D logo');
 backgroundRef.current=inBackground;themeRef.current=theme;introRef.current=intro;
 useEffect(()=>{wakeRef.current?.()},[inBackground,theme,intro]);
 useEffect(()=>{
  const el=host.current;if(!el)return;let renderer,alive=true,raf=0,delayTimer=0;
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true})}catch{setStatus('3D is unavailable on this device');window.__portfolioLogoReady=true;window.dispatchEvent(new Event('portfolio-logo-ready'));return}
  const compact=window.innerWidth<=800;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,compact?1.15:1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,100);camera.position.set(0,0,11);
  const spotlight = new THREE.SpotLight(logoColors[themeRef.current].beam, 0, 0, .2, .7);
  scene.add(spotlight, spotlight.target);
  const drag={active:false,pointerId:null,x:0,y:0,offsetX:0,offsetY:0};
  const onStart=e=>{if(e.button!==0)return;drag.active=true;drag.pointerId=e.pointerId;drag.x=e.clientX;drag.y=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);wake()};
  const onMove=e=>{if(!drag.active||e.pointerId!==drag.pointerId)return;drag.offsetY=Math.max(-1.5,Math.min(1.5,drag.offsetY+(e.clientX-drag.x)*.008));drag.offsetX=Math.max(-1,Math.min(1,drag.offsetX+(e.clientY-drag.y)*.008));drag.x=e.clientX;drag.y=e.clientY};
  const onEnd=e=>{if(e.pointerId!==drag.pointerId)return;drag.active=false;drag.pointerId=null};
  renderer.domElement.addEventListener('pointerdown',onStart);renderer.domElement.addEventListener('pointermove',onMove);renderer.domElement.addEventListener('pointerup',onEnd);renderer.domElement.addEventListener('pointercancel',onEnd);renderer.domElement.addEventListener('lostpointercapture',onEnd);
  scene.add(new THREE.HemisphereLight(0xffffff,0x6f8980,1.45));const keyLight=new THREE.DirectionalLight(0xffffff,2.6);keyLight.position.set(6,6,8);const fillLight=new THREE.DirectionalLight(0xffffff,1.5);fillLight.position.set(-6,-4,-6);scene.add(keyLight,fillLight);
  const root=new THREE.Group();scene.add(root);
  try{
    const geometry=makeLogoGeometry(logoContours);
    const [front, side] = logoColors[themeRef.current][backgroundRef.current?'background':'hero'];
    const material = [
     new THREE.MeshStandardMaterial({ color: front, roughness: .29, metalness: .68 }),
     new THREE.MeshStandardMaterial({ color: side, roughness: .38, metalness: .6 }),
    ];
    materialRef.current=material;const mesh=new THREE.Mesh(geometry,material);mesh.position.z=-.11;root.add(mesh);
    root.rotation.set(-.04,-.17,0);setStatus('');window.__portfolioLogoReady=true;window.dispatchEvent(new Event('portfolio-logo-ready'));
   }catch(error){console.error(error);setStatus('Could not prepare the logo');window.__portfolioLogoReady=true;window.dispatchEvent(new Event('portfolio-logo-ready'))}
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setPixelRatio(Math.min(devicePixelRatio||1,window.innerWidth<=800?1.15:window.innerWidth>=1920?1.2:1.5));camera.aspect=w/h;camera.position.z=w<500?14:11;camera.updateProjectionMatrix();renderer.setSize(w,h);wake()};window.addEventListener('resize',resize);const sizeObserver=new ResizeObserver(resize);sizeObserver.observe(el);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targetFront=new THREE.Color(),targetSide=new THREE.Color(),beamColor=new THREE.Color();
  const frameHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  let t=0,idleAmplitude=1;
  const wake=()=>{if(alive&&!document.hidden&&!raf)raf=requestAnimationFrame(draw)};
  wakeRef.current=wake;
  const draw=()=>{
   raf=0;
   if(!alive||document.hidden||backgroundRef.current)return;
   const theme = themeRef.current;
   const colors = logoColors[theme];
   let colorsSettled = false;
   if(materialRef.current){
    const [front, side] = colors[backgroundRef.current?'background':'hero'];
    targetFront.set(front);
    targetSide.set(side);
    const c0 = materialRef.current[0].color;
    const c1 = materialRef.current[1].color;
    c0.lerp(targetFront,.07);
    c1.lerp(targetSide,.07);
    const d0 = Math.abs(c0.r - targetFront.r) + Math.abs(c0.g - targetFront.g) + Math.abs(c0.b - targetFront.b);
    const d1 = Math.abs(c1.r - targetSide.r) + Math.abs(c1.g - targetSide.g) + Math.abs(c1.b - targetSide.b);
    if (d0 < 0.001 && d1 < 0.001) {
     c0.copy(targetFront);
     c1.copy(targetSide);
     colorsSettled = true;
    }
   }

   let beamIntensity = 0;
   const beam = heroBeam?.current;
   if (beam?.active && !backgroundRef.current) {
    const bounds = el.getBoundingClientRect();
    if (bounds.height > 0) {
     const centerX = bounds.left + bounds.width / 2;
     const centerY = bounds.top + bounds.height / 2;
     const cameraDepth = camera.position.z;
     const sourceDepth = cameraDepth * .45;
     const targetScale = frameHeight * cameraDepth / bounds.height;
     const sourceScale = frameHeight * (cameraDepth - sourceDepth) / bounds.height;
     // Project the on-screen beam onto the logo, with the light in front of the mesh.
     spotlight.position.set((beam.sourceX - centerX) * sourceScale, (centerY - beam.sourceY) * sourceScale, sourceDepth);
     spotlight.target.position.set((beam.targetX - centerX) * targetScale, (centerY - beam.targetY) * targetScale, 0);
     const distance = spotlight.position.distanceTo(spotlight.target.position);
     spotlight.angle = Math.atan2(beam.spread * targetScale, distance);
     beamIntensity = (theme === 'dark' ? 3.8 : 10) * distance ** 2;
    }
   }
   spotlight.color.lerp(beamColor.set(colors.beam), .1);
   spotlight.intensity += (beamIntensity - spotlight.intensity) * (reduced ? 1 : .14);

   if(!reduced)t+=.008;
   if(!drag.active){drag.offsetX*=.9;drag.offsetY*=.9;if(Math.abs(drag.offsetX)<.0001)drag.offsetX=0;if(Math.abs(drag.offsetY)<.0001)drag.offsetY=0}
   idleAmplitude+=((backgroundRef.current?0:1)-idleAmplitude)*.08;
   const settledInBg = backgroundRef.current && colorsSettled && idleAmplitude < 0.001 && spotlight.intensity < 0.01 && !drag.active && drag.offsetX === 0 && drag.offsetY === 0;
   if (settledInBg) {
    idleAmplitude = 0;
    spotlight.intensity = 0;
    root.rotation.y = -.17;
    root.rotation.x = -.04;
    renderer.render(scene, camera);
    return;
   }
   root.rotation.y=-.17+(reduced?0:Math.sin(t)*.16*idleAmplitude)+drag.offsetY;
   root.rotation.x=-.04+drag.offsetX;
   const t0=performance.now();
   renderer.render(scene,camera);
   const renderMs=performance.now()-t0;
   if(introRef.current)return;
   if(renderMs>28){
    if(!delayTimer)delayTimer=window.setTimeout(()=>{delayTimer=0;wake()},Math.min(250,Math.round(renderMs*3)));
   }else{
    raf=requestAnimationFrame(draw);
   }
  };const onVisibility=()=>{if(alive&&!document.hidden&&!raf&&!delayTimer)wake()};document.addEventListener('visibilitychange',onVisibility);resize();draw();
  return()=>{alive=false;wakeRef.current=null;document.removeEventListener('visibilitychange',onVisibility);materialRef.current=null;cancelAnimationFrame(raf);window.clearTimeout(delayTimer);window.removeEventListener('resize',resize);sizeObserver.disconnect();renderer.domElement.removeEventListener('pointerdown',onStart);renderer.domElement.removeEventListener('pointermove',onMove);renderer.domElement.removeEventListener('pointerup',onEnd);renderer.domElement.removeEventListener('pointercancel',onEnd);renderer.domElement.removeEventListener('lostpointercapture',onEnd);const geometries=new Set(),materials=new Set();scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m))});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();el.removeChild(renderer.domElement)};
 },[]);
 return <div className="asset-world"><div className="earth-canvas" ref={host} role="img" aria-label="Your logo displayed as an extruded 3D model"/>{status&&<div className="model-status" role="status">{status}</div>}<div className="world-instructions">DRAG TO ROTATE <span>·</span> SCROLL TO EXPLORE</div></div>
}
