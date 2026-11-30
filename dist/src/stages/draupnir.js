"use strict";
// ---- Draupnir: the horn strike and the two paw waves (Ludra in the middle). ----
// Tank recordings 01-09-36, 01-23-21, 01-31-03 and the user: the horns start to glow and Ludra lowers
// his head well down, about 1.6 s before the strike, and holds it there charging; then he spreads his
// wings and rears up (about 0.65 s) and strikes from below upwards: a flash ahead of him and violet
// crystal spikes bursting out of the floor for about a second; it hurts whoever is in front. He keeps
// rising a little more in the same motion and stays up, and only comes down about 2.45 s after the
// strike with the paw slams: right paw, then left about 0.82 s later. The waves are a violet band with
// a bright rim, empty inside, and almost concentric, so the second keeps a wide gap.
// Ludra faces +Z. His anatomical left paw appears on the viewer's right from the front.
const horn={lower:.3,low:.95,rise:1.35,hit:2,spikes:3,ahead:40,len:250,half:90};
const pawBySide={left:{x:500+PAW_PAIR.ring,y:180+PAW_PAIR.ahead,leg:1},right:{x:500-PAW_PAIR.ring,y:180+PAW_PAIR.ahead,leg:0}};
function pawSequence(first){
 return [first,first==="left"?"right":"left"].map((side,i)=>({...pawBySide[side],side,t:horn.hit+2.45+i*PAW_PAIR.gap}));
}
const paws=pawSequence("left");
let hornDone=false;
function hornLive(){return status!=="ready"}
// How far Ludra is reared up (0..1): up during the strike, a little more after it, down into the slams.
// He comes all the way down into the first paw slam, so that paw hits the floor (user, 2026-11-30).
function hornRear(){
 if(!hornLive())return 0;
 const first=paws[0].t,rise=ease(progress(t,horn.rise,horn.hit)),more=ease(progress(t,horn.hit,horn.hit+.7)),down=ease(progress(t,first-.45,first));
 return (.75*rise+.25*more)*(1-down);
}
// Body roll (radians) into each slam: he leans onto the paw that strikes, then shifts onto the other one
// before it strikes (user, 2026-11-30), and straightens up after the second slam.
function hornRoll(){
 if(!hornLive())return 0;
 const side=p=>p.leg?-1:1,[a,b]=paws,lean=.16;
 const toA=ease(progress(t,a.t-.45,a.t)),toB=ease(progress(t,a.t+.08,b.t-.25)),back=ease(progress(t,b.t+.15,b.t+.65));
 return lean*(side(a)*toA*(1-toB)+side(b)*toB*(1-back));
}
// Both forepaws go up as he rears and stay raised (user, 2026-11-30): the first comes down to the floor
// with the first wave while the other is still held up, and that one comes down with the second wave.
// [right, left]
function hornPaws(){
 const up=ease(progress(t,horn.rise,horn.hit)),lift=[0,0];
 for(const p of paws){const d=progress(t,p.t-.16,p.t);lift[p.leg]=t<p.t?up*(1-d*d):0}
 return lift;
}
function inHorn(px,py){return Math.abs(px-500)<=horn.half&&py>=180+horn.ahead&&py<=180+horn.ahead+horn.len}

defineStage({
 id:"draupnir",
 reset(){hornDone=false},
 save:()=>({hornDone}),
 load(s){hornDone=s.hornDone},
 // Narrow arena: the old Draupnir drill keeps the trainee near Ludra.
 bounds:{x:[70,930],y:[-160,550]},flatScale:1,
 intro:()=>"Saia da frente do Ludra na chifrada e pule cada onda quando a borda violeta chegar.",
 score:()=>"Ondas evitadas · "+wavesCleared.filter(Boolean).length+" / 2",
 // Over once the second wave has passed under everyone near Ludra.
 end:()=>paws[1].t+1.5,
 slams:()=>paws.map(p=>({x:p.x,y:p.y,at:p.t,leg:p.leg,warn:false})),
 pose(){
  if(!hornLive())return {};
  const head=ease(progress(t,horn.lower,horn.low)),up=ease(progress(t,horn.rise,horn.hit)),back=ease(progress(t,horn.hit,horn.hit+.6));
  return {
   rear:hornRear(),paws:hornPaws(),roll:hornRoll(),
   // A slight crouch while charging, the head well down, then flicked up by the strike.
   nod:.18*head*(1-up),
   head:.95*head*(1-up)-.45*up*(1-back),
   hornGlow:t>=horn.lower&&t<horn.hit+.5
  };
 },
 step(){
  if(!hornDone&&t>=horn.hit){
   hornDone=true;
   if(inHorn(x,y)&&!shielded())feedback="A chifrada do Ludra pegou você: quando ele abaixa a cabeça e o chifre brilha, ele levanta dando a chifrada na frente dele e saem espinhos do chão. Saia da frente ou use a postura/esquiva na hora.";
  }
  $("score").textContent=this.score();
  if(feedback)return;
  say(t<horn.lower?"Observe o Ludra.":t<horn.hit?"Ludra abaixou a cabeça e o chifre brilha · chifrada na frente dele, saia da frente!":t<paws[0].t-.75?"Espinhos no chão · agora vêm as patas, prepare o pulo.":"Patadas · pule cada onda (planar ajuda no lado curto).");
  if(wavesDone()&&height()===0)win("Você passou pelas duas ondas!");
 },
 scene(scene){
  // The flash where the head strikes, crystal spikes ahead of him, and lightning where each paw lands.
  const hornFlash=shape(scene,new THREE.CylinderGeometry(30,60,140,12,1,true),0xe7d2ff,.9);
  const spikeCone=new THREE.ConeGeometry(1,1,6);
  const spikes=Array.from({length:16},(_,k)=>{
   const m=new THREE.Mesh(spikeCone,new THREE.MeshStandardMaterial({color:k%3?0x7d3ad6:0xb184ff,flatShading:true}));scene.add(m);
   m.userData={u:((k*61)%100)/100*2-1,v:((k*37)%100)/100,tilt:((k*29)%10-5)*.07,size:16+(k*13)%14};return m;
  });
  const pawFlash=paws.map(()=>shape(scene,new THREE.CylinderGeometry(6,34,200,10,1,true),0xeedcff,.9));
  return ()=>{
   const live=hornLive();
   hornFlash.visible=live&&t>=horn.hit&&t<horn.hit+.25;
   if(hornFlash.visible){hornFlash.position.set(500,70,180+horn.ahead+70);hornFlash.material.opacity=.9*(1-(t-horn.hit)/.25)}
   spikes.forEach(m=>{
    const on=live&&t>=horn.hit&&t<horn.spikes;m.visible=on;if(!on)return;
    const d=m.userData,h=d.size*Math.min(1,(t-horn.hit)/.12)*(1-progress(t,horn.spikes-.35,horn.spikes));
    m.position.set(500+d.u*horn.half*.9,h*1.2,180+horn.ahead+15+d.v*(horn.len-30));m.scale.set(5,Math.max(.01,h*2.4),5);m.rotation.z=d.tilt;
   });
   pawFlash.forEach((m,i)=>{const p=paws[i];m.visible=live&&t>=p.t-.05&&t<p.t+.22;if(m.visible){m.position.set(p.x,100,p.y);m.material.opacity=.95*(1-Math.max(0,t-p.t)/.22);m.rotation.y=t*9}});
  };
 },
 flat(){
  if(hornLive()&&t>=horn.hit&&t<horn.spikes)for(let k=0;k<9;k++){const px=500+((k*37)%(2*horn.half))-horn.half,py=180+horn.ahead+(k*53)%horn.len;polygon([[px-7,sy(py)],[px,sy(py)-26],[px+7,sy(py)]],"#7d3ad6")}
 }
});
defineDrill({id:"wave",stage:"draupnir",group:"Ludra no meio",name:"Draupnir",
 summary:"Chifrada na frente dele e duas ondas de patada para pular.",
 tags:["pular","posição"]});
