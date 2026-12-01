"use strict";
// ---- Zikel (fourth recording, 7.7 s long, plus the raid's "zikel groups ccw" diagram). Ludra on the edge. ----
// Measured frame by frame, T being the moment a band first shows (1.125 s for the first):
//   T        an orange band across the middle fills up, solid at T+0.5, gone at T+0.6
//   T+1.0    lightning strikes along the band and hurts whoever stands on it
//   T+1.35   the band stays lit as a walkway: the only floor that survives
//   T+2.62   the whole platform bursts; anyone off the walkway dies (a stance tanks it, user)
//   T+2.12   a row of lightning pillars rises on one edge; it starts sweeping at T+4.1 and takes
//            about 2.3 s to cross, so it passes while the next band is already filling.
// The second band shows at 5.035 s and its burst is at 7.62 s: one Zikel every 3.92 s, each turned
// 45° counter-clockwise (diagram). Pillar edges follow the diagram: north, east, west, south.
// Zikel three and four and the band width are estimates. The lightning on the band, the burst off the
// walkway and the pillars all kill; the stance (Q) or a dodge at the right moment blocks each of them (user).
const zikel={first:1.125,every:3.92,count:4,fill:.5,fade:.6,strike:1.0,walk:1.35,burst:2.62,glow:3.5,laneHalf:45,half:600};
const zikelWall={rise:2.12,start:4.1,cross:2.3,gap:110,radius:30,dirs:[{x:0,y:1},{x:-1,y:0},{x:1,y:0},{x:0,y:-1}]};
let zikelHp,zikelStep,zikelPlan;
// ---- Hard: a personal lightning circle under every player. Hard recording 14-19-22 (Templar POV),
// read frame by frame by Claude and by Codex separately (2026-12-01); the fan simulator
// angyeety.itch.io/aion2-zikel-practice has the same rhythm. Clip time = stage time - 1.795 (the first
// lightning on the band is at 0.33 s in the clip).
//   The circles run on their own clock, one every 3.75 s, while the Zikels come every 3.92 s: the bolts
//   land 1.19, 1.06, 0.87 and 0.66 s after each Zikel burst (clip 3.08, 6.82, 10.59, 14.34 s).
//   A circle shows 2.22 s before its bolt and follows its player until that Zikel's burst, then stays on
//   the floor (players walk out of it). Outer rim first; the inner ring grows from the middle (about
//   0.15 of the radius 0.1 s in, 0.6 at 1.0 s, 0.85 at 1.5 s) and reaches the rim about 0.5 s before the
//   bolt; the whole warning is gone 0.42 s before the bolt (that is when to dodge).
//   Radius about two character heights (estimate). Nobody is hit in the clip: 40% per circle, adding up
//   when circles overlap, is the user's call (2026-12-01). The stance or a dodge on the bolt blocks it
//   (user: the perfect dodge works here), so in Hard Shift is the dodge during Zikel, not the sprint.
// The first bolt is pinned to the first burst (+1.19 s), the rest follow every 3.75 s: 1.19, 1.02, 0.85
// and 0.68 s after each burst.
const zikelBolt={first:zikel.first+zikel.burst+1.19,every:3.75,show:2.22,full:.5,hide:.42,radius:68,damage:40,strikeLen:.25,pool:.6};
let zikelHard=false,zikelBoltStep=0,zikelBoltMarks=[];
function boltAt(n){return zikelBolt.first+n*zikelBolt.every}
// The circle stops following its player at that Zikel's burst (or 0.4 s before the bolt, if earlier).
function boltLock(n){return Math.min(zikelAt(n)+zikel.burst,boltAt(n)-.4)}
// Inner ring over the outer radius, 0..1.
function boltFill(n){const b=boltAt(n);return .12+.88*progress(t,b-zikelBolt.show+.1,b-zikelBolt.full)}
// Every circle of bolt n: the trainee's first, then each living ally's, where they stand (until the lock).
function boltCircles(n){
 const time=Math.min(t,boltLock(n));
 const allies=zikelPlan.allies.map((_,a)=>zikelAllyAt(a,time)).filter(p=>!p.dead);
 return [zikelBoltMarks[n]??{x,y},...allies];
}
// What to do about the circle that is up now (Hard only).
function boltNote(){
 if(!zikelHard)return "";
 for(let n=0;n<zikel.count;n++){
  const b=boltAt(n);
  if(t<b-zikelBolt.show||t>=b)continue;
  return t<boltLock(n)?" Círculo de raio em você · ele solta no estouro.":" Seu círculo ficou no chão · saia dele e dos círculos dos outros!";
 }
 return "";
}
// The circle being shown or striking now (-1 none).
function boltShown(){if(!zikelHard)return -1;for(let n=0;n<zikel.count;n++){const b=boltAt(n);if(t>=b-zikelBolt.show&&t<b+zikelBolt.pool)return n}return -1}
// ---- After the fourth Zikel (longer recording 02-11-56; stage time = clip time - 4.26 s). ----
// Ludra never leaves the edge. While the last pillar wall is still crossing, five orbs come down in
// front of him (user, with screenshots): a red one in the middle, a blue one on each side, and two
// more blue far at the back for the ranged players. Then his right paw slams and his left 0.9 s later:
// two Draupnir waves to jump back to back while the orbs are still being collected.
// The red orb must be taken while blocking or the raid wipes: the Templar's job here. Recording
// 12-00-07: nobody on foot reaches an orb before a wave has left the paw, so the orbs come within
// jumping reach about 0.75 s after the first slam and land as the second wave arrives.
// The waves move at the shared WAVE.speed (src/mechanics/waves.js), as everywhere.
const after={orbs:17.24,fall:6.2,redAlly:22.4,orbRadius:45,gather:17.6};
const zikelBoss={x:center.x,y:center.y+zikel.half+90};
// Orbs 0 and 1 are blue, either side of Ludra; orb 2 is the red one right in front of him; 3 and 4
// are the back ones. They come down about 360 from his body.
after.spots=[-330,330,0].map(dx=>({x:center.x+dx,y:center.y+zikel.half-270}));
after.spots.push(...[-330,330].map(dx=>({x:center.x+dx,y:center.y-zikel.half+170})));
const redOrb=2;
// Ludra faces north here, so his right paw is the east one.
after.paws=edgePawPair(zikelBoss,21.57);
// ---- Variant: Zikel with colours (user). The raid arrives already split, one party on the left and
// one on the right, each player with a colour; red and blue still link (src/mechanics/links.js), so the
// whole Zikel has to be done without the two colours meeting: each colour holds one end of every band.
let zikelColors=false,zikelLink={next:0};
function zikelMineBlue(){return zikelPlan.mine==="blue"}
function zikelLinks(){
 if(!zikelColors)return [];
 const all=[{p:{x,y},blue:zikelMineBlue(),me:true}];
 zikelPlan.allies.forEach((ally,a)=>{const p=zikelAllyNow(a);if(!p.dead)all.push({p,blue:ally.blue})});
 return linkPairs(all);
}
let afterBlue,afterRed;
// Allies drift towards Ludra's side of the platform once the last Zikel is done.
function zikelAllyNow(a){
 const p=zikelAllyAt(a,Math.min(t,after.gather));
 if(p.dead||t<after.gather)return p;
 // Two ranged allies walk to the back orbs (only one when the trainee is the ranged player).
 // After the last band the + end of the raid is on the west side and the - end on the east, so
 // ally 3 takes the west back orb and ally 8 the east one.
 const orb=a===3?3:a===8?4:-1,back=orb>=0&&!(zikelPlan.ranged&&orb===zikelPlan.myOrb)?after.spots[orb]:null;
 const side=a<4?1:-1,spread=zikelColors?{x:center.x-side*(110+(a%5)*65),y:center.y+zikel.half-400-(a%3)*70}:{x:center.x-360+a*90,y:center.y+zikel.half-400-(a%3)*70};
 const to=back?{x:back.x+26,y:back.y+30}:spread,f=progress(t,after.gather,after.gather+3.5);
 return {x:p.x+(to.x-p.x)*f,y:p.y+(to.y-p.y)*f};
}
function afterOrb(k){const o=after.spots[k];return {x:o.x,y:o.y,spawn:after.orbs,ground:after.orbs+after.fall,radius:after.orbRadius,red:k===redOrb}}
// The trainee owns one back orb only as the ranged player; allies collect the rest around landing.
function blueGone(k){
 if(t<after.orbs)return true;
 if(k===zikelPlan.myOrb&&zikelPlan.ranged)return afterBlue||t>=after.orbs+after.fall;
 return t>=[22.9,22.5,0,23,22.7][k];
}
function redGone(){return t<after.orbs||afterRed>0||(!zikelPlan.tank&&t>=after.redAlly)}
function stepAfter(){
 if(zikelPlan.ranged&&!afterBlue&&t>=after.orbs){
  if(t>=after.orbs+after.fall){feedback="A bola azul do fundo tocou o chão: wipe. As duas do fundo são dos ranged; pegue a sua no ar, pulando.";return}
  if(touchingOrb(afterOrb(zikelPlan.myOrb)))afterBlue=true;
 }
 if(!redGone()){
  if(touchingOrb(afterOrb(redOrb))){
   if(t>=guardUntil){feedback="Você encostou na bola vermelha sem bloquear: wipe. Só se pega com a postura ativa.";return}
   afterRed=t;
  }else if(zikelPlan.tank&&t>=after.orbs+after.fall){feedback="A bola vermelha tocou o chão: wipe. O tank precisa pegá-la no ar, bloqueando.";return}
 }
 const red=!redGone(),job=zikelPlan.tank&&red?"Tank · pegue a bola VERMELHA do meio com a postura ativa (Q)!":zikelPlan.ranged&&!afterBlue?"Ranged · pegue a bola azul do FUNDO, do seu lado!":red?"Fique longe da bola vermelha do meio.":"";
 if(t>=after.paws[0].at-.7)say(wavesDone()?"Draupnir superado.":"Draupnir · pata direita e logo a esquerda, dois pulos seguidos! "+job);
 else if(t>=after.orbs)say("Cinco bolas caindo · vermelha no meio e duas azuis na frente do Ludra, mais duas azuis lá no fundo. "+job);
 else say("Último paredão · as bolas vão cair na frente do Ludra.");
 const done=wavesDone()&&(!zikelPlan.tank||afterRed>0)&&(!zikelPlan.ranged||afterBlue);
 if(done&&t>=after.paws[1].at+.5&&height()===0)win("Zikel completo!");
}
function zikelAt(n){return zikel.first+n*zikel.every}
function laneDir(n){const a=n*Math.PI/4;return {x:Math.cos(a),y:-Math.sin(a)}}
// Signed distance across lane n and position along it.
function laneCoords(n,px,py){const d=laneDir(n),dx=px-center.x,dy=py-center.y;return {across:dy*d.x-dx*d.y,along:dx*d.x+dy*d.y}}
function lanePoint(n,along,across){const d=laneDir(n);return {x:center.x+d.x*along-d.y*across,y:center.y+d.y*along+d.x*across}}
function buildZikel(){
 // Nine allies who are not perfectly organised: uneven spacing, some clumped, and one or two who
 // step onto the walkway too late and die in a burst.
 const late=new Map();
 for(let k=0;k<1+Math.floor(Math.random()*2);k++)late.set(Math.floor(Math.random()*9),Math.floor(Math.random()*zikel.count));
 const allies=Array.from({length:9},(_,a)=>{
  const side=a<4?1:-1,from=Math.random()<.5?1:-1;
  const lanes=Array.from({length:zikel.count},()=>({along:side*(zikelColors?100+Math.random()*410:70+Math.random()*440),across:(Math.random()*2-1)*28,wait:from*(95+Math.random()*60),enter:1.15+Math.random()*1.1}));
  return {lanes,dies:late.has(a)?late.get(a):-1};
 });
 const role=$("role").value;
 // Colours: the + end of the band (allies 0-3) is one colour, the - end (allies 4-8) the other;
 // the trainee's colour is rolled, and the trainee's back orb is the one on their own side.
 // Five of each colour: the + end has four allies, so the trainee is the fifth of that colour.
 const blueSide=Math.random()<.5?1:-1,mine=blueSide>0?"blue":"red",mySide=1;
 allies.forEach((ally,a)=>{ally.blue=(a<4?1:-1)===blueSide});
 return {allies,phase:zikelWall.dirs.map(()=>Math.random()<.5?0:zikelWall.gap/2),tank:role==="Templar",ranged:isRanged(),blueSide,mine,myOrb:zikelColors?(mySide>0?3:4):3};
}
// Allies wait beside the band, step in after the lightning, then walk to the next one.
function zikelAllyAt(a,time){
 const ally=zikelPlan.allies[a];
 let p=lanePoint(0,ally.lanes[0].along,ally.lanes[0].wait);
 for(let n=0;n<zikel.count;n++){
  const T=zikelAt(n),s=ally.lanes[n],wait=lanePoint(n,s.along,s.wait),seat=lanePoint(n,s.along,s.across);
  if(n){const f=progress(time,zikelAt(n-1)+zikel.burst+.3,T+.9);p={x:p.x+(wait.x-p.x)*f,y:p.y+(wait.y-p.y)*f}}
  if(ally.dies===n)return {...p,dead:time>=T+zikel.burst};
  const g=progress(time,T+s.enter,T+s.enter+.45);p={x:p.x+(seat.x-p.x)*g,y:p.y+(seat.y-p.y)*g};
  if(time<T+zikel.burst+.3)break;
 }
 return p;
}
function scoreZikel(){return "Zikel · "+(zikelStep>>1)+" / "+zikel.count+"   ·   Vida · "+Math.max(0,Math.round(zikelHp))+"%"+(zikelColors?"   ·   Você é "+(zikelMineBlue()?"AZUL":"VERMELHO"):"")}
function onLane(n,px,py){return Math.abs(laneCoords(n,px,py).across)<=zikel.laneHalf}
// Distance travelled by wall n from its edge, or -1 while it is not on the field.
function wallTravel(n){
 const T=zikelAt(n);
 if(t<T+zikelWall.rise||t>T+zikelWall.start+zikelWall.cross)return -1;
 return (2*zikel.half+80)*progress(t,T+zikelWall.start,T+zikelWall.start+zikelWall.cross);
}
function wallPillars(n){
 const d=zikelWall.dirs[n],along=wallTravel(n)-zikel.half-20,points=[];
 for(let j=-6;j<=6;j++){
  const side=j*zikelWall.gap+zikelPlan.phase[n];
  points.push({x:center.x+d.x*along-d.y*side,y:center.y+d.y*along+d.x*side});
 }
 return points;
}
// The newest Zikel that has started (-1 none) and the latest one that has burst.
function zikelShown(){let n=-1,last=-1;for(let k=0;k<zikel.count;k++){if(t>=zikelAt(k))n=k;if(t>=zikelAt(k)+zikel.burst)last=k}return {n,last,glow:last<0?9:t-zikelAt(last)-zikel.burst}}

defineStage({
 id:"zikel",arena:"edge",half:zikel.half,
 // options: colors = the raid is split by colour and links are on.
 reset(o){zikelColors=!!o.colors;zikelHard=isHard();zikelLink={next:0};zikelHp=100;zikelStep=0;zikelBoltStep=0;zikelBoltMarks=[];zikelPlan=buildZikel();afterBlue=false;afterRed=0},
 save:()=>({zikelHp,zikelStep,afterBlue,afterRed,link:zikelLink.next,boltStep:zikelBoltStep,boltMarks:zikelBoltMarks.map(p=>p&&{...p})}),
 load(s){zikelHp=s.zikelHp;zikelStep=s.zikelStep;afterBlue=s.afterBlue;afterRed=s.afterRed;zikelLink={next:s.link};zikelBoltStep=s.boltStep;zikelBoltMarks=s.boltMarks.map(p=>p&&{...p})},
 intro:()=>(zikelHard?"Hard: a cada Zikel um círculo de raio segue você até o estouro e fica no chão; o raio cai logo depois, então saia dele e fique longe dos círculos dos outros (40% cada, somando). ":"")+(zikelColors?"Zikel com cores: o mesmo Zikel, mas azul e vermelho não podem se juntar. Cada cor fica em uma ponta da passarela.":"Zikel: fique em cima da linha quando o chão explodir"+(hasGuard()?", ou tanke o estouro com a postura (Q).":" (ranged não tem postura: esteja na passarela).")+" Gire no sentido anti-horário e passe entre os pilares de raio."),
 score:scoreZikel,
 hp:()=>Math.max(0,Math.min(100,zikelHp)),
 // The run goes on after the last Zikel: orbs and two paw waves, done half a second after the second.
 end:()=>after.paws[1].at+.5,
 spot:()=>zikelBoss,
 facing:()=>Math.PI,
 // Out of combat (Ludra cannot be hit during Zikel): Shift sprints instead of dodging.
 outOfCombat:()=>!tornadoDrillOn()&&!zikelHard&&t<after.orbs,
 slams:()=>after.paws,
 people:()=>zikelPlan.allies.map((ally,a)=>{const p=zikelAllyNow(a);return {...p,body:PERSON_TINTS[a],team:zikelColors?(ally.blue?"blue":"red"):null}}),
 orbs:()=>[0,1,2,3,4].filter(k=>k===redOrb?!redGone():!blueGone(k)).map(afterOrb),
 links:zikelLinks,
 myColor:()=>zikelColors?zikelPlan.mine:null,
 // Tornado drill: every player for themselves (user, 2026-11-30), so no pulling and no rescuers.
 tornadoHost:{solo:true,melee:[0,1,4,5,6],ally:a=>zikelAllyNow(a),life:()=>zikelHp,hurt(n){zikelHp-=n;$("score").textContent=scoreZikel()}},
 step(){
  if(feedback)return;
  const shieldUp=shielded();
  // Colour variant: the link with the other colour hurts on every tick.
  if(zikelColors)linkDamage(zikelLinks(),zikelLink,n=>{
   zikelHp-=n;$("score").textContent=scoreZikel();
   if(zikelHp<=0)feedback="O link com a cor oposta zerou sua vida. No Zikel com cores, cada cor fica em uma ponta da passarela: não se junte no meio.";
  });
  if(feedback)return;
  // Each Zikel has two hits in order: the lightning on the band, then the burst everywhere else.
  while(zikelStep<2*zikel.count){
   const n=zikelStep>>1,burst=zikelStep&1,when=zikelAt(n)+(burst?zikel.burst:zikel.strike);
   if(t<when)break;
   zikelStep++;
   if(burst){
    // The burst can be tanked with the guard (user): Q or a dodge at the right moment saves you off the walkway.
    if(!onLane(n,x,y)&&!shieldUp){feedback="A plataforma inteira estourou e você estava fora da passarela do Zikel "+(n+1)+" sem escudo. Entre na passarela"+(hasGuard()?", ou ative a postura (Q) na hora do estouro.":stage.outOfCombat()?". Ranged não tem postura e fora de combate o Shift é corrida: esteja na passarela.":", ou esquive (Shift) no instante do estouro.");return}
   }else if(onLane(n,x,y)&&!shieldUp){
    // The lightning that opens the walkway kills whoever stands on the band (user, 2026-11-30).
    zikelHp=0;feedback="O raio do Zikel caiu na faixa com você em cima e matou. Entre só depois do raio, quando virar passarela.";return
   }
   $("score").textContent=scoreZikel();
  }
  // Hard: the personal circles. Each locks where its player stands; at the bolt every circle the
  // trainee is standing in hurts (they add up), unless blocked.
  if(zikelHard)while(zikelBoltStep<zikel.count){
   const n=zikelBoltStep;
   if(!zikelBoltMarks[n]&&t>=boltLock(n))zikelBoltMarks[n]={x,y};
   if(t<boltAt(n))break;
   zikelBoltStep++;
   const hits=boltCircles(n).filter(p=>Math.hypot(x-p.x,y-p.y)<=zikelBolt.radius).length;
   if(hits&&!shieldUp){
    zikelHp-=hits*zikelBolt.damage;$("score").textContent=scoreZikel();
    if(zikelHp<=0){feedback=(hits>1?hits+" círculos de raio caíram juntos em você":"Os círculos de raio zeraram sua vida")+". Depois do estouro o seu círculo fica no chão: saia dele e não pare no círculo de ninguém, ou esquive (Shift) no instante do raio"+(hasGuard()?" ou use a postura (Q).":".");return}
   }
  }
  // The lightning pillars kill on touch (user, 2026-11-30), unless blocked.
  for(let n=0;n<zikel.count;n++){
   if(wallTravel(n)<=0||shieldUp)continue;
   if(wallPillars(n).some(p=>Math.hypot(x-p.x,y-p.y)<=zikelWall.radius)){
    zikelHp=0;$("score").textContent=scoreZikel();
    feedback="Um pilar de raio te acertou e matou. Passe pelo vão entre dois pilares"+(hasGuard()?", ou bloqueie com a postura (Q).":".");return
   }
  }
  if(t>=after.orbs-.4){stepAfter();return}
  const n=Math.min(zikelStep>>1,zikel.count-1),since=t-zikelAt(n),moving=[0,1,2,3].some(k=>wallTravel(k)>0);
  const dodge=(moving?" Desvie dos pilares!":"")+boltNote();
  if(zikelStep>=2*zikel.count)say(moving?"Último paredão de raios · fique no vão entre dois pilares.":"Zikel superado.");
  else if(since<0)say("Zikel · uma faixa vai cortar o meio da plataforma."+dodge);
  else if(since<zikel.strike)say("Faixa laranja do Zikel "+(n+1)+" · NÃO pise ainda, vem raio nela."+dodge);
  else if(since<zikel.burst)say("Passarela liberada · entre nela, a plataforma inteira vai estourar!"+dodge);
  else say("Gire para a próxima faixa."+dodge);
 },
 scene(scene){
  const group=new THREE.Group();scene.add(group);
  const side=2*zikel.half;
  // The burst lights the whole platform; the walkway is drawn on top of it and stays dark.
  const burst=floor(group,new THREE.PlaneGeometry(side,side),0xe6f4ff,.9,3);burst.position.set(center.x,1.3,center.y);
  // One lane rig: fill, two edge lines, and a lightning core. Layers stack by height.
  const lane=new THREE.Group();group.add(lane);lane.position.set(center.x,0,center.y);
  const strip=(width,color,opacity,y,order,z=0)=>{const m=floor(lane,new THREE.PlaneGeometry(1,width),color,opacity,order);m.position.set(0,y,z);return m};
  const fill=strip(2*zikel.laneHalf,0xffa94c,.5,1.6,4);
  const edges=[-1,1].map(k=>strip(6,0xffc37a,1,1.8,6,k*zikel.laneHalf));
  const core=strip(2*zikel.laneHalf,0xffffff,.9,2,5);
  const pillarShape=new THREE.CylinderGeometry(9,13,460,10),halo=new THREE.CylinderGeometry(22,26,460,12,1,true);
  const cloud=new THREE.CircleGeometry(zikelWall.radius,28),cloudEdge=new THREE.RingGeometry(zikelWall.radius-4,zikelWall.radius,28);
  const walls=zikelWall.dirs.map(()=>Array.from({length:13},()=>{
   const p=new THREE.Group();group.add(p);
   // Solid bright core, soft halo, and a ground disc the size of the hitbox.
   floor(p,cloud,0xc86bff,.85,7).position.y=1.9;floor(p,cloudEdge,0xffffff,1,8).position.y=2;
   shape(p,halo,0xc79bff,.3,20).position.y=230;
   const beam=shape(p,pillarShape,0xfbf2ff,1,21);beam.position.y=230;beam.material.transparent=false;return p;
  }));
  // Hard circles: an orange outer rim, a white inner ring that grows to it, then the bolt and a pool.
  const boltRim=new THREE.RingGeometry(zikelBolt.radius-4,zikelBolt.radius,48),boltInner=new THREE.RingGeometry(zikelBolt.radius-3,zikelBolt.radius,48);
  const boltDisc=new THREE.CircleGeometry(zikelBolt.radius,40),boltBeam=new THREE.CylinderGeometry(3,18,260,7);
  const bolts=Array.from({length:10},()=>({
   rim:floor(group,boltRim,0xffa040,.95,9),inner:floor(group,boltInner,0xffffff,.9,10),
   pool:floor(group,boltDisc,0x9a3fe0,.55,8),beam:shape(group,boltBeam,0xdb9cff,.95,22)
  }));
  return ()=>{
   const bn=boltShown(),points=bn<0?[]:boltCircles(bn),b=bn<0?0:boltAt(bn);
   bolts.forEach(({rim,inner,pool,beam},j)=>{
    const p=points[j],warn=!!p&&t<b-zikelBolt.hide,struck=!!p&&t>=b;
    rim.visible=inner.visible=warn;pool.visible=struck;beam.visible=struck&&t<b+zikelBolt.strikeLen;
    if(!p)return;
    rim.position.set(p.x,2.4,p.y);inner.position.set(p.x,2.5,p.y);pool.position.set(p.x,2.2,p.y);beam.position.set(p.x,130,p.y);
    inner.scale.setScalar(Math.max(.02,boltFill(bn)));pool.material.opacity=.55*(1-progress(t,b,b+zikelBolt.pool));
   });
   const {n,glow}=zikelShown(),since=n<0?-1:t-zikelAt(n);
   lane.visible=n>=0&&since<zikel.glow;
   if(lane.visible){
    const d=laneDir(n),length=n%2?side*Math.SQRT2-2*zikel.laneHalf:side;
    lane.rotation.y=-Math.atan2(d.y,d.x);
    for(const m of [fill,core,...edges])m.scale.x=length;
    const warning=since<zikel.fade,striking=since>=zikel.strike&&since<zikel.walk,walk=since>=zikel.walk;
    fill.visible=warning||walk;core.visible=striking;for(const e of edges)e.visible=warning||striking||walk;
    if(warning){
     // The orange fill widens from the middle until it reaches both edge lines.
     fill.material.color.set(0xffa94c);fill.material.opacity=.55;fill.scale.y=Math.max(.02,progress(since,0,zikel.fill));
     for(const e of edges)e.material.color.set(0xffc37a);
    }else if(walk){
     // Dark, steady walkway with bright edges so it reads through the burst.
     fill.material.color.set(0x1a0d45);fill.material.opacity=.96;fill.scale.y=1;
     for(const e of edges)e.material.color.set(0xd9b3ff);
    }else for(const e of edges)e.material.color.set(0xffffff);
    core.material.opacity=.95*(1-progress(since,zikel.strike,zikel.walk));
   }
   // The burst of the latest Zikel that went off: white, then fading blue.
   burst.visible=glow<.9;
   if(burst.visible){burst.material.color.set(glow<.12?0xffffff:0x6fa8ff);burst.material.opacity=glow<.12?.95:.75*(1-glow/.9)}
   walls.forEach((pillars,k)=>{
    const live=wallTravel(k)>=0,points=live?wallPillars(k):[];
    pillars.forEach((p,j)=>{p.visible=live;if(live)p.position.set(points[j].x,0,points[j].y)});
   });
  };
 },
 flat(){
  const h=zikel.half,{n,glow}=zikelShown(),since=n<0?-1:t-zikelAt(n);
  if(glow<.9)polygon([[center.x-h,sy(center.y-h)],[center.x+h,sy(center.y-h)],[center.x+h,sy(center.y+h)],[center.x-h,sy(center.y+h)]],"#9cc4ffcc","#c24dff");
  if(n>=0&&since<zikel.glow&&(since<zikel.fade||since>=zikel.strike)){
   const d=laneDir(n),reach=n%2?h*Math.SQRT2-zikel.laneHalf:h;
   const w=since<zikel.fade?zikel.laneHalf*progress(since,0,zikel.fill):zikel.laneHalf;
   strip2D(center.x,center.y,Math.atan2(d.y,d.x),reach,w,since<zikel.fade?"#f7823499":since<zikel.walk?"#ffffffee":"#1a0d45f0","#d9b3ff");
  }
  for(let k=0;k<zikel.count;k++)if(wallTravel(k)>=0)for(const p of wallPillars(k))ring2D(p.x,p.y,zikelWall.radius,"#b04cff","#b04cff88");
  const bn=boltShown();
  if(bn>=0){
   const b=boltAt(bn),r=zikelBolt.radius;
   for(const p of boltCircles(bn)){
    if(t<b-zikelBolt.hide){ring2D(p.x,p.y,r,"#ffa040");ring2D(p.x,p.y,r*boltFill(bn),"#ffffff")}
    else if(t>=b)ring2D(p.x,p.y,r,"#7a2fc0","#a64be399");
   }
  }
 }
});

// A looping top-down summary of the four Zikels for the game-over panel: where each band lies, how it
// turns counter-clockwise, and which edge each pillar wall comes from. Ludra is at the bottom. A little
// figure shows what to do: wait beside the band, step on after the lightning, stand in a gap of the wall.
// It runs far slower than the fight so each of the five moments can be read: they last 2.5 - 3.5 s.
const zikelGuide=["1º Zikel · paredão vem do lado OPOSTO ao Ludra","2º Zikel · faixa girou · paredão vem da DIREITA","3º Zikel · faixa girou · paredão vem da ESQUERDA","4º Zikel · faixa girou · paredão vem do lado do LUDRA"];
const guidePhases=[{for:3,word:"1/5  LARANJA · NÃO PISE",tone:"#ffb35c"},{for:2.5,word:"2/5  RAIO CAI NA FAIXA",tone:"#ffffff"},{for:3,word:"3/5  VIROU PASSARELA · ENTRE",tone:"#5be08a"},{for:2.5,word:"4/5  O RESTO ESTOURA",tone:"#9cc4ff"},{for:3.5,word:"5/5  PAREDÃO · FIQUE NO VÃO",tone:"#f1d6ff"}];
// The same five moments at a glance, with no words: the whole cycle of four Zikels in about ten seconds.
const guideQuick=[{for:.55},{for:.3},{for:.45},{for:.35},{for:.95}];
function drawZikelGuide(g,time,caption,fast){
 const moments=fast?guideQuick:guidePhases,guideStep=moments.reduce((sum,m)=>sum+m.for,0);
 const size=g.canvas.width,mid=size/2,half=size/2-22,n=Math.floor(time/guideStep)%zikel.count;
 // Which of the five moments is showing, and how far through it (0 - 1).
 let left=time%guideStep,p=0;while(p<moments.length-1&&left>=moments[p].for){left-=moments[p].for;p++}
 const q=left/moments[p].for,smooth=v=>ease(Math.max(0,Math.min(1,v)));
 g.clearRect(0,0,size,size);
 g.fillStyle="#141a44";g.strokeStyle="#c24dff";g.lineWidth=2;g.fillRect(mid-half,mid-half,2*half,2*half);g.strokeRect(mid-half,mid-half,2*half,2*half);
 const band=(k,fill,edge)=>{
  const d=laneDir(k),reach=k%2?half*Math.SQRT2:half,w=11;
  g.save();g.beginPath();g.rect(mid-half,mid-half,2*half,2*half);g.clip();
  g.translate(mid,mid);g.rotate(Math.atan2(d.y,d.x));g.fillStyle=fill;g.fillRect(-reach,-w,2*reach,2*w);
  if(edge){g.strokeStyle=edge;g.lineWidth=2;g.strokeRect(-reach,-w,2*reach,2*w)}
  g.restore();
 };
 // Where the figure stands on band k (`side` 0) or waits beside it (`side` 1).
 const spot=(k,side)=>{const d=laneDir(k),along=.34*half,off=side*27;return {x:mid+d.x*along-d.y*off,y:mid+d.y*along+d.x*off}};
 if(p===3){g.fillStyle="rgba(156,196,255,"+(.45+.25*Math.sin(time*9))+")";g.fillRect(mid-half,mid-half,2*half,2*half)}
 if(p===0)band(n,"#ffa94ccc","#ffc37a");
 else if(p===1)band(n,Math.sin(time*14)>0?"#ffffffee":"#e6d2ffcc","#ffffff");
 else band(n,"#1a0d45","#d9b3ff");
 // The figure: comes from the previous band, waits beside the new one, steps on once it is a walkway.
 const wait=spot(n,1),seat=spot(n,0),from=n?spot(n-1,0):wait,a=p?1:smooth(q/.6),b=p<2?0:p>2?1:smooth(q/.55);
 let me={x:from.x+(wait.x-from.x)*a,y:from.y+(wait.y-from.y)*a};me={x:me.x+(seat.x-me.x)*b,y:me.y+(seat.y-me.y)*b};
 // The pillar wall of this Zikel, crossing from its edge, with a gap exactly where the figure stands.
 if(p===4){
  const d=zikelWall.dirs[n],along=(-1+2*q)*half,across=-(seat.x-mid)*d.y+(seat.y-mid)*d.x;let gap=half/3.6;
  // With two figures, mirrored through the middle, space the pillars so both stand in a gap.
  if(zikelColors&&Math.abs(across)>4)gap=2*Math.abs(across)/Math.max(1,Math.round(2*Math.abs(across)/gap));
  g.fillStyle="#f1d6ff";
  for(let j=-8;j<8;j++){const s=across+(j+.5)*gap;if(Math.abs(s)>half)continue;g.beginPath();g.arc(mid+d.x*along-d.y*s,mid+d.y*along+d.x*s,3.4,0,7);g.fill()}
  g.strokeStyle="#f1d6ff";g.lineWidth=2;g.beginPath();
  const tip={x:mid+d.x*(along+17),y:mid+d.y*(along+17)};g.moveTo(mid+d.x*(along+5),mid+d.y*(along+5));g.lineTo(tip.x,tip.y);
  g.lineTo(tip.x-d.x*6-d.y*4,tip.y-d.y*6+d.x*4);g.moveTo(tip.x,tip.y);g.lineTo(tip.x-d.x*6+d.y*4,tip.y-d.y*6-d.x*4);g.stroke();
 }
 const figure=(at,body)=>{
  g.fillStyle=body;g.strokeStyle="#ffffff";g.lineWidth=1.5;
  g.beginPath();g.ellipse(at.x,at.y+3,5,7,0,0,7);g.fill();g.stroke();
  g.fillStyle="#f2dfc4";g.beginPath();g.arc(at.x,at.y-6,4,0,7);g.fill();g.stroke();
 };
 // With colours: you in your colour on your end of the band, the other colour mirrored on the other end.
 if(zikelColors){const blue=zikelMineBlue();figure({x:2*mid-me.x,y:2*mid-me.y},blue?"#ff2a4d":"#2f7dff");figure(me,blue?"#2f7dff":"#ff2a4d")}
 else figure(me,"#186854");
 g.fillStyle="#6a5a8e";g.beginPath();g.ellipse(mid,size-10,26,9,0,0,7);g.fill();
 g.fillStyle="#e9e8f6";g.font="bold 11px Segoe UI";g.textAlign="center";g.fillText("LUDRA",mid,size-6);
 g.font="bold 16px Segoe UI";g.fillStyle="#ffe45c";g.fillText(String(n+1),mid-half+12,mid-half+19);
 // The moment that is showing, numbered, so the order of the five is always clear.
 if(fast)return;
 g.font="bold 13px Segoe UI";g.fillStyle=guidePhases[p].tone;g.fillText(guidePhases[p].word,mid,15);
 const text=zikelGuide[n]+(zikelColors?"\nCom cores: cada cor em uma ponta da passarela, nunca juntas no meio.":"\nSempre nesta ordem: laranja → raio → passarela → estouro → paredão.");
 if(caption.textContent!==text)caption.textContent=text;
}
defineDrill({id:"zikel",card:"zikel",variant:"Normal",stage:"zikel",group:"Ludra na borda",name:"Zikel",options:{},featured:"Mais treinado",
 summary:"Faixa laranja, raio, passarela e estouro, quatro vezes girando; paredões de raio; depois cinco bolas e duas ondas.",
 hard:"um círculo de raio em cada jogador a cada Zikel: segue você até o estouro, fica no chão e o raio cai logo depois (40% por círculo, somando). Shift vira esquiva.",
 tags:["passarela","pilares","bolas","ondas"]});
defineDrill({id:"zikel2",card:"zikel",variant:"Com cores",stage:"zikel",group:"Ludra na borda",name:"Zikel com cores",options:{colors:true},
 summary:"O mesmo Zikel com a raid dividida em azul e vermelho: cada cor numa ponta da passarela, sem se encostar.",
 hard:"um círculo de raio em cada jogador a cada Zikel: segue você até o estouro, fica no chão e o raio cai logo depois (40% por círculo, somando). Shift vira esquiva.",
 tags:["cores","link"]});
defineDrill({id:"zikel2T",card:"zikel",variant:"Cores + tornados",stage:"zikel",group:"Ludra na borda",name:"Zikel com cores e tornados",options:{colors:true,tornados:true},
 summary:"Zikel com cores e um tornado atrás de cada jogador: cada um desvia do seu.",
 hard:"um círculo de raio em cada jogador a cada Zikel: segue você até o estouro, fica no chão e o raio cai logo depois (40% por círculo, somando). Shift vira esquiva.",
 tags:["cores","tornados"]});
