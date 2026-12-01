"use strict";
// ---- Urugugu: hurricanes, orbs, breath, quick lightning and the push-out blast (Ludra in the middle). ----
// The whole Urugugu part as one sequence (user): Urugugu, breath, quick lightning, Urugugu, breath,
// and the push-out blast. Stage time 0 is the first moving frame of recording 00-47-05: the violet rim
// is already closed and Ludra stands in the middle; he lifts off about 1.2 s later straight into the
// first Urugugu (no idle flight first). Orb landing times are estimates (only catches are visible).
const boundary=440;
// Urugugu warning: 12 lanes from the centre. Each lane is already wide at the centre and keeps
// widening, so neighbours cross near Ludra (no safe floor there) and leave about 40% safe at the rim.
const windCount=12, windSpacing=2*Math.PI/windCount, laneStart=20, laneGrow=.111;
function laneHalf(along){return laneStart+along*laneGrow}
// Angle where a lane edge meets the arena rim.
const laneEnd=(()=>{let f=.15;for(let n=0;n<8;n++)f=Math.asin((laneStart+laneGrow*440*Math.cos(f))/440);return f})();
// Hurricanes sweep the orange wedges outwards. Tank recording 00-24-32 read frame by frame
// (2026-11-30): the orange warning shows for 0.28 s and vanishes 0.32 s before the impact (ours:
// 0.33 s, gone 0.33 s before); the hurricanes rise at the middle 0.15 s after the impact, reach the
// rim about 0.6 s later and are gone about 0.85 s after the impact.
const windRadius=33, windLead=.15, windTravel=.6, windGone=.85, windTrail=150, windRows=3, windGap=110;
// Five orbs fall: one red and four blue (user, with a screenshot). The red one is straight in front of
// Ludra at the blue orbs' distance (user, 2026-11-30); a melee with a block (the Gladiador) must take
// it while blocking or the raid wipes. The Templar and the melee DPS fetch nothing here. The four blue
// ones are for the ranged players; with only three ranged in this raid, one melee takes the fourth.
// Orb 0 is the red one. They show at `orb` and land at `drop` (see src/mechanics/orbs.js).
// Hard (fan simulator angyeety.itch.io/aion2-zikel-practice, whose author cleared Hard, and the user,
// 2026-12-01): six orbs, 60° apart on the same ring, red over Ludra's head and over his tail with two
// blue ones between them on each side (never two reds side by side). The front red one is still the
// Gladiador's; the back one is the Melee DPS's (user). Same fall times as Normal (user: keep ours).
const orbRing=360, orbRadius=55, allySpeed=190;
const orbSets={normal:{count:5,reds:[0]},hard:{count:6,reds:[0,3]}};
// Breath: Ludra aims at whoever carries the eye. The cone is about 120° wide.
// Tank recordings 00-44-03 and 00-47-05 (read by Claude and Codex): the orange cone shows at `breath`
// with only a little fill near Ludra; the fill runs outwards and reaches the cone's outer edge (about
// 1.4 arena radii, past the rim) at 1.83 s, when the warning goes out; a quarter of a second later he
// breathes for about 2 s. Here the whole breath (`exhale` to `end`) hurts inside the cone.
const coneHalf=Math.PI/3, eyeDelay=1.3, coneCharge=1.83, coneReach=1.4;
const rounds=[
 {orb:1.63,warning:2.63,fade:2.92,impact:3.29,drop:6.39,breath:6.58,exhale:8.71,end:10.71},
 {orb:16.50,warning:17.50,fade:17.79,impact:18.08,drop:21.26,breath:21.46,exhale:23.54,end:25.58}
];
// Quick lightning: one circle under every player; the marks vanish at `lock`, the bolts land at
// `impact`. Tank recording 00-28-35 (Claude and Codex agree within two frames): the inner disc fills
// in about 0.70 s, the marks vanish 0.04 s later, the bolts erupt 1.25 s after the circles appeared.
const quickBolt={start:12.75,full:13.45,lock:13.53,impact:14.0,end:15.3,radius:88};
// Quick lightning tell (user, and recording 00-28-35): Ludra's right claw glows (only from halfway up)
// and he raises it high, the circles appear, and it comes down with a burst about 0.6 s later.
const clawTell={up:quickBolt.start-.85,top:quickBolt.start-.15,down:quickBolt.start+.45,hit:quickBolt.start+.6,flash:.18};
function clawRaise(){
 if(t<clawTell.up||t>=clawTell.hit)return 0;
 const up=progress(t,clawTell.up,clawTell.top),down=progress(t,clawTell.down,clawTell.hit);
 return up*up*(3-2*up)*(1-down*down);
}
// Push-out (00-47-05): a red disc grows inside the rim from 28.42 to 30.17; the rim opens at 29.5;
// the explosion goes off at 30.58.
const rimOpen=29.5, blast={show:28.42,from:28.42,full:30.17,hide:30.17,impact:30.58}, urugEnd=33;
// Ascents and landings follow visible departures and returns in the recording.
const flights=[[1.17,2.5,4.25,5.0],[15.33,17.0,19.13,19.75],[27.67,28.42,31.2,32.2]];

let took,mark,lightningDone,blastDone,aim,plan;
function buildPlan(){
 const hard=isHard(),{count,reds}=orbSets[hard?"hard":"normal"],front=Math.PI/2,kind=roleKind();
 const blues=Array.from({length:count},(_,k)=>k).filter(k=>!reds.includes(k));
 // The red orb the trainee takes, or -1: the Gladiador the front one, in Hard the Melee DPS the back one.
 const myRed=kind==="glad"?0:hard&&kind==="melee"?3:-1,tank=myRed>=0;
 // One ally per orb the trainee does not take. Each red orb the trainee leaves gets an ally who
 // stands near it (in front of Ludra, or behind him), and that ally takes it.
 const allyReds=reds.filter(k=>k!==myRed);
 const homes=Array.from({length:count-1},()=>point(Math.random()*2*Math.PI,110+Math.random()*150));
 allyReds.forEach((k,a)=>{homes[a]=point(front+(k?Math.PI:0)+(Math.random()-.5)*.3,115)});
 const paths=homes.map(()=>[]);
 const perRound=rounds.map(q=>{
  // Every orb lands on a hurricane lane (user, 2026-11-30: in game they line up with hurricanes).
  // Normal: blue orbs sit near the other four points of a star whose fifth point is the red one, each
  // nudged a little and then moved onto the nearest lane; the red one takes the lane nearest straight
  // ahead. Hard: six orbs exactly 60° apart (every second lane), starting from that same lane.
  const angle=Math.random()*windSpacing,onLane=a=>angle+Math.round((a-angle)/windSpacing)*windSpacing;
  const orbs=hard?Array.from({length:count},(_,k)=>point(onLane(front)+k*Math.PI/3,orbRing))
   :Array.from({length:count},(_,k)=>k?point(onLane(front+k*2*Math.PI/count+(Math.random()*2-1)*.2),orbRing):point(onLane(front),orbRing));
  // The trainee's orb: their red one, else a blue one (a spare an ally takes when blue is not their job).
  const free=tank?myRed:blues[Math.floor(Math.random()*blues.length)], arrive=Array(count).fill(Infinity);
  const open=blues.filter(k=>k!==free);
  homes.forEach((h,a)=>{
   const far=k=>Math.hypot(orbs[k].x-h.x,orbs[k].y-h.y);
   open.sort((m,n)=>far(m)-far(n));
   const k=a<allyReds.length?allyReds[a]:open.shift(),o=orbs[k],d=far(k)-orbRadius,f=d/far(k);
   const stop={x:h.x+(o.x-h.x)*f,y:h.y+(o.y-h.y)*f};
   // Allies catch their orb around the moment it lands.
   const reach=q.drop-.95+Math.random()*.6,leave=reach-d/allySpeed;
   arrive[k]=reach;paths[a].push([leave,reach,h,stop],[reach+.3,reach+.3+d/allySpeed,stop,h]);
  });
  // The trainee carries the eye half of the time; otherwise one of the allies does.
  return {angle,orbs,reds,free,arrive,marked:Math.random()<.5?0:1+Math.floor(Math.random()*homes.length)};
 });
 return {homes,paths,rounds:perRound,tank,myRed,hard,must:tank||isRanged()};
}
// Where the trainee's red orb falls, for the messages.
function redWhere(){return plan.myRed===3?"atrás do Ludra (na cauda)":"na frente do Ludra"}
function redJob(){return roleKind()==="glad"?"Gladiador":"Melee DPS"}
function allyAt(a,time){return walkPath(plan.homes[a],plan.paths[a],time)}
function scoreOrbs(){return plan.must?(plan.tank?"Bola vermelha"+(plan.hard?(plan.myRed?" de trás":" da frente"):"")+" · ":"Bolas azuis · ")+took.filter(Boolean).length+" / 2":"Bolas · não são do seu papel"}
function orbGone(i,k){
 const R=plan.rounds[i],mine=took[i],q=rounds[i];
 if(mine&&mine.k===k)return true;
 if(t>=R.arrive[k])return true;
 // When the trainee takes an ally's orb, that ally ends up with the spare one. When the trainee has no
 // orb job, an ally takes the spare in the air too.
 if(k===R.free&&!plan.must&&t>=q.drop-.35)return true;
 return k===R.free&&!!mine&&t>=Math.min(mine.at+1.5,q.drop-.05);
}
function roundOrb(i,k){const q=rounds[i],R=plan.rounds[i],o=R.orbs[k];return {x:o.x,y:o.y,spawn:q.orb,ground:q.drop,radius:orbRadius,red:R.reds.includes(k)}}
function lanesVisible(q){return t>=q.warning && t<q.fade}
function windFront(q){return boundary*(t-q.impact-windLead)/windTravel}
function windLive(q){return windFront(q)>=0 && t<q.impact+windGone}
function inLane(i,r,angle){
 const base=plan.rounds[i].angle;
 const delta=angleDiff(angle,base+Math.round((angle-base)/windSpacing)*windSpacing);
 return Math.abs(r*Math.sin(delta))<=laneHalf(r*Math.cos(delta));
}
function windContact(i,q,r,angle){
 if(!windLive(q)||r>boundary)return false;
 const front=windFront(q);
 return r<=front && r>=front-windTrail && inLane(i,r,angle);
}
function eyeTarget(i,time){const m=plan.rounds[i].marked;return m?allyAt(m-1,time):{x,y}}
function alliesInCone(i,q){return plan.homes.filter((_,a)=>Math.abs(angleDiff(angleTo(allyAt(a,q.breath)),aim[i]))<coneHalf).length}
function boltPoints(){
 const time=Math.min(t,quickBolt.lock);
 return [mark??{x,y},...plan.homes.map((_,a)=>allyAt(a,time))];
}
function currentRound(){return t>=rounds[1].orb?1:0}

defineStage({
 id:"urugugu",
 reset(){took=[null,null];mark=null;lightningDone=blastDone=false;aim=[null,null];plan=buildPlan()},
 save:()=>({took:took.map(v=>v&&{...v}),mark:mark&&{...mark},lightningDone,blastDone,aim:[...aim]}),
 load(s){took=s.took.map(v=>v&&{...v});mark=s.mark&&{...s.mark};lightningDone=s.lightningDone;blastDone=s.blastDone;aim=[...s.aim]},
 intro:()=>(plan.hard?"Hard: seis bolas, duas vermelhas (frente e cauda) e quatro azuis. ":"")+(plan.tank?"Entre na arena. Como "+redJob()+", pegue a bola vermelha "+redWhere()+" bloqueando e fuja dos setores laranja.":plan.must?"Entre na arena. Encoste em uma bola azul livre (a vermelha é de quem bloqueia) e fuja dos setores laranja.":"Entre na arena. No seu papel você não precisa pegar bola: fique no Ludra e fuja dos setores laranja."),
 score:scoreOrbs,
 end:()=>urugEnd,
 // Ludra turns towards the eye carrier, then keeps the locked aim.
 facing(){
  for(const [i,q] of rounds.entries())if(t>=q.impact+eyeDelay&&t<=q.end)return Math.PI/2-(aim[i]??angleTo(eyeTarget(i,t)));
  return 0;
 },
 flight(){
  const lift=Math.max(...flights.map(([up,high,down,land])=>Math.min(progress(t,up,high),1-progress(t,down,land))));
  return 345*lift*lift*(3-2*lift);
 },
 pose:()=>({claw:clawRaise(),clawGlow:t<clawTell.hit&&(t>=clawTell.top||clawRaise()>=.5),clawFlash:t>=clawTell.hit&&t<clawTell.hit+clawTell.flash,clawFlashAge:t-clawTell.hit}),
 people:()=>plan.homes.map((_,a)=>({...allyAt(a,t),body:PERSON_TINTS[a]})),
 orbs(){
  const i=currentRound(),q=rounds[i];
  if(t<q.orb||t>=q.drop)return [];
  return plan.rounds[i].orbs.map((_,k)=>k).filter(k=>!orbGone(i,k)).map(k=>roundOrb(i,k));
 },
 step(){
  if(feedback)return;
  const {r,angle}=polar(),safe=shielded();
  if(t<rounds[0].orb)say(t<1.17?"Arena fechada · o Ludra vai subir e começa o Urugugu.":plan.tank?redJob()+" · a bola vermelha vai cair "+redWhere()+". Pegue com a postura ativa (Q).":plan.must?"Prepare sua posição: quatro bolas azuis ao redor, "+(plan.hard?"as duas vermelhas são":"a vermelha é")+" só de quem bloqueia.":"Seu papel não pega bola aqui · fique no Ludra e nunca encoste "+(plan.hard?"nas vermelhas.":"na vermelha."));
  if(t<rimOpen && r>boundary){feedback="Você entrou na borda violeta antes de ela abrir.";return}
  for(const [i,q] of rounds.entries()){
   if(t<q.orb)continue;
   if(t>q.end){
    if(t<q.end+.1)say("Baforada superada.");
    continue;
   }
   const R=plan.rounds[i];
   if(!took[i] && t<q.drop){
    const k=R.orbs.findIndex((_,k)=>!orbGone(i,k)&&touchingOrb(roundOrb(i,k))),red=R.reds.includes(k);
    if(red&&t>=guardUntil){feedback="Você encostou na bola vermelha sem bloquear: wipe. Só quem bloqueia pega, com a postura ativa.";return}
    // Whoever has a red orb leaves the blue ones to the others.
    if(red||(k>=0&&!plan.tank)){took[i]={k,at:t};$("score").textContent=scoreOrbs()}
   }
   if(plan.must && t>=q.drop && !took[i]){feedback=plan.tank?"A bola vermelha tocou o chão: wipe. Ela cai "+redWhere()+" e o "+redJob()+" a pega no ar, bloqueando.":"A sua bola azul tocou o chão: wipe. Pegue uma esfera azul livre no ar, pulando quando ela estiver baixa.";return}
   if(windContact(i,q,r,angle) && !safe){
    feedback="Um furacão alcançou você. Perto do Ludra as faixas se cruzam; afaste-se e pare entre duas delas.";return
   }
   if(aim[i]==null && t>=q.breath){
    aim[i]=angleTo(eyeTarget(i,q.breath));
    if(R.marked===0){
     const n=alliesInCone(i,q);
     if(n>=2){feedback="Você virou a baforada para "+n+" aliados. Com o olhinho, aponte o Ludra para o lado mais vazio.";return}
    }
   }
   if(t>=q.exhale && r<=boundary*coneReach && Math.abs(angleDiff(angle,aim[i]))<coneHalf){
    feedback=R.marked===0?"A baforada pegou você. Depois que o Ludra trava a mira, saia para o lado.":"A baforada mirada no aliado atingiu você dentro do cone.";return
   }
   const me=R.marked===0;
   if(t>=q.exhale)say(me?"Baforada! Fique fora do cone até ela acabar.":"Baforada no aliado · fique fora do cone até ela acabar.");
   else if(t>=q.breath)say(me?"Mira travada em VOCÊ · o cone está carregando, saia para o lado!":"Cone da baforada carregando na direção do aliado · saia dele antes de encher.");
   else if(t>=q.impact+eyeDelay)say(me?"Olhinho em VOCÊ · vire o Ludra para onde há menos aliados.":"Olhinho em um aliado · saia da linha entre ele e o Ludra.");
   else if(t>=q.impact)say("Furacões nos setores laranja!");
   else say(took[i]?"Bola recolhida. Pare em um setor sem laranja.":plan.tank?"Urugugu · a bola VERMELHA está caindo "+redWhere()+": pegue com a postura ativa (Q). Memorize os setores laranja.":plan.must?"Urugugu · as bolas estão caindo: pegue uma AZUL livre quando ela chegar (nunca "+(plan.hard?"as vermelhas":"a vermelha")+"). Memorize os setores laranja.":"Urugugu · as bolas não são do seu papel. Memorize os setores laranja e não encoste "+(plan.hard?"nas vermelhas.":"na vermelha."));
  }
  if(t>=clawTell.up&&t<quickBolt.start)say("A garra do Ludra brilhou e subiu · vem o raio rápido, um círculo em cada jogador!");
  if(t>=quickBolt.start && t<quickBolt.impact){
   say(t<quickBolt.lock?"Raio rápido · um círculo em cada jogador. Afaste-se dos aliados.":"Marcas sumiram · postura ou esquiva no impacto!");
   if(t<quickBolt.lock)mark={x,y};
  }
  if(t>=quickBolt.impact&&!lightningDone){
   lightningDone=true;
   const hitsMe=boltPoints().findIndex(p=>Math.hypot(x-p.x,y-p.y)<=quickBolt.radius);
   if(hitsMe>=0 && !safe){feedback=hitsMe?"O raio de um aliado atingiu você. Não fique dentro do círculo dos outros.":"O raio rápido atingiu a marca aos seus pés.";return}
   say("Raio superado. Prepare-se para a segunda rodada.");
  }
  if(t>=blast.show&&t<rimOpen)say("Explosão central · aproxime-se da borda por dentro e espere a abertura.");
  if(t>=rimOpen&&t<blast.impact)say("Borda aberta · saia do círculo ou segure a explosão com "+defWord()+"!");
  // The blast is a single hit, so a stance or dodge timed on it also works.
  if(t>=blast.impact&&!blastDone){
   blastDone=true;
   if(r<boundary&&!safe){feedback="A explosão final alcançou você no centro. Saia do círculo ou use "+defWord()+" no impacto.";return}
   say(r<boundary?"Explosão bloqueada!":"Explosão evitada.");
  }
  if(t>=urugEnd && height()===0)win("Sequência concluída!");
 },
 scene(scene){
  const group=new THREE.Group();scene.add(group);
  const disc=(radius,color,opacity)=>floor(group,new THREE.CircleGeometry(radius,96),color,opacity);
  const rim=floor(group,new THREE.RingGeometry(boundary,610,128),0xa12ddf,.55);
  const blastDisc=disc(boundary,0xff5348,.38);
  const blastEdge=floor(group,new THREE.RingGeometry(boundary-3,boundary,128),0xff5745,.9);
  for(const m of [rim,blastDisc,blastEdge])m.position.set(center.x,1,center.y);
  const wedges=[],winds=[];
  for(let i=0;i<windCount;i++){
   const outline=new THREE.Shape();outline.moveTo(0,-laneStart);
   outline.lineTo(boundary*Math.cos(laneEnd),-boundary*Math.sin(laneEnd));outline.absarc(0,0,boundary,-laneEnd,laneEnd,false);outline.lineTo(0,laneStart);
   const wedge=floor(group,new THREE.ShapeGeometry(outline,10),0xff941d,.45);
   wedge.position.set(center.x,2,center.y);wedges.push(wedge);
   winds.push(Array.from({length:windRows},()=>makeVortex(group)));
  }
  const coneGeo=new THREE.CircleGeometry(1,55,-coneHalf,2*coneHalf);
  const cone=floor(group,coneGeo,0xffa94c,.22),coneFill=floor(group,coneGeo,0xff9a2e,.5),breathWash=floor(group,coneGeo,0x5a1fb0,.6);
  for(const m of [cone,coneFill,breathWash])m.position.set(center.x,1.5,center.y);
  breathWash.position.y=1.7;
  // The plume: a bright tapered column from his mouth down onto the floor ahead of him.
  const plume=shape(group,new THREE.CylinderGeometry(26,6,1,12,1,true),0xf1e4ff,.85);
  const plumeCore=shape(group,new THREE.CylinderGeometry(10,3,1,8,1,true),0xffffff,.95);
  // One circle per player: the trainee and up to five allies (Hard has one ally per orb).
  const lightning=Array.from({length:orbSets.hard.count},()=>({
   edge:floor(group,new THREE.RingGeometry(quickBolt.radius-2,quickBolt.radius,64),0xffbf38,.9),
   fill:disc(quickBolt.radius,0xff9a24,.4),bolt:shape(group,new THREE.CylinderGeometry(2,16,125,7),0xdb9cff,.95),
   pool:disc(quickBolt.radius,0x9a3fe0,.55)
  }));
  const eye=new THREE.Group();group.add(eye);
  const white=shape(eye,unitBall,0xfff6d8);white.scale.set(9,5.5,3);
  const pupil=shape(eye,unitBall,0xc0202a);pupil.scale.set(3.2,3.2,3.6);
  return ()=>{
   rim.visible=t<rimOpen;
   const struck=t>=blast.impact;
   blastDisc.visible=blastEdge.visible=(t>=blast.show&&t<blast.hide)||(struck&&t<urugEnd);
   blastDisc.scale.setScalar(struck?1:Math.max(.001,progress(t,blast.from,blast.full)));
   blastDisc.material.color.set(struck?0xbd52ff:0xff6352);
   const i=currentRound(),q=rounds[i],R=plan.rounds[i];
   const front=windFront(q),live=windLive(q);
   for(let j=0;j<windCount;j++){
    const a=R.angle+j*windSpacing,dx=Math.cos(a),dy=Math.sin(a);
    wedges[j].visible=lanesVisible(q);wedges[j].rotation.z=-a;
    winds[j].forEach((w,n)=>{
     const rad=front-n*windGap;
     w.visible=live&&rad>40&&rad<boundary+20;
     w.position.set(center.x+dx*rad,1,center.y+dy*rad);
     w.scale.setScalar(laneHalf(rad)/windRadius);
     w.children[1].rotation.y=t*11+n;
    });
   }
   const exhaling=t>=q.exhale&&t<=q.end,charging=aim[i]!=null&&t>=q.breath&&t<q.breath+coneCharge,reach=boundary*coneReach;
   cone.visible=coneFill.visible=charging;breathWash.visible=plume.visible=plumeCore.visible=aim[i]!=null&&exhaling;
   for(const m of [cone,coneFill,breathWash])m.rotation.z=-(aim[i]??0);
   cone.scale.setScalar(reach);coneFill.scale.setScalar(Math.max(.02,reach*progress(t,q.breath,q.breath+coneCharge)));
   if(breathWash.visible){
    const f=progress(t,q.exhale,q.exhale+.35);breathWash.scale.setScalar(Math.max(.02,reach*f));breathWash.material.opacity=.45+.15*Math.sin(t*23);
    // From the mouth (raised, a little ahead of him) to a spot on the floor along the aim.
    const a=aim[i],from=new THREE.Vector3(center.x+Math.cos(a)*70,95+stage.flight(),center.y+Math.sin(a)*70),to=new THREE.Vector3(center.x+Math.cos(a)*(200+60*Math.sin(t*3)),2,center.y+Math.sin(a)*(200+60*Math.sin(t*3)));
    const dir=to.clone().sub(from),len=dir.length(),mid=from.clone().add(to).multiplyScalar(.5),q4=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,-1,0),dir.normalize());
    for(const m of [plume,plumeCore]){m.position.copy(mid);m.quaternion.copy(q4);m.scale.set(1+.15*Math.sin(t*31),len,1+.15*Math.sin(t*31))}
    plume.material.opacity=.6+.25*Math.sin(t*41);
   }
   eye.visible=t>=q.impact+eyeDelay&&t<=q.end;
   if(eye.visible){
    const p=eyeTarget(i,t),lift=R.marked===0?height()*49:0;
    eye.position.set(p.x,50+lift+Math.sin(t*5)*2,p.y);eye.rotation.y=yaw;pupil.position.z=2.2;
   }
   const targets=boltPoints();
   lightning.forEach(({edge,fill,bolt,pool},j)=>{
    if(!targets[j]){edge.visible=fill.visible=pool.visible=bolt.visible=false;return}
    const {x:px,y:py}=targets[j];
    edge.visible=fill.visible=t>=quickBolt.start&&t<quickBolt.lock;
    pool.visible=t>=quickBolt.impact&&t<quickBolt.end;bolt.visible=t>=quickBolt.impact&&t<quickBolt.impact+.15;
    edge.position.set(px,2,py);fill.position.set(px,1.5,py);pool.position.set(px,1.5,py);
    fill.scale.setScalar(Math.max(.001,progress(t,quickBolt.start,quickBolt.full)));bolt.position.set(px,62,py);
   });
  };
 },
 flat(){
  const sector=(a,half,r,color)=>{
   ctx.beginPath();ctx.moveTo(center.x,sy(center.y));ctx.ellipse(center.x,sy(center.y),r,r*.7,0,a-half,a+half);ctx.closePath();ctx.fillStyle=color;ctx.fill()
  };
  if(t<rimOpen)ring2D(center.x,center.y,boundary,"#9328b8");
  const struck=t>=blast.impact;
  if((t>=blast.show&&t<blast.hide)||(struck&&t<urugEnd)){
   const r=boundary*(struck?1:progress(t,blast.from,blast.full));
   ring2D(center.x,center.y,boundary,"#ef564c");
   ellipse(center.x,sy(center.y),r,r*.7,struck?"#aa44ef77":"#ef564c66");
  }
  const i=currentRound(),q=rounds[i],R=plan.rounds[i];
  for(let j=0;j<windCount;j++){
   const a=R.angle+j*windSpacing;
   if(lanesVisible(q)){
    const at=(along,side)=>[center.x+along*Math.cos(a)-side*Math.sin(a),sy(center.y+along*Math.sin(a)+side*Math.cos(a))];
    const far=boundary*Math.cos(laneEnd),wide=boundary*Math.sin(laneEnd);
    polygon([at(0,-laneStart),at(far,-wide),at(boundary,0),at(far,wide),at(0,laneStart)],"#ca792766");
   }
   if(windLive(q))for(let n=0;n<windRows;n++){
    const rad=windFront(q)-n*windGap;
    if(rad>40&&rad<boundary+20)ring2D(center.x+rad*Math.cos(a),center.y+rad*Math.sin(a),laneHalf(rad),"#79259e","#79259e55");
   }
  }
  const exhaling=t>=q.exhale&&t<=q.end;
  if(aim[i]!=null&&t>=q.breath&&t<q.breath+coneCharge){sector(aim[i],coneHalf,boundary*coneReach,"#f7823430");sector(aim[i],coneHalf,boundary*coneReach*progress(t,q.breath,q.breath+coneCharge),"#f7823477")}
  if(aim[i]!=null&&exhaling)sector(aim[i],coneHalf,boundary*coneReach,"#6a2bbf99");
  if(t>=q.impact+eyeDelay&&t<=q.end){const p=eyeTarget(i,t);ring2D(p.x,p.y-34,7,"#8a1c22","#fff6d8")}
  if(t>=quickBolt.start&&t<quickBolt.end){
   const fill=quickBolt.radius*progress(t,quickBolt.start,quickBolt.full);
   for(const p of boltPoints()){
    if(t<quickBolt.lock){ring2D(p.x,p.y,quickBolt.radius,"#e38700");ellipse(p.x,sy(p.y),fill,fill*.70,"#ff9a2477")}
    else if(t>=quickBolt.impact)ring2D(p.x,p.y,quickBolt.radius,"#7a2fc0","#a64be399");
   }
  }
 }
});
defineDrill({id:"combo",stage:"urugugu",group:"Ludra no meio",name:"Urugugu, bolas e raio",
 summary:"Furacões em setores, bolas caindo, baforada com olhinho, raio rápido e explosão final.",
 hard:"seis bolas, duas vermelhas (a da frente é do Gladiador, a da cauda do Melee DPS) e quatro azuis.",
 tags:["bolas","baforada","raio"]});
