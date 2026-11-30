"use strict";
// ---- The trainee's character: body, glide wings and animation (three.js). ----
// Body: the original simple rig and its animation (user, 2026-11-30: keep it). Glide wings: Ludra's
// wings, the dungeon's own set (black feathers turning cyan at the tips, glowing cyan edges, silver
// filigree at the joints, ribbons of cyan light), opened with keys designed with Codex.
// makeHero(scene) builds it once; hero.update(s) poses it every frame from a plain state object (built
// in scene.js), so this file knows nothing about the fight:
//   s = {x, y, lift, facing, dt, speed (units/s), gait: "combat"|"jog"|"sprint", air, gliding, glideAge,
//        dashing, lunging, hold (true while paused or rewinding)}
// Local +z is where the character faces.
function makeHero(scene){
 const D=Math.PI/180;
 const ball=new THREE.SphereGeometry(1,8,6),cone=new THREE.ConeGeometry(1,1,6),tube=new THREE.CylinderGeometry(.75,1,1,7);
 const mats=new Map();
 function mesh(parent,geometry,color){
  if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,flatShading:true,side:THREE.DoubleSide}));
  const m=new THREE.Mesh(geometry,mats.get(color));parent.add(m);return m;
 }
 function oval(parent,pos,size,color){const m=mesh(parent,ball,color);m.position.set(...pos);m.scale.set(...size);return m}
 function bone(parent,a,b,r,color,point=false){
  const m=mesh(parent,point?cone:tube,color),v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  m.position.set(...a).addScaledVector(v,.5);m.scale.set(r,v.length(),r);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m;
 }
 const group=(parent,pos=[0,0,0])=>{const g=new THREE.Group();g.position.set(...pos);parent.add(g);return g};

 // ---- Body: the pelvis carries the torso (head and arms) and two legs with knees; arms have elbows. ----
 const root=group(scene);
 const pelvis=group(root,[0,12,0]);
 const torso=group(pelvis);
 oval(torso,[0,3.5,0],[7,9,5],0x186854);oval(torso,[0,16,0],[5,6,5],0xb6eb8f);
 function limb(parent,at,upper,lower,r,color){
  const top=group(parent,at);bone(top,[0,0,0],[0,-upper,0],r,color);
  const low=group(top,[0,-upper,0]);bone(low,[0,0,0],[0,-lower,0],r*.85,color);
  return {top,low};
 }
 const legs=[-1,1].map(s=>limb(pelvis,[s*3.6,0,0],6,5.6,3,0x273b41));
 const arms=[-1,1].map(s=>limb(torso,[s*7.4,9,0],5,4.6,2.6,0x36795e));

 // ---- Ludra's wings (glide) ----
 // Every feather is one shape with colours baked from the quill (near black) through slate to a cyan
 // tip; a glowing cyan rim (additive) outlines the flight feathers; a silver filigree swirl with a cyan
 // gem sits at the joints, and two ribbons of cyan light trail from each wing. Rows lie on the visible
 // (upper, rear) face: coverts on top, primaries underneath (Codex).
 const featherOutline=(()=>{const f=new THREE.Shape();f.moveTo(0,0);f.quadraticCurveTo(.55,.16,.52,.6);f.quadraticCurveTo(.4,.93,0,1);f.quadraticCurveTo(-.28,.9,-.42,.58);f.quadraticCurveTo(-.5,.2,0,0);return f})();
 function featherGeo(colors){
  const g=new THREE.ShapeGeometry(featherOutline,6),pos=g.attributes.position,col=new Float32Array(pos.count*3),c=new THREE.Color();
  const stops=colors.map(h=>new THREE.Color(h));
  for(let i=0;i<pos.count;i++){
   const v=Math.max(0,Math.min(1,pos.getY(i)))*(stops.length-1),k=Math.min(stops.length-2,Math.floor(v));
   c.copy(stops[k]).lerp(stops[k+1],v-k);col.set([c.r,c.g,c.b],i*3);
  }
  g.setAttribute("color",new THREE.BufferAttribute(col,3));return g;
 }
 const featherMat=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),rimGeo=new THREE.ShapeGeometry(featherOutline,6);
 const rows={
  covert:featherGeo([0x0d1118,0x1d2836,0x3a5872,0x7fd8ee]),
  secondary:featherGeo([0x0a0d13,0x161e2a,0x22394c,0x2fb4dd]),
  primary:featherGeo([0x080a0f,0x121821,0x1c3446,0x25c9f5])
 };
 const rimMat=new THREE.MeshBasicMaterial({color:0x35d9ff,side:THREE.DoubleSide,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2});
 function feather(parent,len,wide,geo,at,angle,lift=0,rim=true){
  const f=group(parent,at);f.rotation.z=angle;f.rotation.y=lift;
  if(rim){const r=new THREE.Mesh(rimGeo,rimMat);r.scale.set(wide*1.12,len*1.04,1);r.position.y=-len*.02;f.add(r)}
  const vane=new THREE.Mesh(geo,featherMat);vane.scale.set(wide,len,1);f.add(vane);
  return f;
 }
 const silverMat=new THREE.MeshStandardMaterial({color:0xdfe7f0,metalness:.85,roughness:.25,flatShading:true});
 function filigree(parent){
  // Two mirrored S-curls of silver wire with a cyan gem between them.
  for(const s of [-1,1]){
   const pts=[[0,0],[s*1.2,.9],[s*2.2,.4],[s*2,-.8],[s*1,-.9],[s*1.2,-.2],[s*1.9,-.1]].map(([px,py])=>new THREE.Vector3(px,py,0));
   parent.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),24,.16,4,false),silverMat));
  }
  parent.add(new THREE.Mesh(new THREE.OctahedronGeometry(.55,0),new THREE.MeshBasicMaterial({color:0x6ff0ff})));
 }
 const ribbonMat=new THREE.MeshBasicMaterial({color:0x3fdcff,transparent:true,opacity:.45,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false});
 const boneMat=new THREE.MeshStandardMaterial({color:0x1a2230,flatShading:true});
 const wingBone=(parent,len,r)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r*.7,r,len,5),boneMat);m.rotation.z=-Math.PI/2;m.position.x=len/2;parent.add(m)};
 const WING_SIZE=1.3;
 const wings=[-1,1].map(s=>{
  const mount=group(torso,[s*1.5,11,-3.5]);
  const shoulder=group(mount);wingBone(shoulder,6,.75);
  const elbow=group(shoulder,[6,0,0]);wingBone(elbow,7,.6);
  const wrist=group(elbow,[7,0,0]);wingBone(wrist,4,.45);
  for(let k=0;k<7;k++)feather(k<2?shoulder:k<5?elbow:wrist,5.5+k*.45,2.7,rows.covert,[1.4+(k<2?k:k<5?k-2:k-5)*2.2,0,-.45],-Math.PI*.9+k*.035,.1,false);
  for(let k=0;k<8;k++)feather(k<3?shoulder:elbow,10+k*1.25,3,rows.secondary,[k<3?2+k*1.4:(k-3)*1.3,0,-.2],-Math.PI*.96+k*.06);
  for(let k=0;k<7;k++)feather(wrist,15+k*2,3.1,rows.primary,[k*.7,0,0],-Math.PI*.83+k*.15,-.05);
  const fil=group(elbow,[.4,.8,-.9]);fil.scale.setScalar(1.1);filigree(fil);
  const fil2=group(shoulder,[1.2,.6,-.9]);fil2.scale.setScalar(.7);filigree(fil2);
  // Ribbons of light: thin strips that trail behind the wing and ripple.
  const ribbons=[0,1].map(k=>{const g=new THREE.PlaneGeometry(1,1,12,1);g.translate(.5,0,0);const r=new THREE.Mesh(g,ribbonMat);r.position.set(4+k*6,1.5+k,-.6);r.scale.set(26-k*6,.9,1);r.rotation.z=.35-k*.2;(k?elbow:shoulder).add(r);return r});
  return {s,mount,shoulder,elbow,wrist,ribbons};
 });
 wings.forEach(w=>{w.mount.visible=false});

 // ---- Body animation (the original one) ----
 // Gaits from the user's in-game clips, read by Codex: steps per second, forward lean, hip swing
 // forward/back, knee bend range, arm swing, elbow bend, a fixed arm raise (combat guard), bob.
 const gaits={
  jog:{steps:2.9,lean:20,hipF:35,hipB:20,kMin:20,kMax:95,sh:25,el:80,guard:0,bob:1},
  sprint:{steps:4,lean:38,hipF:58,hipB:30,kMin:20,kMax:112,sh:42,el:85,guard:0,bob:1},
  combat:{steps:3.5,lean:40,hipF:42,hipB:18,kMin:40,kMax:90,sh:14,el:85,guard:35,bob:.5}
 };
 const pose={lean:0,hip:[0,0],knee:[0,0],sh:[0,0],el:[0,0],bob:0};
 let gaitPhase=0;
 function update(s){
  root.position.set(s.x,s.lift,s.y);root.rotation.y=s.facing;
  if(s.hold)return;                                   // paused or rewinding: keep the last pose
  const calm=s.gait!=="combat",v=s.speed,dt=s.dt;
  let goal;
  // Gliding: the body leans well forward (nobody flies upright), legs trailing behind, arms back.
  if(s.air&&s.gliding)goal={lean:62,hip:[-48,-58],knee:[18,26],sh:[-28,-28],el:[12,12],bob:0};
  else if(s.air)goal={lean:10,hip:[45,15],knee:[85,55],sh:[40,40],el:[40,40],bob:0};
  else if(s.dashing)goal={lean:50,hip:[50,-30],knee:[30,10],sh:[-40,-40],el:[20,20],bob:0};
  else if(s.lunging)goal={lean:55,hip:[55,-35],knee:[40,10],sh:[-50,-50],el:[30,30],bob:0};
  else if(v>20&&v<2000){
   const g=gaits[s.gait];
   gaitPhase+=Math.PI*g.steps*dt;
   const leg=j=>{const p=gaitPhase+j*Math.PI;return [(g.hipF-g.hipB)/2+(g.hipF+g.hipB)/2*Math.sin(p),g.kMin+(g.kMax-g.kMin)*Math.max(0,Math.cos(p))]};
   const L=[leg(0),leg(1)];
   goal={lean:g.lean,hip:L.map(q=>q[0]),knee:L.map(q=>q[1]),sh:[0,1].map(j=>g.guard-g.sh*Math.sin(gaitPhase+j*Math.PI)),el:[g.el,g.el],bob:g.bob*Math.abs(Math.cos(gaitPhase))};
  }
  else goal=calm?{lean:3,hip:[2,2],knee:[5,5],sh:[4,4],el:[12,12],bob:0}:{lean:14,hip:[18,8],knee:[24,18],sh:[28,20],el:[60,60],bob:0};
  const k=1-Math.exp(-dt*14),blend=(a,b)=>a+(b-a)*k;
  pose.lean=blend(pose.lean,goal.lean);pose.bob=blend(pose.bob,goal.bob);
  for(const j of [0,1]){for(const n of ["hip","knee","sh","el"])pose[n][j]=blend(pose[n][j],goal[n][j])}
  torso.rotation.x=pose.lean*D;pelvis.position.y=12+pose.bob-.12*Math.max(0,pose.knee[0]+pose.knee[1]-40)/10;
  legs.forEach((l,j)=>{l.top.rotation.x=-pose.hip[j]*D;l.low.rotation.x=pose.knee[j]*D});
  // Arms swing against the opposite leg (arm 0 is on the same side as leg 0).
  arms.forEach((a,j)=>{a.top.rotation.x=-pose.sh[j]*D;a.low.rotation.x=-pose.el[j]*D});
  animateWings(s);
 }

 // ---- Wing animation ----
 // Deployment keys from Codex, after the user's clip 00-55-17 (the wings pop out of the back and rise,
 // then sweep down and out within about a quarter second), then slow beats (1.45 per second) with the
 // elbow and wrist following the shoulder a little later; on landing they fold back in about 0.18 s.
 const deploy=[[0,72,64,40,.28],[.065,78,42,28,.72],[.15,28,12,9,1],[.24,5,0,0,1]];
 let wingOn=false,foldAt=-9,lastWing={lift:5,ey:0,ez:0,wy:0,wz:0,size:1};
 function wingAngles(u){
  if(u>=.24){
   const beat=v=>Math.sin(2*Math.PI*1.45*(u-.24-v)),ramp=Math.min(1,(u-.24)/.08);
   return {lift:5-10*beat(0),ey:0,ez:-4*ramp*beat(.035),wy:0,wz:-4*ramp*beat(.07),size:1};
  }
  let i=0;while(u>deploy[i+1][0])i++;
  const a=deploy[i],b=deploy[i+1],f=ease((u-a[0])/(b[0]-a[0])),v=n=>a[n]+(b[n]-a[n])*f;
  return {lift:v(1),ey:v(2),ez:-v(2)*.6,wy:v(3),wz:-v(3)*.5,size:v(4)};
 }
 function animateWings(s){
  const now=performance.now()/1000;
  if(wingOn&&!s.gliding)foldAt=now;
  wingOn=s.gliding;
  const fold=now-foldAt,show=s.gliding||fold<.18;
  let w;
  if(s.gliding)w=lastWing=wingAngles(s.glideAge);
  else{const f=Math.min(1,fold/.18),end=wingAngles(0);w={};for(const n in lastWing)w[n]=lastWing[n]+(end[n]-lastWing[n])*f}
  wings.forEach(wing=>{
   wing.mount.visible=show;if(!show)return;
   const sz=w.size*WING_SIZE;
   wing.mount.scale.set(wing.s*sz,sz,sz);
   wing.shoulder.rotation.set(0,-.18,w.lift*D);
   wing.elbow.rotation.set(0,w.ey*D,w.ez*D);
   wing.wrist.rotation.set(0,w.wy*D,w.wz*D);
   wing.ribbons.forEach((r,k)=>{r.rotation.y=.25*Math.sin(now*5+k*1.7);r.material.opacity=.35+.15*Math.sin(now*7+k)});
  });
 }
 return {update,root};
}
