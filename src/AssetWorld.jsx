import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

const ids=['about','projects','journey','contact'];
export default function AssetWorld({selected,onSelect, mode="earth", onReady, travelProgress=0}) {
 const host=useRef(null), selectedRef=useRef(selected), selectRef=useRef(onSelect), progressRef=useRef(travelProgress);const [status,setStatus]=useState('Loading the world');
 selectedRef.current=selected;selectRef.current=onSelect;progressRef.current=travelProgress;
 useEffect(()=>{
  const el=host.current;if(!el)return;let disposed=false,renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch{setStatus('3D is unavailable on this device. Use the destination buttons to explore.');return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=mode==='galaxy'?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;el.appendChild(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.01,100);camera.position.set(0,2.3,12);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.enableZoom=false;controls.enabled=mode==='earth';controls.minDistance=7;controls.maxDistance=19;controls.minPolarAngle=.45;controls.maxPolarAngle=2.3;controls.target.set(0,.15,0);
  scene.add(new THREE.HemisphereLight(0xc8e3ff,0x4d2d2a,2));const sun=new THREE.DirectionalLight(0xffe0b7,3);sun.position.set(4,7,7);scene.add(sun);
  const earth=new THREE.Group();if(mode==='earth')scene.add(earth);const planet=new THREE.Mesh(new THREE.SphereGeometry(2.08,48,32),new THREE.MeshStandardMaterial({color:0x102639,roughness:.85,metalness:.15}));earth.add(planet);
  const glow=new THREE.Mesh(new THREE.SphereGeometry(2.2,40,32),new THREE.MeshBasicMaterial({color:0x478eb3,transparent:true,opacity:.09,side:THREE.BackSide}));earth.add(glow);
  let pending=1, failures=0;const done=(ok)=>{if(disposed)return;if(!ok)failures++;pending--;if(!pending){setStatus(failures?'Model could not be loaded.':'');onReady?.()}};
  const ply=new PLYLoader();
  if(mode==='earth')ply.load('/models/earthquakes.ply',g=>{if(disposed){g.dispose();return}g.computeBoundingSphere();g.scale(2.1/63.85,2.1/63.85,2.1/63.85);const dots=new THREE.Points(g,new THREE.PointsMaterial({size:.027,vertexColors:true,transparent:true,opacity:.95,sizeAttenuation:true}));earth.add(dots);done(true)},undefined,()=>done(false));
  if(mode==='galaxy')ply.load('/models/galaxy.ply',g=>{if(disposed){g.dispose();return}g.computeBoundingBox();const center=g.boundingBox.getCenter(new THREE.Vector3());g.translate(-center.x,-center.y,-center.z);g.scale(.021,.021,.021);const stars=new THREE.Points(g,new THREE.PointsMaterial({size:.025,vertexColors:true,sizeAttenuation:true}));stars.position.set(0,0,0);scene.add(stars);done(true)},undefined,()=>done(false));
  const manager=new THREE.LoadingManager();manager.setURLModifier(url=>{const file=url.split(/[\\/]/).pop();return /\.tga$/i.test(file)?'/models/phoenix/'+file+'.png':url});let mixer;const loader=new FBXLoader(manager);
  if(mode==='phoenix')loader.load('/models/phoenix/fly.fbx',model=>{if(disposed)return;const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3());model.position.sub(center);const rig=new THREE.Group();rig.add(model);rig.scale.setScalar(.0048);rig.position.set(0,0,0);rig.rotation.y=-.65;scene.add(rig);if(model.animations.length){mixer=new THREE.AnimationMixer(model);mixer.clipAction(model.animations[0]).play()}done(true)},undefined,()=>done(false));
  const resize=()=>{camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight)};window.addEventListener('resize',resize);resize();const clock=new THREE.Clock();let frame;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const animate=()=>{const delta=Math.min(clock.getDelta(),.05),time=clock.elapsedTime;if(!reduce){earth.rotation.y+=delta*.045;mixer?.update(delta);}if(mode==='galaxy'){const progress=reduce?0:progressRef.current;camera.position.set(0, 2.3*(1-progress), 12-11.7*progress);camera.lookAt(0,0,0);}else{controls.update();}renderer.render(scene,camera);frame=requestAnimationFrame(animate)};animate();
  return()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('resize',resize);controls.dispose();scene.traverse(o=>{o.geometry?.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{Object.values(m).forEach(v=>{if(v?.isTexture)v.dispose()});m.dispose()})});renderer.dispose();el.removeChild(renderer.domElement)};
 },[]);
 return <div className="asset-world"><div className="earth-canvas" ref={host} aria-label="Interactive 3D world. Drag to orbit and scroll to zoom."/>{status&&mode!=='galaxy'&&<div className="model-status" role="status">{status}</div>}{mode==='earth'&&<div className="world-instructions">DRAG TO ORBIT <span>·</span> SCROLL TO EXPLORE</div>}</div>
}
