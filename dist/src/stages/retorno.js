"use strict";
// ---- Retorno: Ludra returns to the middle after the push-out; tornadoes and the cross. ----
// Stage time 0 is 5.0 s into the second recording. Tornadoes rise at 9.41 s and never leave. One to
// three start on the trainee, the rest on allies (see src/mechanics/tornados.js for how they chase).
// The recording shows one single arm and then a cross (flash 15.9 s, hit 16.7 s). By request every
// strike here is a full cross at a fresh angle, so this part is a drill rather than a copy.
// Arms follow Ludra's front, back and sides; the diagonals are safe.
const returnTornado={spawn:4.4};
const crossHalf=55, crossTimes=[10.8,14.3,17.8,21.3,24.8,28.3,31.8,35.3], returnEnd=36.5;
const strikes=crossTimes.map((at,n)=>({n,from:at-.95,to:at-.35,at}));
// Ranged job with the tornadoes: get at least `need` of them following you by `by` (walk through one
// that is chasing a melee, blocking or dodging the tick) and keep yours off the melee players: `allow`
// seconds in total of a tornado of yours on top of one of them is a failure.
const kite={need:2,by:12,touch:60,allow:1.5};
let torn,tornT,tornNear,returnHp,strikeDone,plan2;
function scoreReturn(){return "Cruzes evitadas · "+strikeDone+" / "+strikes.length+"   ·   Vida · "+Math.max(0,Math.round(returnHp))+"%"}
function buildReturn(){
 const walks=Array.from({length:4},()=>{
  let a=Math.random()*2*Math.PI;
  return Array.from({length:20},()=>{a+=(Math.random()-.5)*1.2;return point(a,130+Math.random()*110)});
 });
 return {walks,spawn:Array.from({length:5},()=>Math.random()*2*Math.PI),mine:isRanged()?1:1+Math.floor(Math.random()*3),cross:crossTimes.map(()=>Math.random()*Math.PI/2)};
}
// Walkers drift between points of their walk, one leg every 2.5 s.
function walkLoop(w,time){
 const u=Math.max(0,time)/2.5,k=Math.min(w.length-2,Math.floor(u)),f=Math.min(1,u-k),s=f*f*(3-2*f);
 return {x:w[k].x+(w[k+1].x-w[k].x)*s,y:w[k].y+(w[k+1].y-w[k].y)*s};
}
function walkerAt(a,time){return walkLoop(plan2.walks[a],time)}
function chased(k){return k<0?{x,y}:walkerAt(k,t)}
// Per arm: 0 hidden, 1 warning, 2 striking.
function armStates(){
 for(const k of strikes){
  const level=t>=k.at&&t<k.at+.35?2:t>=k.from&&t<k.to?1:0;
  if(level)return {n:k.n,states:[level,level,level,level]};
 }
 return null;
}
function inArms(n,arms){
 const dx=x-center.x,dy=y-center.y;
 return arms.some(j=>{const a=plan2.cross[n]+j*Math.PI/2,along=dx*Math.cos(a)+dy*Math.sin(a);return along>=0&&Math.abs(dy*Math.cos(a)-dx*Math.sin(a))<=crossHalf});
}

defineStage({
 id:"retorno",
 reset(){torn=null;tornT=0;tornNear=0;returnHp=100;strikeDone=0;plan2=buildReturn()},
 save:()=>({torn:torn&&torn.map(w=>({...w})),tornT,tornNear,returnHp,strikeDone}),
 load(s){torn=s.torn&&s.torn.map(w=>({...w}));tornT=s.tornT;tornNear=s.tornNear;returnHp=s.returnHp;strikeDone=s.strikeDone},
 intro:()=>"Ludra volta ao centro. Tornados vão seguir cada jogador; na cruz, fique na diagonal.",
 score:scoreReturn,
 hp:()=>Math.max(0,Math.min(100,returnHp)),
 end:()=>returnEnd,
 facing:()=>Math.PI/2-plan2.cross[Math.min(strikeDone,crossTimes.length-1)],
 flight(){const f=progress(t,0,.9);return 345*(1-f*f*(3-2*f))},
 people:()=>plan2.walks.map((_,a)=>({...walkerAt(a,t),body:PERSON_TINTS[a]})),
 step(){
  if(feedback)return;
  if(!torn&&t>=returnTornado.spawn){
   // The first `mine` tornadoes hunt the trainee; the others take one ally each.
   torn=plan2.spawn.map((a,n)=>{const k=n<plan2.mine?-1:n-plan2.mine;return spawnTornado(a,chased(k),k)});tornT=t;
  }
  // Length of this tick (the engine's steps are not always 1/120 s).
  const dt=torn?t-tornT:0;
  if(torn){
   chaseTornadoes(torn,dt,chased,t>=returnTornado.spawn+TORNADO.form,hurt=>{
    if(hurt){returnHp-=tornadoTick();$("score").textContent=scoreReturn()}
    if(returnHp<=0){feedback="Os tornados zeraram sua vida. Cada toque tira 15-18% (uns seis toques matam), e quem encosta passa a ser seguido.";return true}
   });
   tornT=t;
   if(feedback)return;
  }
  const next=strikes[strikeDone],chasing=torn?torn.filter(w=>w.k<0).length:0;
  const ranged=isRanged();
  if(ranged&&torn){
   if(t>=kite.by&&chasing<kite.need){feedback="Ranged: você só puxou "+chasing+" tornado"+(chasing===1?"":"s")+". Passe por cima dos que seguem os melees (bloqueando ou esquivando o tick) e leve pelo menos "+kite.need+" para longe.";return}
   if(t>=kite.by&&torn.some(w=>w.k<0&&plan2.walks.some((_,a)=>{const p=walkerAt(a,t);return Math.hypot(w.x-p.x,w.y-p.y)<kite.touch}))){
    tornNear+=dt;
    if(tornNear>=kite.allow){feedback="Ranged: seus tornados ficaram em cima dos melees. Leve-os para longe do Ludra e ande por fora, sem cortar pelo meio.";return}
   }
  }
  if(next&&t>=next.at){
   strikeDone++;
   if(inArms(next.n,[0,1,2,3])&&!shielded()){
    feedback="A cruz atingiu você. Fique na diagonal do Ludra, fora das quatro faixas.";return
   }
   $("score").textContent=scoreReturn();say("Cruz superada. Os tornados continuam.");
  }else if(next&&t>=next.from)say("Cruz · vá para a diagonal do Ludra sem encostar nos tornados!");
  else if(t>=returnTornado.spawn&&(strikeDone===0||t>=strikes[strikeDone-1].at+1.2))say(ranged?(chasing<kite.need?"Ranged · puxe os tornados dos melees: passe por cima deles com bloqueio/esquiva ("+chasing+" / "+kite.need+").":chasing+" tornados com você · leve para longe do Ludra e continue andando."):chasing+(chasing===1?" tornado segue":" tornados seguem")+" você · continue andando e não encoste nos outros.");
  else if(t<returnTornado.spawn)say("Ludra voltou. Aproxime-se e prepare-se para os tornados.");
  if(t>=returnEnd&&height()===0)win("Retorno superado!");
 },
 scene(scene){
  const group=new THREE.Group();scene.add(group);
  const arms=[0,1,2,3].map(()=>{
   const strip=new THREE.PlaneGeometry(610,2*crossHalf);strip.translate(305,0,0);
   const m=floor(group,strip,0xffa94c,.5);m.position.set(center.x,1.5,center.y);return m
  });
  const chasers=Array.from({length:5},()=>makeVortex(group));
  return ()=>{
   const shown=armStates();
   arms.forEach((m,j)=>{
    const level=shown?shown.states[j]:0;m.visible=level>0;if(!level)return;
    m.rotation.z=-(plan2.cross[shown.n]+j*Math.PI/2);m.material.color.set(level===2?0xb04cff:0xffa94c);m.material.opacity=level===2?.8:.5;
   });
   chasers.forEach((v,k)=>{
    v.visible=!!torn;if(!torn)return;
    const grow=progress(t,returnTornado.spawn,returnTornado.spawn+TORNADO.form),s=TORNADO.radius/VORTEX_RADIUS;
    v.position.set(torn[k].x,1,torn[k].y);v.scale.set(s,s*2.2*Math.max(.05,grow),s);v.children[1].rotation.y=t*11+k;
    // Tornadoes hunting the trainee glow pink so they can be told apart.
    v.children[2].material.color.set(torn[k].k>=0?0x7122ab:0xff3f8e);
   });
  };
 },
 flat(){
  const shown=armStates();
  if(shown)shown.states.forEach((level,j)=>{
   if(!level)return;
   const a=plan2.cross[shown.n]+j*Math.PI/2;
   strip2D(center.x+305*Math.cos(a),center.y+305*Math.sin(a),a,305,crossHalf,level===2?"#a64be399":"#f7823466");
  });
  if(torn)for(const w of torn)ring2D(w.x,w.y,TORNADO.radius,w.k>=0?"#79259e":"#d0306a","#79259e66");
 }
});
defineDrill({id:"return",stage:"retorno",group:"Ludra no meio",name:"Retorno: tornados e cruz",
 summary:"Ludra volta ao centro. Tornados seguem cada jogador e a cruz bate nas quatro direções.",
 tags:["tornados","cruz"]});
