import * as THREE from 'three';

// Trace the visible silhouette into closed outlines and preserve interior cutouts.
export function makeLogoGeometry(pixels,width,height,transparent,background){
 const mask=new Uint8Array(width*height);let minX=width,minY=height,maxX=0,maxY=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y*width+x)*4,a=pixels[i+3];if(a<64)continue;
  const difference=Math.max(Math.abs(pixels[i]-background[0]),Math.abs(pixels[i+1]-background[1]),Math.abs(pixels[i+2]-background[2]));
  if(!transparent&&difference<28)continue;mask[y*width+x]=1;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
 }
 if(maxX<minX)throw new Error('Logo has no visible foreground');
 const span=Math.max(maxX-minX+1,maxY-minY+1),unit=5/span,edges=new Map();
 const filled=(x,y)=>x>=0&&x<width&&y>=0&&y<height&&mask[y*width+x]===1;
 const add=(x1,y1,x2,y2)=>{const key=y1*(width+1)+x1,next=y2*(width+1)+x2;if(!edges.has(key))edges.set(key,[]);edges.get(key).push(next)};
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++)if(filled(x,y)){
  if(!filled(x,y-1))add(x,y,x+1,y);if(!filled(x+1,y))add(x+1,y,x+1,y+1);if(!filled(x,y+1))add(x+1,y+1,x,y+1);if(!filled(x-1,y))add(x,y+1,x,y);
 }
 const loops=[];while(edges.size){const start=edges.keys().next().value;let current=start,keys=[],guard=0;
  do{keys.push(current);const choices=edges.get(current);if(!choices?.length)break;const next=choices.pop();if(!choices.length)edges.delete(current);current=next}while(current!==start&&++guard<width*height*4);
  if(current!==start||keys.length<8)continue;
  const raw=keys.map(k=>({x:k%(width+1),y:Math.floor(k/(width+1))}));const simplified=[];
  for(let i=0;i<raw.length;i++){const prev=raw[(i+raw.length-1)%raw.length],p=raw[i],next=raw[(i+1)%raw.length];if((p.x-prev.x)*(next.y-p.y)!==(p.y-prev.y)*(next.x-p.x))simplified.push(p)}
  if(simplified.length<3)continue;let area=0;for(let i=0;i<simplified.length;i++){const a=simplified[i],b=simplified[(i+1)%simplified.length];area+=a.x*b.y-b.x*a.y}if(Math.abs(area)<12)continue;
  loops.push({points:simplified,area:area/2});
 }
 const inside=(p,poly)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)hit=!hit}return hit};
 const mapPoint=p=>new THREE.Vector2((p.x-(minX+maxX)/2)*unit,((minY+maxY)/2-p.y)*unit);
 function pathFrom(points,shape){const mapped=points.map(mapPoint);const mid=(a,b)=>new THREE.Vector2((a.x+b.x)/2,(a.y+b.y)/2);const first=mid(mapped[mapped.length-1],mapped[0]);shape.moveTo(first.x,first.y);for(let i=0;i<mapped.length;i++){const p=mapped[i],end=mid(p,mapped[(i+1)%mapped.length]);shape.quadraticCurveTo(p.x,p.y,end.x,end.y)}shape.closePath();return shape}

 const outlines=loops.filter(l=>l.area>0).map(l=>({...l,shape:pathFrom(l.points,new THREE.Shape())}));
 for(const hole of loops.filter(l=>l.area<0)){const owner=outlines.filter(o=>inside(hole.points[0],o.points)).sort((a,b)=>Math.abs(a.area)-Math.abs(b.area))[0];if(owner)owner.shape.holes.push(pathFrom(hole.points,new THREE.Path()))}
 if(!outlines.length)throw new Error('Could not trace logo outline');
 return new THREE.ExtrudeGeometry(outlines.map(o=>o.shape),{depth:.22,bevelEnabled:false,curveSegments:2});
}
