"use strict";
// ---- The 3D view (three.js): Ludra, the trainee, the camera, and everything every stage shares. ----
// Stage-specific meshes are built by each stage's scene() (src/stages/*.js). This file draws what all
// stages have in common from the lists they return: paw slams and waves, allies, orbs, colour links,
// the trainee's colour, the edge platform.
const arena=document.querySelector(".arena"), flat=arena.querySelector("canvas");
let yaw=Math.PI, pitch=.48, zoom=230, view3D=false, draw3D;
// Camera settings chosen by each player (the setup panel's "Câmera" box, src/ui.js), kept in the
// browser. Mice, DPI, OS acceleration and screen scaling differ a lot from player to player, and a web
// page cannot read the sensitivity they use in the game, so they set it here (user, 2026-11-30).
// follow: the camera turns by itself to stay behind the character while walking. Off by default
// (user, 2026-11-30: the usual camera, turned with the other finger, is the default; follow is optional).
// Key v2: the follow setting saved by the first version (on by default on phones) is dropped.
const camPrefsKey="ludra.camera.v2",camPrefs={sens:1,invertY:false,zoom:1,follow:false};
try{
 const old=JSON.parse(localStorage.getItem("ludra.camera")||"null");
 if(old&&!localStorage.getItem(camPrefsKey))Object.assign(camPrefs,{sens:old.sens??1,invertY:!!old.invertY,zoom:old.zoom??1});
 Object.assign(camPrefs,JSON.parse(localStorage.getItem(camPrefsKey)||"{}"));
}catch(e){}
function saveCamPrefs(){try{localStorage.setItem(camPrefsKey,JSON.stringify(camPrefs))}catch(e){}}
function orbit(dx,dy){
 yaw-=dx*.005*camPrefs.sens;
 pitch=Math.max(-1.13,Math.min(Math.PI/2-.005,pitch+dy*.006*camPrefs.sens*(camPrefs.invertY?-1:1)));
}
// On phones and tablets the full-screen game is handled by src/touch.js (landscape, joystick).
function toggleFullscreen(){
 if(touchDevice())return toggleTouchFull();
 if(document.fullscreenElement)document.exitFullscreen();else arena.requestFullscreen?.()?.catch?.(()=>{});
}
function makeScene(){
 const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(52,1000/540,1,2300);
 const renderer=new THREE.WebGLRenderer({antialias:true});
 function resize(){
  // Full screen (also the phone's own full-screen mode): fill the arena box, whose size is the window
  // size, or the window turned on its side when the game is rotated to landscape.
  const full=document.fullscreenElement===arena||arena.classList.contains("full"),w=full?arena.clientWidth||innerWidth:1000,h=full?arena.clientHeight||innerHeight:540;
  renderer.setPixelRatio(full?Math.min(devicePixelRatio,2):1);renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
 }
 resize();document.addEventListener("fullscreenchange",resize);addEventListener("resize",resize);
 scene.background=new THREE.Color(0xc8d5e0);scene.fog=new THREE.FogExp2(0xc8d5e0,.00105);
 const canvas=renderer.domElement;
 arena.append(canvas);
 // Wheel zoom. Some browsers report the wheel in lines or pages instead of pixels: convert first.
 canvas.onwheel=e=>{e.preventDefault();const px=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?innerHeight:1);zoom=Math.max(85,Math.min(510,zoom+px*.35*camPrefs.zoom))};
 let drag=null;
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};
 canvas.onpointermove=e=>{
  if(drag && document.pointerLockElement!==canvas){orbit(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]}
 };
 canvas.onlostpointercapture=()=>{drag=null};
 canvas.onclick=e=>{if(e.pointerType!=="touch" && !document.pointerLockElement){canvas.requestPointerLock?.()?.catch?.(()=>{})}};
 document.addEventListener("mousemove",e=>{if(document.pointerLockElement===canvas)orbit(e.movementX,e.movementY)});

 const light=new THREE.DirectionalLight(0xfff1dc,2.4);light.position.set(-300,500,250);
 scene.add(light,new THREE.HemisphereLight(0xf0f5ff,0x8b7e9b,2));
 const ball=new THREE.SphereGeometry(1,8,6), cone=new THREE.ConeGeometry(1,1,6),tube=new THREE.CylinderGeometry(.75,1,1,7);
 const materials=new Map();
 function mesh(parent,geometry,color){
  if(!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,flatShading:true,side:THREE.DoubleSide}));
  const m=new THREE.Mesh(geometry,materials.get(color));parent.add(m);return m;
 }
 function oval(parent,pos,size,color){const m=mesh(parent,ball,color);m.position.set(...pos);m.scale.set(...size);return m}
 function bone(parent,a,b,r,color,point=false){
  const m=mesh(parent,point?cone:tube,color),v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  m.position.set(...a).addScaledVector(v,.5);m.scale.set(r,v.length(),r);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());return m
 }
 const ground=mesh(scene,new THREE.PlaneGeometry(2000,1600),0xdbe0e3);ground.rotation.x=-Math.PI/2;ground.position.set(500,-1,240);
 const grid=new THREE.GridHelper(1650,33,0x9eacb7,0xb2bfca);grid.position.set(500,-.6,240);scene.add(grid);

 // ---- Ludra ----
 const dragon=new THREE.Group();scene.add(dragon);dragon.position.set(500,0,180);
 const hide=0x493c5c,scale=0x665778,ivory=0xdfcfaa;
 oval(dragon,[0,58,-15],[42,39,70],hide);oval(dragon,[0,81,30],[27,29,32],scale);
 // The head hangs on a neck pivot so it can be lowered (the horn strike).
 const neck=new THREE.Group();neck.position.set(0,85,35);dragon.add(neck);
 const H=(a,b,c)=>[a,b-85,c-35];
 oval(neck,H(0,97,57),[23,18,29],hide);oval(neck,H(0,91,78),[18,12,19],scale);
 bone(dragon,[0,48,-63],[12,29,-133],18,hide);bone(dragon,[12,29,-133],[49,12,-195],11,scale,true);
 for(let i=0;i<5;i++)bone(dragon,[0,87-i*5,4-i*14],[0,105-i*5,-7-i*14],8,scale,true);
 const forelegs=[],wings=[];
 for(const side of [-1,1]){
  const P=(a,b,c)=>[a*side,b,c];
  oval(neck,H(...P(17,100,72)),[5,3,6],0xf69dff);
  bone(neck,H(...P(15,106,50)),H(...P(32,137,27)),6,ivory,true);
  bone(dragon,P(25,50,-48),P(43,8,-65),13,hide);oval(dragon,P(44,6,-62),[14,7,16],hide);
  const wingRoot=P(26,77,-13),joint=P(97,126,-38),tip=P(175,143,-90);
  const wing=new THREE.Group(),membrane=new THREE.Group();dragon.add(wing);wing.add(membrane);
  wing.position.set(...wingRoot);membrane.position.copy(wing.position).multiplyScalar(-1);wings.push(wing);
  const edge=[tip,P(145,81,-91),P(113,86,-76),P(89,62,-77),P(62,70,-53),wingRoot];
  for(let i=0;i<edge.length-1;i++){
   const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute([...joint,...edge[i],...edge[i+1]],3));g.computeVertexNormals();mesh(membrane,g,i%2?0x6c5184:0x806092);
  }
  bone(membrane,wingRoot,joint,5,hide);bone(membrane,joint,tip,4,scale,true);
  const leg=new THREE.Group();leg.position.set(...P(29,55,13));dragon.add(leg);forelegs.push(leg);
  bone(leg,[0,0,0],P(29,-25,15),12,hide);bone(leg,P(29,-25,15),P(47,-50,40),9,scale);
  oval(leg,P(47,-50,40),[12,6,11],hide);
  for(let j=-1;j<2;j++)bone(leg,P(47+j*6,-51,45),P(47+j*8,-54,59),3,ivory,true);
 }
 // Glow on the right claw (quick lightning tell) and the bolt it brings down.
 const clawPaw=new THREE.Group();clawPaw.position.set(-47,-50,40);forelegs[0].add(clawPaw);
 const clawGlow=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),glowMaterial(0x9b30ff,.8));clawPaw.add(clawGlow);
 const clawSpark=new THREE.Mesh(new THREE.IcosahedronGeometry(1.25,0),glowMaterial(0xf3e2ff,.9));clawSpark.material.wireframe=true;clawGlow.add(clawSpark);
 const clawBolt=new THREE.Mesh(new THREE.CylinderGeometry(4,22,260,8,1,true),glowMaterial(0xe9d4ff,1));
 clawBolt.position.set(-76,130,53);dragon.add(clawBolt);
 // Horn glow (Draupnir strike): a glowing sheath along each horn and a spark at its tip, not the snout.
 const hornGlowMat=glowMaterial(0xd8a8ff,.7);hornGlowMat.side=THREE.FrontSide;
 const hornGlow=new THREE.Group();neck.add(hornGlow);hornGlow.position.set(0,-85,-35);
 for(const side of [-1,1]){
  const a=new THREE.Vector3(15*side,106,50),b=new THREE.Vector3(32*side,137,27),v=b.clone().sub(a);
  const sheath=new THREE.Mesh(new THREE.ConeGeometry(8,1,10,1,true),hornGlowMat);
  sheath.position.copy(a).addScaledVector(v,.5);sheath.scale.set(1,v.length()*1.15,1);sheath.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().normalize());hornGlow.add(sheath);
  const tip=new THREE.Mesh(new THREE.SphereGeometry(7,12,10),hornGlowMat);tip.position.copy(b);hornGlow.add(tip);
 }
 function shadow(parent,r){const m=new THREE.Mesh(new THREE.CircleGeometry(r,36),new THREE.MeshBasicMaterial({color:0x302737,transparent:true,opacity:.17,depthWrite:false}));m.rotation.x=-Math.PI/2;parent.add(m);return m}
 // Front/back ring and shadow under Ludra (placed and turned every frame, see below).
 const underBoss=[shadow(scene,58)];underBoss[0].position.set(500,.1,180);
 for(const [start,color] of [[0,0xffcb44],[Math.PI,0xc9efff]]){
  const arc=new THREE.Mesh(new THREE.RingGeometry(104,109,80,1,start+.035,Math.PI-.07),new THREE.MeshBasicMaterial({color}));
  arc.position.set(500,2.5,180);arc.rotation.x=-Math.PI/2;scene.add(arc);underBoss.push(arc);
 }

 // ---- The trainee ----
 // Model, glide wings and animation live in src/render/hero.js; this only feeds it the trainee's state.
 const marker=shadow(scene,9),heroModel=makeHero(scene),hero=heroModel.root;
 let lastX=null,lastY=null,lastNow=null,wasAir=false,landedAt=-9;
 function animateHero(){
  const now=performance.now()/1000,dt=lastNow==null?0:Math.min(.1,now-lastNow);lastNow=now;
  const moved=lastX==null?0:Math.hypot(x-lastX,y-lastY);lastX=x;lastY=y;
  const v=dt>0?moved/dt:0,calm=outOfCombat(),air=height()>0;
  if(wasAir&&!air)landedAt=now;wasAir=air;
  // Paused or rewinding: the pose holds (a rewind must not play the stride backwards as a run).
  const hold=paused||keys.has("KeyR")&&timeline.length>0;
  heroModel.update({x,y,lift:height()*49,facing,dt,speed:v,hold,sprintAge:t-sprintAt,gait:calm?(sprint?"sprint":"jog"):"combat",air,airAge:t-jumpAt,
   gliding:gliding(),glideAge:gliding()?t-glideAt:0,dashing:t<dashUntil,lunging:calm&&sprint&&t-sprintAt<pace.lunge&&v>20,landedAgo:now-landedAt});
 }
 const aura=oval(hero,[0,16,0],[12,21,12],0x77d7fb);
 aura.material.transparent=true;aura.material.opacity=.37;aura.material.depthWrite=false;
 // Life bar over the trainee, as in the game: always faces the camera, drains from the right.
 const hpBar=[0x1b1f2a,0x3fd26b].map((color,k)=>{
  const s=new THREE.Sprite(new THREE.SpriteMaterial({color,depthTest:false,fog:false}));s.center.set(0,.5);s.renderOrder=40+k;scene.add(s);return s;
 });
 // The trainee's role, written over the head (as the board numbers are), so it is always clear who you are.
 const roleTag=new THREE.Sprite(new THREE.SpriteMaterial({map:textTexture("RANGED",160,40,"bold 24px Segoe UI"),depthTest:false,fog:false,color:0xbff59a}));
 roleTag.scale.set(44,11,1);roleTag.renderOrder=46;scene.add(roleTag);
 // The trainee's colour (colour stages): a ring on the floor and a small orb above the head.
 const myRing=floor(scene,new THREE.RingGeometry(20,29,40),TEAM.blue,1,15),myOrb=shape(scene,new THREE.SphereGeometry(7,12,10),TEAM.blue,.95,26);

 // ---- Shared by every stage ----
 // Edge platform: dark square floor with a violet rim.
 const platform=new THREE.Group();scene.add(platform);
 const platformFloor=floor(platform,new THREE.PlaneGeometry(1,1),0x0b1030,.92,1);platformFloor.position.y=.9;
 const platformRim=floor(platform,new THREE.RingGeometry(Math.SQRT2,Math.SQRT2*(1+10/600),4,1),0xc24dff,.95,2);platformRim.rotation.z=Math.PI/4;platformRim.position.y=1.1;
 // Draupnir waves: a violet band of fixed width with a bright rim, empty inside (user: a filled disc
 // looks like damage). The band geometry is rebuilt from the radius every frame.
 const wavePool=meshPool(()=>{
  const group=new THREE.Group();scene.add(group);
  const band=shape(group,bandGeometry(),0x7a30dc,.55,13),rim=shape(group,bandGeometry(),0xf0dcff,.95,14);rim.position.y=.3;
  return {group,band,rim};
 });
 // Orange half disc in front of each edge slam, filled like the breath cone as it charges.
 const warnArc=new THREE.RingGeometry(SLAM_WARN.radius-4,SLAM_WARN.radius,64,1,0,Math.PI);
 const warnArea=new THREE.CircleGeometry(SLAM_WARN.radius,64,0,Math.PI);
 const warnPool=meshPool(()=>{
  const group=new THREE.Group();scene.add(group);
  const [arc,area,fill]=[[warnArc,.95,30],[warnArea,.18,29],[warnArea,.42,28]].map(([g,o,order])=>floor(group,g,0xff8a1e,o,order));
  return {group,arc,area,fill};
 });
 const peoplePool=meshPool(()=>makePerson(scene));
 const orbPool=meshPool(()=>makeOrb(scene),(o,on)=>{o.group.visible=on;o.landing.visible=on});
 const beamPool=meshPool(()=>shape(scene,new THREE.BoxGeometry(1,5,5),0xf3d9ff,.95,27));

 const stageScenes=new Map();
 const renderTornadoDrill=makeTornadoDrillScene(scene);
 function renderStage(){
  // Each stage builds its meshes the first time it is played; only the active stage's group shows.
  if(!stageScenes.has(stage.id)){
   const group=new THREE.Group();scene.add(group);
   stageScenes.set(stage.id,{group,render:stage.scene(group)});
  }
  for(const [id,s] of stageScenes)s.group.visible=id===stage.id;
  stageScenes.get(stage.id).render();
 }
 function renderShared(){
  platform.visible=stage.arena==="edge";
  if(platform.visible){platform.position.set(center.x,0,center.y);platformFloor.scale.set(2*stage.half,2*stage.half,1);platformRim.scale.setScalar(stage.half)}
  const slams=slamsNow();
  wavePool(slams.length).forEach((w,i)=>{
   const s=slams[i],r=waveRadius(s);w.group.visible=s.wave&&r>0&&r<WAVE.maxRadius;if(!w.group.visible)return;
   w.group.position.set(s.x,1.6+i*.1,s.y);setBand(w.band.geometry,Math.max(0,r-WAVE.thick),r-3);setBand(w.rim.geometry,Math.max(0,r-3),r);
  });
  warnPool(slams.length).forEach((m,i)=>{
   const s=slams[i],u=slamWarning(s);m.group.visible=u>=0;if(u<0)return;
   m.group.position.set(s.warnX??s.x,2.6,s.warnY??s.y);const f=.05+.95*u;m.fill.scale.set(f,f,1);m.area.position.y=-.2;m.fill.position.y=-.4;
  });
  const people=[...stage.people(),...tornadoPeople()];
  peoplePool(people.length).forEach((m,k)=>{
   const p=people[k];m.group.position.set(p.x,p.dead?4:0,p.y);m.group.rotation.x=p.dead?Math.PI/2:0;
   m.body.material.color.set(p.dead?0x555a66:p.team?TEAM[p.team]:p.body??0x8a8fa0);
   m.mark.visible=!!p.team&&!p.dead;if(p.team)m.mark.material.color.set(TEAM[p.team]);
   m.shell.visible=!!p.shell;
  });
  const orbs=stage.orbs();
  orbPool(orbs.length).forEach((m,k)=>{
   const o=orbs[k],spin=o.red?-2.2:1.7;
   m.group.position.set(o.x,o.radius*.85+orbAltitude(o),o.y);m.group.scale.setScalar(o.radius);m.group.rotation.y=t*spin;m.net.rotation.x=t*1.1;
   m.body.material.color.set(o.red?0xff2a6d:TEAM.blue);m.net.material.color.set(o.red?0xffc2d6:0xbff3ff);
   m.landing.position.set(o.x,2.3,o.y);m.landing.scale.setScalar(o.radius);m.landing.material.color.set(o.red?0xff6a9a:0x7fd4ff);
  });
  const links=stage.links(),lift=49*height();
  beamPool(links.length).forEach((beam,k)=>{
   const [p,q,own]=links[k],dx=q.x-p.x,dz=q.y-p.y;
   beam.position.set(p.x+dx/2,24+(own?lift/2:0),p.y+dz/2);beam.scale.set(Math.hypot(dx,dz),own?1.6:1,own?1.6:1);beam.rotation.y=-Math.atan2(dz,dx);
   beam.material.color.set(own?0xffffff:0xd9a8ff);beam.material.opacity=.6+.35*Math.sin(t*40);
  });
  const mine=stage.myColor();
  myRing.visible=myOrb.visible=!!mine;
  if(mine){myRing.material.color.set(TEAM[mine]);myOrb.material.color.set(TEAM[mine]);myRing.position.set(x,2.4,y);myOrb.position.set(x,62+lift,y)}
 }
 return ()=>{
  renderShared();renderStage();renderTornadoDrill();
  // Ludra's body: where he is, his flight, the tells of the stage (horn strike, claw) and the paw lift
  // before every slam.
  const tell=stage.pose(),lift=tell.paws||pawLift();
  forelegs.forEach((leg,k)=>{leg.rotation.x=Math.min(-.85*lift[k],k===0?-1.75*(tell.claw||0):0)});
  clawGlow.visible=!!tell.clawGlow;
  if(clawGlow.visible){clawGlow.material.opacity=.7+.25*Math.sin(t*38)*Math.sin(t*23);clawGlow.scale.setScalar(16+6*Math.sin(t*31));clawSpark.rotation.y=t*17;clawSpark.rotation.x=t*9}
  clawBolt.visible=!!tell.clawFlash;
  if(clawBolt.visible)clawBolt.material.opacity=1-tell.clawFlashAge/.18;
  hornGlow.visible=!!tell.hornGlow;
  if(hornGlow.visible)hornGlowMat.opacity=.55+.3*Math.sin(t*29);
  const spot=stage.spot(),rear=tell.rear||0;dragon.position.x=spot.x;dragon.position.z=spot.y;
  dragon.position.y=stage.flight()+28*rear;dragon.rotation.y=stage.facing();
  dragon.rotation.x=-.75*rear+(tell.nod||0);dragon.rotation.z=tell.roll||0;neck.rotation.x=tell.head||0;
  // The front/back half rings sit under Ludra and turn with him. They only show while he stands on
  // the floor in the middle of the arena: not while he flies, and not when he is out on the edge.
  const offFloor=stage.arena==="edge"||Math.hypot(spot.x-center.x,spot.y-center.y)>5;
  const grounded=!offFloor&&stage.flight()<1;
  underBoss.forEach((m,k)=>{
   m.visible=k?grounded:!offFloor;m.position.x=spot.x;m.position.z=spot.y;
   if(k)m.rotation.z=stage.facing();
  });
  wings.forEach((wing,i)=>{wing.rotation.z=(i?1:-1)*Math.sin(t*8)*.45*Math.min(1,dragon.position.y/50)});
  marker.position.set(x,.2,y);
  {const map=textTexture(roleInfo().tag,160,40,"bold 24px Segoe UI");if(roleTag.material.map!==map){roleTag.material.map=map;roleTag.material.needsUpdate=true}roleTag.position.set(x,height()*49+57,y)}
  aura.visible=shielded();
  animateHero();
  aura.material.color.set(t<dodgeUntil?0xf4bf65:0x77d7fb);
  const horizontal=zoom*Math.cos(pitch);
  const vertical=zoom*Math.sin(pitch),eye=26+Math.max(0,vertical);
  camera.position.set(x+horizontal*Math.sin(yaw),eye,y+horizontal*Math.cos(yaw));
  camera.lookAt(x,eye-vertical,y);camera.updateMatrixWorld();
  {
   // Life bar: starts half a bar to the camera's left of the character (placed after the camera moved).
   const life=trainHp(),wide=34,cam=camera.matrixWorld.elements,rx=cam[0],rz=cam[2],top=height()*49+47;
   hpBar.forEach((s,k)=>{s.position.set(x-rx*wide/2,top,y-rz*wide/2);s.scale.set(k?Math.max(.01,wide*life/100):wide,k?3.2:4.6,1)});
   hpBar[1].material.color.set(life>50?0x3fd26b:life>25?0xf0b429:0xe5484d);
  }
  renderer.render(scene,camera)
 };
}
