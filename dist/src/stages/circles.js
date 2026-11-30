"use strict";
// ---- Ure's Area: the colour circles at low health (recording 15-59-29, a Cleric's view; stage time =
// clip time - 2.6 s). Ludra on the edge. ----
// Measured frame by frame in the clip:
//    1 - 3 s Ludra, on the edge as always, lifts off; 3.44 s both forepaws slam in the same beat
//    3.85 s  thin orange circles show all over the floor and fill; 4.88 s red and blue columns
//            erupt on them
//    5.24 s  each one is now a red or a blue rune circle with a beam of light above it; Ludra
//            rises again and stays up
//    6.58 s  cast bar "Ure's Area", 5.0 s long
//   10.75 s  the recording player crosses the rim of a red circle with about 0.85 s left and gets a
//            dome buff; 11.25 s the floor whites out, then stays purple until about 16.8 s.
// Frames read twice (Claude and Codex); five blue and five red circles counted at 7.40 s.
// From the user and the written guides: ten circles, five red and five blue, one per player and one
// player per circle; you must step into a circle of your own colour with about 1 - 1.5 s left.
// Stepping in gives a protection buff; go in earlier and it runs out before the blast is over. The
// blast hurts in ticks, so going in a little early costs life but does not kill; and the columns that
// form the circles hurt whoever stands under them. The colour links are still on (links.js).
// Estimates: the buff length (7 s), the tick interval and damage, the damage of the columns, circle
// size and layout, and how the allies wait beside their circles.
const circles={half:600,lift:.4,slam:.84,warn:1.25,land:2.28,show:2.64,cast:3.98,blast:8.93,blastEnd:14,end:14.8,
 count:10,radius:70,buff:7,early:1.5,strike:50,tick:.5,tickDamage:30};
const circleBoss={x:center.x,y:center.y+circles.half+90};
let circleBuff,circleMine,circleNote,circleHp,circleTick,circleStruck,circleLink,circlePlan;
// A short hop into the slam, then he hangs in the air from the cast until the blast is over.
function circleFlight(){
 const hop=110*Math.sin(Math.PI*progress(t,-.6,circles.slam)),up=progress(t,circles.cast,circles.cast+1.2),down=progress(t,circles.blastEnd,circles.end);
 return Math.max(hop,150*up*up*(3-2*up)*(1-down));
}
function buildCircles(){
 const mine=Math.random()<.5?"blue":"red",spots=[],blueSide=Math.random()<.5?1:-1;
 // Ten circles scattered over the platform, clear of each other and of Ludra's feet.
 for(let tries=0;spots.length<circles.count&&tries<4000;tries++){
  const p={x:center.x+(Math.random()*2-1)*(circles.half-110),y:center.y+(Math.random()*2-1)*(circles.half-110)};
  if(p.y>center.y+circles.half-190&&Math.abs(p.x-center.x)<200)continue;
  if(spots.every(q=>Math.hypot(p.x-q.x,p.y-q.y)>2*circles.radius+70))spots.push(p);
 }
 // Five of each colour, shuffled. The trainee's free circle is one of the five of their colour; every
 // other circle has an ally of that colour waiting beside it.
 const tones=Array.from({length:spots.length},(_,k)=>k%2?"red":"blue").sort(()=>Math.random()-.5);
 // Ranged players (healers and ranged DPS) take the circles furthest from Ludra, melee the nearest:
 // the trainee's free circle is one of the two furthest or one of the two nearest of their colour.
 const far=k=>Math.hypot(spots[k].x-circleBoss.x,spots[k].y-circleBoss.y);
 const own=tones.map((c,k)=>c===mine?k:-1).filter(k=>k>=0).sort((m,n)=>far(m)-far(n));
 const pick=Math.floor(Math.random()*Math.min(2,own.length)),free=isRanged()?own[own.length-1-pick]:own[pick];
 const allies=[];
 spots.forEach((p,k)=>{
  if(k===free)return;
  const a=Math.random()*2*Math.PI,d=circles.radius+34,enter=circles.blast-.55-Math.random()*.8;
  allies.push({circle:k,blue:tones[k]==="blue",enter,from:{x:center.x+(tones[k]==="blue"?blueSide:-blueSide)*(70+Math.random()*250),y:center.y+circles.half-150-Math.random()*260},
   wait:{x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d},at:{x:p.x+Math.cos(a)*18,y:p.y+Math.sin(a)*18}});
 });
 return {mine,spots,tones,free,allies,blueSide};
}
// Links are spent by stepping into a circle: neither the trainee nor an ally links after that.
function circleLinks(){
 const P=circlePlan,all=[];
 if(circleMine<0)all.push({p:{x,y},blue:P.mine==="blue",me:true});
 P.allies.forEach((q,a)=>{if(t<q.enter)all.push({p:circleAllyAt(a,t),blue:q.blue})});
 return linkPairs(all);
}
// Allies start near Ludra, walk to a spot beside their circle and step in late.
function circleAllyAt(a,time){
 const ally=circlePlan.allies[a],g=progress(time,circles.show+.2,circles.show+2.6),f=g*g*(3-2*g),h=progress(time,ally.enter-.4,ally.enter);
 const p={x:ally.from.x+(ally.wait.x-ally.from.x)*f,y:ally.from.y+(ally.wait.y-ally.from.y)*f};
 return {x:p.x+(ally.at.x-p.x)*h,y:p.y+(ally.at.y-p.y)*h};
}
// Who holds circle k right now: "me", "ally" or "".
function circleHolder(k){
 if(k===circleMine)return "me";
 return circlePlan.allies.some(q=>q.circle===k&&t>=q.enter)?"ally":"";
}
function circleUnder(px,py){return t<circles.show?-1:circlePlan.spots.findIndex(p=>Math.hypot(px-p.x,py-p.y)<=circles.radius)}
function scoreCircles(){
 const left=circles.blast-t,name=circlePlan.mine==="blue"?"AZUL":"VERMELHO";
 const bar=t<circles.cast?"":left>0?"Ure's Area · "+left.toFixed(1)+" s   ·   ":"Rajada · "+Math.max(0,circles.blastEnd-t).toFixed(1)+" s   ·   ";
 return bar+"Vida · "+Math.max(0,Math.round(circleHp))+"%   ·   Você é "+name+(circleBuff>t?"   ·   Proteção "+(circleBuff-t).toFixed(1)+" s":circleMine>=0?"   ·   Proteção ACABOU":"");
}

defineStage({
 id:"circles",arena:"edge",half:circles.half,
 reset(){circleBuff=0;circleMine=-1;circleNote="";circleHp=100;circleTick=0;circleStruck=false;circleLink={next:0};circlePlan=buildCircles()},
 save:()=>({circleBuff,circleMine,circleNote,circleHp,circleTick,circleStruck,link:circleLink.next}),
 load(s){circleBuff=s.circleBuff;circleMine=s.circleMine;circleNote=s.circleNote;circleHp=s.circleHp;circleTick=s.circleTick;circleStruck=s.circleStruck;circleLink={next:s.link}},
 // The raid comes into this already split by colour, so the trainee starts on their colour's side;
 // ranged nearer the middle, melee near Ludra.
 start:()=>({x:center.x+(circlePlan.mine==="blue"?1:-1)*circlePlan.blueSide*150,y:center.y+(isRanged()?40:circles.half-230),facing:0}),
 intro:()=>"Ure's Area: círculos vermelhos e azuis. Entre em um círculo livre da sua cor só quando faltar cerca de 1 s; cedo demais a proteção acaba antes da rajada.",
 score:scoreCircles,
 hp:()=>Math.max(0,Math.min(100,circleHp)),
 end:()=>circles.end,
 spot:()=>circleBoss,
 facing:()=>Math.PI,
 flight:circleFlight,
 // Both forepaws slam in the same beat; no wave, only the shock ring drawn below.
 slams:()=>[0,1].map(leg=>({x:circleBoss.x+(leg?-76:76),y:circleBoss.y-53,at:circles.slam,leg,wave:false})),
 people:()=>circlePlan.allies.map((q,a)=>({...circleAllyAt(a,t),team:q.blue?"blue":"red",shell:q.circle!==circleMine&&t>=q.enter&&t<q.enter+circles.buff})),
 links:circleLinks,
 myColor:()=>circlePlan.mine,
 // The cast bar, only where the game shows one.
 cast:()=>t>=circles.cast&&t<circles.blast?{name:"Ure's Area",left:circles.blast-t,total:circles.blast-circles.cast}:null,
 step(){
  if(feedback)return;
  const P=circlePlan,k=circleUnder(x,y),left=circles.blast-t;
  // Stepping into a free circle of your own colour takes its protection, once.
  if(k>=0&&circleMine<0&&height()===0){
   if(P.tones[k]!==P.mine)circleNote="Esse círculo é da outra cor: não protege você.";
   else if(circleHolder(k)==="ally")circleNote="Esse círculo já tem dono: cada círculo protege um só.";
   else{circleMine=k;circleBuff=t+circles.buff;circleNote=""}
  }else if(k<0)circleNote="";
  const hurt=(amount,text)=>{circleHp-=amount;if(circleHp<=0)feedback=text};
  // The red and blue columns that turn the orange marks into circles hurt whoever is under them.
  if(!circleStruck&&t>=circles.land){
   circleStruck=true;
   if(!shielded()&&P.spots.some(p=>Math.hypot(x-p.x,y-p.y)<=circles.radius))hurt(circles.strike,"O raio que forma os círculos zerou sua vida. Não fique em cima das marcas laranja.");
  }
  // The colour links still hurt while two opposite colours are close.
  const linked=!feedback&&linkDamage(circleLinks(),circleLink,n=>hurt(n,"O link com a cor oposta zerou sua vida. As cores continuam valendo aqui: passe longe de quem é da outra cor."));
  // The blast hurts in ticks for as long as you stand in it without the protection.
  if(!feedback&&t>=circles.blast&&t<circles.blastEnd&&circleBuff<=t&&t>=circleTick){
   circleTick=t+circles.tick;
   hurt(circles.tickDamage,circleMine<0?"A rajada zerou sua vida: você ficou sem proteção. Entre em um círculo livre da sua cor quando faltar cerca de 1 s."
    :"Você entrou no círculo cedo demais (faltando "+(circles.blast-(circleBuff-circles.buff)).toFixed(1)+" s): a proteção de "+circles.buff+" s acabou e o resto da rajada zerou sua vida. Entre faltando 1 a 1,5 s.");
  }
  if(feedback)return;
  $("score").textContent=scoreCircles();
  if(t>=circles.end){if(height()===0)win("Ure's Area superado!")}
  else if(t>=circles.blast)say("Rajada · a proteção precisa durar até o fim.");
  else if(linked)say("LINK com a cor oposta · afaste-se, está tomando dano!");
  else if(circleNote)say(circleNote);
  else if(circleMine>=0)say("Você já pegou a proteção · ela dura "+circles.buff+" s a partir de agora.");
  else if(t>=circles.cast)say(left>circles.early?"Fique AO LADO de um círculo livre da sua cor · ainda NÃO entre.":"AGORA · entre no círculo livre da sua cor!");
  else if(t>=circles.show)say("Círculos vermelhos e azuis · ache um da sua cor que esteja sem ninguém ao lado.");
  else if(t>=circles.warn)say("Os círculos estão se formando · não fique em cima de nenhum.");
  else say("Ludra com pouca vida sobe e bate as patas · prepare-se para os círculos de cor.");
 },
 scene(scene){
  const group=new THREE.Group();scene.add(group);
  const side=2*circles.half,R=circles.radius;
  const blast=floor(group,new THREE.PlaneGeometry(side,side),0xb04cff,.6,3);blast.position.set(center.x,1.3,center.y);
  const slam=floor(group,new THREE.RingGeometry(.9,1,64),0xe6c8ff,.9,4);
  // One rig per circle: orange warning, coloured disc with rune rings, and a faint beam of light.
  const rigs=Array.from({length:circles.count},()=>{
   const rig=new THREE.Group();group.add(rig);
   const warn=floor(rig,new THREE.RingGeometry(R-5,R,48),0xffc37a,1,6),warnFill=floor(rig,new THREE.CircleGeometry(R,48),0xffa94c,.3,5);
   const disc=floor(rig,new THREE.CircleGeometry(R,48),TEAM.blue,.5,5),edge=floor(rig,new THREE.RingGeometry(R-6,R,48),TEAM.blue,1,6);
   const runes=[.72,.45,.2].map(f=>floor(rig,new THREE.RingGeometry(R*f-2,R*f,40),0xffffff,.7,7));
   const beam=shape(rig,new THREE.CylinderGeometry(R*.75,R*.75,420,24,1,true),TEAM.blue,.1,20);beam.position.y=210;
   for(const m of [warn,warnFill,disc,edge,...runes])m.position.y=1.6;
   return {rig,warn,warnFill,disc,edge,runes,beam};
  });
  const bubble=shape(group,new THREE.SphereGeometry(30,20,14),0xffffff,.3,27);
  // Ludra's breath: a cone from his mouth down onto the platform, swaying while the blast lasts.
  const breath=shape(group,new THREE.CylinderGeometry(22,300,1,28,1,true),0xd9a8ff,.4,19),core=shape(group,new THREE.CylinderGeometry(10,120,1,20,1,true),0xffffff,.5,20);
  const up=new THREE.Vector3(0,1,0);
  return ()=>{
   const P=circlePlan,hit=t-circles.blast,lift=49*height();
   blast.visible=t>=circles.blast&&t<circles.blastEnd+.5;
   if(blast.visible){blast.material.color.set(hit<.35?0xffffff:0xb04cff);blast.material.opacity=hit<.35?.95:.6*(1-progress(t,circles.blastEnd-.6,circles.blastEnd+.5))}
   breath.visible=core.visible=t>=circles.blast-.25&&t<circles.blastEnd;
   if(breath.visible){
    const head=new THREE.Vector3(circleBoss.x,circleFlight()+95,circleBoss.y-95),sway=Math.sin((t-circles.blast)*1.9)*330;
    const to=new THREE.Vector3(center.x+sway,0,center.y+60+90*Math.cos((t-circles.blast)*1.3)),dir=head.clone().sub(to),len=dir.length();dir.normalize();
    for(const m of [breath,core]){m.position.copy(head).add(to).multiplyScalar(.5);m.scale.set(1,len,1);m.quaternion.setFromUnitVectors(up,dir)}
    breath.material.opacity=.3+.12*Math.sin(t*37);core.material.opacity=.4+.2*Math.sin(t*53);
   }
   const boom=(t-circles.slam)*520;slam.visible=boom>0&&boom<420;
   if(slam.visible){slam.position.set(circleBoss.x,2,circleBoss.y-53);slam.scale.set(boom,boom,1);slam.material.opacity=.9*(1-boom/420)}
   rigs.forEach(({rig,warn,warnFill,disc,edge,runes,beam},k)=>{
    const p=P.spots[k];rig.visible=!!p&&t>=circles.warn&&t<circles.blastEnd+.4;if(!rig.visible)return;
    rig.position.set(p.x,0,p.y);
    const coloured=t>=circles.show,flash=t>=circles.land&&!coloured,c=TEAM[P.tones[k]],held=circleHolder(k);
    warn.visible=warnFill.visible=!coloured;warnFill.material.color.set(flash?c:0xffa94c);warnFill.material.opacity=flash?.9:.3;
    // A circle someone has taken dims, as in the clip; a free one stays bright.
    const glow=held?.35:1;
    disc.visible=edge.visible=beam.visible=coloured;for(const m of runes){m.visible=coloured;m.material.opacity=.7*glow;m.rotation.z=t*.6}
    disc.material.color.set(c);edge.material.color.set(c);beam.material.color.set(c);
    disc.material.opacity=.5*glow;edge.material.opacity=glow;beam.material.opacity=held?.03:.1;
   });
   // The bubble thins out as the protection runs down.
   bubble.visible=circleBuff>t;bubble.position.set(x,20+lift,y);
   bubble.material.opacity=.12+.3*Math.max(0,(circleBuff-t)/circles.buff);
  };
 },
 flat(){
  const P=circlePlan,h=circles.half;
  if(t>=circles.blast&&t<circles.blastEnd)polygon([[center.x-h,sy(center.y-h)],[center.x+h,sy(center.y-h)],[center.x+h,sy(center.y+h)],[center.x-h,sy(center.y+h)]],"#b04cffaa","#c24dff");
  if(t>=circles.warn&&t<circles.blastEnd+.4)P.spots.forEach((p,k)=>{
   const c=TEAM_HEX[P.tones[k]],held=circleHolder(k);
   if(t<circles.show)ring2D(p.x,p.y,circles.radius,"#ffc37a","#f7823444");
   else ring2D(p.x,p.y,circles.radius,c,c+(held?"33":"88"));
  });
  if(circleBuff>t)ring2D(x,y,34,"#ffffff");
 }
});
defineDrill({id:"circles",stage:"circles",group:"Pouca vida",name:"Círculos de cor (Ure's Area)",options:{},
 summary:"Dez círculos azuis e vermelhos: entre num livre da sua cor faltando cerca de 1 s da barra.",
 tags:["cores","barra de cast"]});
