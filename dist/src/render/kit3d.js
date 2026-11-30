"use strict";
// ---- 3D building blocks shared by every stage (three.js). ----
// Unlit see-through meshes for everything drawn on the floor or in the air. `order` is the draw order
// (renderOrder): floor marks are transparent, so a fixed order keeps colours the same from every angle.
const TEAM={blue:0x2f7dff,red:0xff2a4d};
function glowMaterial(color,opacity=1){return new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false,fog:false})}
function shape(parent,geometry,color,opacity=1,order){
 const m=new THREE.Mesh(geometry,glowMaterial(color,opacity));
 if(order!=null)m.renderOrder=order;parent.add(m);return m;
}
// A flat mesh lying on the floor.
function floor(parent,geometry,color,opacity=1,order){const m=shape(parent,geometry,color,opacity,order);m.rotation.x=-Math.PI/2;return m}
const unitBall=new THREE.SphereGeometry(1,10,8);

// An ally: a coloured body and a head. `mark` is a coloured ring under the feet, `shell` a bubble.
function makePerson(parent){
 const group=new THREE.Group();parent.add(group);
 const body=shape(group,unitBall,0x8a8fa0,1,22);body.position.y=15;body.scale.set(7,10,5);
 const head=shape(group,unitBall,0xf2dfc4,1,22);head.position.y=28;head.scale.setScalar(5);
 const mark=floor(group,new THREE.RingGeometry(12,18,28),TEAM.blue,1,15);mark.position.y=2.2;
 const shell=shape(group,new THREE.SphereGeometry(24,16,12),0xffffff,.28,27);shell.position.y=18;
 return {group,body,head,mark,shell};
}
// The Urugugu tornado (also the hurricanes): a dark cone shell, a bright spiral and a foot disc.
// children[1] is the spiral (spun every frame), children[2] the foot (tinted to show who it chases).
const vortexSpiral=(()=>{const pts=[];for(let k=0;k<=42;k++){const f=k/42,a=f*Math.PI*5,rad=5+f*33;pts.push(new THREE.Vector3(Math.cos(a)*rad,3+f*76,Math.sin(a)*rad))}return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),42,2,4,false)})();
const VORTEX_RADIUS=33;
function makeVortex(parent){
 const v=new THREE.Group();parent.add(v);
 const shell=shape(v,new THREE.ConeGeometry(VORTEX_RADIUS*1.32,83,13,1,true),0x68289f,.72);shell.rotation.z=Math.PI;shell.position.y=39;
 shape(v,vortexSpiral,0xd492ff,.9);
 const foot=floor(v,new THREE.CircleGeometry(VORTEX_RADIUS,96),0x7122ab,.6);foot.position.y=1;
 return v;
}
// A falling orb: a translucent body, a spinning wire net, a bright core, and its landing ring on the floor.
function makeOrb(parent){
 const group=new THREE.Group();parent.add(group);
 const body=shape(group,new THREE.IcosahedronGeometry(1,2),TEAM.blue,.5,23);
 const net=shape(group,new THREE.IcosahedronGeometry(.93,1),0xbff3ff,.55,24);net.material.wireframe=true;
 shape(group,new THREE.IcosahedronGeometry(.3,1),0xeafcff,.92,25);
 const landing=floor(parent,new THREE.RingGeometry(.9,1,40),0x7fd4ff,.9,9);
 return {group,body,net,landing};
}
// A ring band lying on the floor whose radii change every frame (Draupnir waves).
function bandGeometry(segments=128){
 const g=new THREE.BufferGeometry(),pos=new Float32Array((segments+1)*2*3),idx=[];
 for(let k=0;k<segments;k++){const a=2*k,b=a+1,c=a+2,d=a+3;idx.push(a,b,c,b,d,c)}
 g.setAttribute("position",new THREE.BufferAttribute(pos,3));g.setIndex(idx);g.userData.segments=segments;return g;
}
function setBand(g,inner,outer){
 const pos=g.attributes.position.array,n=g.userData.segments;
 for(let k=0;k<=n;k++){const a=k/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a);pos.set([c*inner,0,s*inner,c*outer,0,s*outer],k*6)}
 g.attributes.position.needsUpdate=true;g.computeBoundingSphere();
}
// White text on a sprite (numbers on the board, tags over players); the material colour tints it.
const textTextures=new Map();
function textTexture(text,w=64,h=64,font="bold 42px Segoe UI, sans-serif"){
 const key=text+"|"+w+"|"+h+"|"+font;
 if(!textTextures.has(key)){
  const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");
  g.font=font;g.textAlign="center";g.textBaseline="middle";
  g.lineWidth=7;g.strokeStyle="#1b1230";g.strokeText(text,w/2,h/2+2);g.fillStyle="#ffffff";g.fillText(text,w/2,h/2+2);
  textTextures.set(key,new THREE.CanvasTexture(c));
 }
 return textTextures.get(key);
}
function makeLabel(parent,text,size){
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:textTexture(text),transparent:true,depthWrite:false}));
 s.scale.setScalar(size);parent.add(s);return s;
}
function relabel(sprite,text){const map=textTexture(text);if(sprite.material.map!==map){sprite.material.map=map;sprite.material.needsUpdate=true}}
// A growing list of meshes: pool(n) returns the first n, building more when needed; the rest are hidden.
// show(item, on) hides or shows one item (default: its group or the mesh itself).
function meshPool(build,show=(m,on)=>{(m.group||m).visible=on}){
 const items=[];
 return n=>{while(items.length<n)items.push(build());items.forEach((m,k)=>show(m,k<n));return items.slice(0,n)};
}
