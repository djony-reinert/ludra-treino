"use strict";
// ---- Side laser and scythe cuts (recording 16-03-00, a Cleric's view; stage time = clip time - 10 s).
// Ludra on the edge. ----
// Frames read twice (Claude and Codex):
//   10.3 s   his wings dip and spread and he lifts a little on the edge (up by 11.4 s), turning to a side
//   12.9 s   his head and wings glow blue-white
//   13.0 s   a blue-white laser fires and holds until 16.7 s; the floor it has passed stays lit blue.
//   20.24 s  first cuts: long, square-ended orange strips flash on the floor for about 0.45 s and
//            lightning lands along them at 21.08 s, leaving violet strips; more sets follow quickly.
// From the user: the laser starts at the far tip of one side, along the edge, and eats the map towards
// the middle until it is four or five steps past it; it cannot be blocked and kills outright. The
// scythe cuts load very fast, right after Ludra shakes his head, and one hit kills; blocking works on
// them and ranged players should keep moving. A second recording of only the cuts (16-32-22): finite
// strips one to two character heights wide and 11 - 18 long, two or three per set; one often lands
// right beside another. Estimates: where the laser stops, and the exact strip sizes.
const cuts={half:600,lift:.3,glow:1.4,breath:2.99,breathEnd:6.7,sweep:98,
 sets:[10.24,11.4,11.95,13.08],flash:.42,hit:.78,shake:.5,halfWidth:32,flankHalf:48,length:[330,660],end:15.1};
const cutBoss={x:center.x,y:center.y+cuts.half+90};
// The laser turns about Ludra's head, just inside the edge.
const cutApex={x:cutBoss.x,y:cutBoss.y-53};
let cutStep,cutLive,cutPlan,cutHp;
function buildCuts(){
 // The laser takes Ludra's right (east, +1) or left (west, -1) side.
 const side=Math.random()<.5?1:-1;
 // Counted on the second recording, frame by frame, by Claude and by Codex: the first set is two wide
 // strips that leave the edge six to eight heights to either side of Ludra and run straight out; the
 // others are three strips about two heights wide: two meet at a point or cross each other (on or right
 // beside where the trainee stands when the set shows: `near`), the third lies apart. A strip is centred
 // on `at`, runs along angle `a` for `len` and is `half` wide each side.
 const long=()=>cuts.length[0]+Math.random()*(cuts.length[1]-cuts.length[0]);
 const sets=cuts.sets.map((_,k)=>{
  if(k===0||(k===2&&Math.random()<.5)){
   return [1,-1].map(s=>{
    const a=-Math.PI/2+s*(Math.random()*2-1)*.12,len=370+Math.random()*90,from={x:cutBoss.x+s*(200+Math.random()*65),y:center.y+cuts.half};
    return {a,len,half:cuts.flankHalf,fill:"length",near:false,at:{x:from.x+Math.cos(a)*len/2,y:from.y+Math.sin(a)*len/2}};
   });
  }
  // Where the pair meets, measured from the trainee: on the spot or up to two strip widths away.
  const d=Math.random()*cuts.halfWidth*4,w=Math.random()*2*Math.PI,knot={x:Math.cos(w)*d,y:Math.sin(w)*d};
  const a=Math.random()*2*Math.PI,b=a+(Math.random()<.5?1:-1)*(.7+Math.random()*1.5),crossing=Math.random()<.5;
  const pair=[a,b].map(angle=>{
   // Crossing strips pass through the knot somewhere along their length; meeting strips end there.
   const len=long(),slip=crossing?(Math.random()*2-1)*.3*len:len/2;
   return {a:angle,len,half:cuts.halfWidth,near:true,at:{x:knot.x+Math.cos(angle)*slip,y:knot.y+Math.sin(angle)*slip}};
  });
  const lone={a:Math.random()*Math.PI,len:long(),half:cuts.halfWidth,near:false,at:{x:center.x+(Math.random()*2-1)*420,y:center.y+(Math.random()*2-1)*420}};
  return [...pair,lone];
 });
 return {side,sets};
}
// The strips of set k where they actually lie, fixed at the moment the set shows.
function liveCuts(k){
 if(!cutLive[k]&&t>=cuts.sets[k])cutLive[k]=cutPlan.sets[k].map(r=>({...r,at:r.near?{x:x+r.at.x,y:y+r.at.y}:{...r.at}}));
 return cutLive[k]||[];
}
function scoreCuts(){return "Cortes · "+cutStep+" / "+cuts.sets.length+(tornadoDrillOn()?"   ·   Vida · "+Math.max(0,Math.round(cutHp))+"%":"")}
// How far the laser has turned, in degrees from the edge on its side (0) towards and past straight ahead (90).
function sweepAngle(){return cuts.sweep*progress(t,cuts.breath,cuts.breathEnd)}
// Angle of a point as the laser sees it: 0 along the edge on the laser's side, 90 straight ahead.
function sweepOf(px,py){return Math.atan2(cutApex.y-py,(px-cutApex.x)*cutPlan.side)*180/Math.PI}
// Everything the laser has already passed stays deadly until it stops.
function inBreath(px,py){
 if(t<cuts.breath||t>=cuts.breathEnd||py>cutApex.y)return false;
 return sweepOf(px,py)<=sweepAngle();
}
// Where the ray at `deg` leaves the platform.
function sweepReach(deg){
 const a=deg*Math.PI/180,dx=cutPlan.side*Math.cos(a),dy=-Math.sin(a),h=cuts.half;let far=1e9;
 if(Math.abs(dx)>1e-6)far=Math.min(far,(center.x+Math.sign(dx)*h-cutApex.x)/dx);
 if(dy<-1e-6)far=Math.min(far,(center.y-h-cutApex.y)/dy);
 return {x:cutApex.x+dx*far,y:cutApex.y+dy*far};
}
// The part of a cut that lies on the platform: its middle point and its length.
function cutSpan(r){
 const u={x:Math.cos(r.a),y:Math.sin(r.a)},h=cuts.half;let lo=-r.len/2,hi=r.len/2;
 for(const [p,d,c] of [[r.at.x,u.x,center.x],[r.at.y,u.y,center.y]]){
  if(Math.abs(d)<1e-6)continue;
  const a=(c-h-p)/d,b=(c+h-p)/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
 }
 return {x:r.at.x+u.x*(lo+hi)/2,y:r.at.y+u.y*(lo+hi)/2,len:Math.max(0,hi-lo)};
}
function inCut(set,px,py){
 return liveCuts(set).some(r=>{
  const dx=px-r.at.x,dy=py-r.at.y;
  return Math.abs(dx*Math.sin(r.a)-dy*Math.cos(r.a))<=r.half&&Math.abs(dx*Math.cos(r.a)+dy*Math.sin(r.a))<=r.len/2;
 });
}
// Each set runs on its own clock: drawn from the orange warning until 1.4 s after the hit.
function cutSetShown(k){const since=t-cuts.sets[k];return since>=0&&since<cuts.hit+1.4&&(since<cuts.flash||since>=cuts.hit)}

defineStage({
 id:"cuts",arena:"edge",half:cuts.half,
 reset(){cutStep=0;cutHp=100;cutLive=cuts.sets.map(()=>null);cutPlan=buildCuts()},
 save:()=>({cutStep,cutHp,cutLive:cutLive.map(set=>set&&set.map(r=>({...r,at:{...r.at}})))}),
 load(s){cutStep=s.cutStep;cutHp=s.cutHp;cutLive=s.cutLive.map(set=>set&&set.map(r=>({...r,at:{...r.at}})))},
 start:()=>({x:center.x+40,y:center.y+cuts.half-200,facing:0}),
 intro:()=>"Rajada lateral e cortes: o Ludra sobe, vira a cabeça e varre aquele lado. Depois balança a cabeça e solta cortes rápidos em faixas laranja.",
 score:scoreCuts,
 hp:()=>tornadoDrillOn()?Math.max(0,cutHp):100,
 end:()=>cuts.end,
 spot:()=>cutBoss,
 // He lifts for the laser; before each set of cuts he shakes his head.
 flight(){const up=progress(t,cuts.lift,cuts.glow),down=progress(t,cuts.breathEnd,cuts.breathEnd+.7);return 90*up*up*(3-2*up)*(1-down)},
 // He turns to the tip of the side, follows the laser round, then faces the platform again.
 facing(){
  const aim=deg=>{const a=deg*Math.PI/180;return Math.atan2(cutPlan.side*Math.cos(a),-Math.sin(a))};
  let shake=0;
  for(const s of cuts.sets)if(t>=s-cuts.shake&&t<s)shake=.3*Math.sin((t-s+cuts.shake)*Math.PI*2/(cuts.shake/2));
  const turn=progress(t,cuts.lift,cuts.glow),back=progress(t,cuts.breathEnd,cuts.breathEnd+.7);
  const deg=t<cuts.breath?90-90*turn:t<cuts.breathEnd?sweepAngle():cuts.sweep+(90-cuts.sweep)*back;
  return aim(deg)+shake;
 },
 // Tornado drill: there are no allies here, so the tornado drill walks four melee players itself.
 tornadoHost:{walkers:4,life:()=>cutHp,hurt(n){cutHp-=n;$("score").textContent=scoreCuts()}},
 step(){
  if(feedback)return;
  const name=cutPlan.side>0?"direito":"esquerdo";
  cuts.sets.forEach((_,k)=>liveCuts(k));
  if(inBreath(x,y)){feedback="O laser do Ludra pegou você: ele começa na ponta do lado "+name+", vai consumindo o mapa e passa um pouco do meio. Mata na hora e não bloqueia.";return}
  while(cutStep<cuts.sets.length&&t>=cuts.sets[cutStep]+cuts.hit){
   if(!shielded()&&inCut(cutStep,x,y)){feedback="A foice do Ludra acertou você: uma lapada só e morre. As faixas laranja piscam rápido logo depois de ele balançar a cabeça.";return}
   cutStep++;
  }
  $("score").textContent=scoreCuts();
  const next=cuts.sets[cutStep];
  if(t>=cuts.end){if(height()===0)win("Laser e foices superados!")}
  else if(next!=null&&t>=next)say("Foice · saia das faixas laranja, uma lapada mata!");
  else if(next!=null&&t>=next-cuts.shake)say("Ludra balançou a cabeça · vem a foice!");
  else if(t>=cuts.breathEnd)say(cutStep?"Mais foices a caminho · olhe a cabeça do Ludra.":"Laser superado. Agora olhe a cabeça do Ludra: quando ele balançar, vem a foice.");
  else if(t>=cuts.breath)say("Laser varrendo a partir da ponta do lado "+name+" · fique do outro lado, bem longe do meio!");
  else if(t>=cuts.lift)say("Ludra subiu e virou para uma ponta · o laser vai varrer daquele lado até passar do meio!");
  else say("Ludra na borda · observe para que lado ele vira.");
 },
 scene(scene){
  const group=new THREE.Group();scene.add(group);
  // The floor the laser has passed: a fan from Ludra's head to the platform edge, rebuilt every frame
  // in world coordinates so it never spills over the edge.
  const steps=64,fan=new THREE.BufferGeometry(),spots=new Float32Array((steps+2)*3),index=[];
  for(let k=1;k<=steps;k++)index.push(0,k,k+1);
  fan.setAttribute("position",new THREE.BufferAttribute(spots,3));fan.setIndex(index);
  const wash=shape(group,fan,0x9fd8ff,.6,3);wash.frustumCulled=false;
  const beam=shape(group,new THREE.CylinderGeometry(34,34,1,16,1,true),0xf2fbff,.85,20);
  const front=shape(group,new THREE.BoxGeometry(1,6,26),0xffffff,.95,21);
  const glow=shape(group,new THREE.SphereGeometry(1,20,14),0xbfe6ff,.8,21);
  // Cuts: two meshes per strip (outline and fill), up to three strips per set.
  const strips=Array.from({length:6*cuts.sets.length},()=>floor(group,new THREE.PlaneGeometry(1,1),0xffa94c,.6,4));
  const up=new THREE.Vector3(0,1,0);
  return ()=>{
   const firing=t>=cuts.breath&&t<cuts.breathEnd,charge=progress(t,cuts.glow,cuts.breath),now=sweepAngle();
   wash.visible=beam.visible=front.visible=firing;
   if(firing){
    spots[0]=cutApex.x;spots[1]=1.3;spots[2]=cutApex.y;
    for(let k=0;k<=steps;k++){const p=sweepReach(now*k/steps);spots[3*k+3]=p.x;spots[3*k+4]=1.3;spots[3*k+5]=p.y}
    fan.attributes.position.needsUpdate=true;wash.material.opacity=.42+.12*Math.sin(t*30);
    // The laser itself, along the leading edge of the lit floor.
    const to=sweepReach(now),dx=to.x-cutApex.x,dz=to.y-cutApex.y,len=Math.hypot(dx,dz);
    beam.position.set(cutApex.x+dx/2,60,cutApex.y+dz/2);beam.scale.y=len;
    beam.quaternion.setFromUnitVectors(up,new THREE.Vector3(dx/len,0,dz/len));
    front.position.set(cutApex.x+dx/2,2.2,cutApex.y+dz/2);front.scale.x=len;front.rotation.y=-Math.atan2(dz,dx);
   }
   glow.visible=t>=cuts.glow&&t<cuts.breathEnd;glow.position.set(cutApex.x,70+stage.flight()*.6,cutApex.y);glow.scale.setScalar(firing?44:14+30*charge);
   let used=0;
   cuts.sets.forEach((start,k)=>{
    if(!cutSetShown(k))return;
    const since=t-start,struck=since>=cuts.hit;
    // The warning is drawn the way the game does it, like a quick little Zikel: a faint orange outline
    // of the strip that fills up, and only then the hit. The flank strips fill along their length,
    // away from the edge; the scythes fill across. The hit itself is violet, never a white flash.
    const f=progress(since,0,cuts.flash*.85);
    for(const r of liveCuts(k)){
     const base=strips[used++],fill=strips[used++],span=cutSpan(r),len=Math.max(1,span.len),u={x:Math.cos(r.a),y:Math.sin(r.a)};
     base.visible=true;base.position.set(span.x,1.5,span.y);base.rotation.z=-r.a;base.scale.set(len,2*r.half,1);
     base.material.color.set(struck?0x8a3ff0:0xffa94c);
     base.material.opacity=struck?.8*(1-progress(since,cuts.hit+.25,cuts.hit+1.4)):.22;
     fill.visible=!struck;if(struck)continue;
     fill.rotation.z=-r.a;fill.material.color.set(0xffa94c);fill.material.opacity=.6;
     if(r.fill==="length"){fill.position.set(span.x-u.x*len*(1-f)/2,1.56,span.y-u.y*len*(1-f)/2);fill.scale.set(Math.max(1,len*f),2*r.half,1)}
     else{fill.position.set(span.x,1.56,span.y);fill.scale.set(len,Math.max(1,2*r.half*f),1)}
    }
   });
   for(let k=used;k<strips.length;k++)strips[k].visible=false;
  };
 },
 flat(){
  if(t>=cuts.breath&&t<cuts.breathEnd){
   const now=sweepAngle(),pts=[[cutApex.x,sy(cutApex.y)]];
   for(let k=0;k<=48;k++){const p=sweepReach(now*k/48);pts.push([p.x,sy(p.y)])}
   polygon(pts,"#9fd8ffaa","#ffffff");
  }
  cuts.sets.forEach((start,k)=>{
   if(!cutSetShown(k))return;
   const since=t-start,struck=since>=cuts.hit,f=progress(since,0,cuts.flash*.85);
   for(const r of liveCuts(k)){
    const span=cutSpan(r),L=span.len/2,w=r.half;
    if(struck)strip2D(span.x,span.y,r.a,L,w,"#8a3ff099");
    else{
     strip2D(span.x,span.y,r.a,L,w,"#f7823433","#ffc37a");
     if(r.fill==="length"){const u={x:Math.cos(r.a),y:Math.sin(r.a)},d=-L+L*f;strip2D(span.x+u.x*d,span.y+u.y*d,r.a,L*f,w,"#f7823499")}
     else strip2D(span.x,span.y,r.a,L,w*f,"#f7823499");
    }
   }
  });
 }
});
defineDrill({id:"cuts",card:"cuts",variant:"Normal",stage:"cuts",group:"Pouca vida",name:"Rajada lateral e cortes",options:{},
 summary:"Laser que varre um lado do mapa até passar do meio, depois foices rápidas em faixas laranja.",
 tags:["laser","foice"]});
defineDrill({id:"cutsT",card:"cuts",variant:"Com tornados",stage:"cuts",group:"Pouca vida",name:"Rajada lateral, cortes e tornados",options:{tornados:true},
 summary:"Laser e foices com tornados: ranged puxam os tornados dos melees, melees desviam até um ranged buscar.",
 tags:["laser","foice","tornados"]});
