"use strict";
// ---- Paw slams and the Draupnir wave: one mechanic for every stage. ----
// A stage lists its slams in slams(): [{x, y, at, leg, wave, speed, warn}]
//   x, y    where the ring starts (near Ludra's middle)  at     the moment the paw lands
//   warnX, warnY  where the orange warning sits (the paw; default x, y)
//   leg     0 = Ludra's right paw, 1 = his left           wave   false = the slam sends no ring
//   speed   ring speed (default WAVE.speed)               warn   orange half-disc warning on the floor
// The engine then lifts the paw before the slam (scene.js), draws the warning and the ring (scene.js,
// game.js) and checks the ring against the trainee here (checkWaves, called every tick).
// The ring is a violet band `thick` wide (user: thin, empty inside); what is drawn is exactly what hurts.
// Only a jump clears it: the trainee has to be in the air while the whole band passes underneath.
// Shields and dodges do not help.
// speed: how fast every paw wave travels, in every stage (user, 2026-11-30: 155, the Draupnir's own;
// change it here to change them all). A slam may still pass its own `speed`, but none does today.
const WAVE={speed:155,thick:26,clearance:.17,maxRadius:1500};
// Edge slam warning (user, and tank recording 23-49-27 read by Codex): whenever Ludra stands on the edge,
// every paw slam is announced on the floor about 1.6 s before the impact: an orange half disc in front
// of that paw whose fill grows from the paw out to its edge. It vanishes about 0.45 s before the impact.
// Draupnir (Ludra in the middle) has no such warning, only the lifted paw. The radius is an estimate.
const SLAM_WARN={lead:1.6,clear:.45,radius:120};
// Every pair of paw slams sends its waves the way the Draupnir does (user, 2026-11-30: the Draupnir's
// are the right ones): from just either side of Ludra's middle (±ring), the second `gap` seconds after
// the first, so at WAVE.speed the two rings never touch. The orange warning stays on the paw itself.
const PAW_PAIR={gap:.82,ring:30,paw:76,ahead:53};
// Ludra on the south edge facing north: his right paw (leg 0, east) first, then his left.
function edgePawPair(boss,at){
 return [0,1].map(leg=>{const s=leg?-1:1;return {x:boss.x+s*PAW_PAIR.ring,y:boss.y-PAW_PAIR.ahead,warnX:boss.x+s*PAW_PAIR.paw,warnY:boss.y-PAW_PAIR.ahead,at:at+leg*PAW_PAIR.gap,leg}});
}
// The paw rises during the last 0.72 s before a slam. With an orange warning (Ludra on the edge) it
// starts rising with the warning instead (user, 2026-11-30): up while the warning charges, held high,
// and down onto the floor in the last PAW_DROP seconds.
const PAW_LIFT=.72,PAW_DROP=.2;

function slamsNow(){return stage.slams().map(s=>({wave:true,warn:stage.arena==="edge",...s}))}
function waveRadius(s,time=t){return (time-s.at)*(s.speed??WAVE.speed)}
// Growth of the warning (0..1) for a slam, or -1 while it is not on the floor.
function slamWarning(s){return s.warn&&t>=s.at-SLAM_WARN.lead&&t<s.at-SLAM_WARN.clear?progress(t,s.at-SLAM_WARN.lead,s.at-SLAM_WARN.clear):-1}
// How far each foreleg is lifted (0..1): [right, left].
function pawLift(){
 const lift=[0,0];
 for(const s of slamsNow()){
  const before=s.at-t;let up=0;
  if(s.warn){if(before>0&&before<SLAM_WARN.lead){const d=progress(t,s.at-PAW_DROP,s.at);up=ease(progress(t,s.at-SLAM_WARN.lead,s.at-SLAM_WARN.clear))*(1-d*d)}}
  else if(before>0&&before<PAW_LIFT)up=Math.sin(Math.PI*(PAW_LIFT-before)/PAW_LIFT);
  lift[s.leg]=Math.max(lift[s.leg],up);
 }
 return lift;
}

// Which waves the trainee has already cleared (index = slam index). Part of the rewind state.
let wavesCleared=[];
function resetWaves(){wavesCleared=[]}
function saveWaves(){return [...wavesCleared]}
function loadWaves(s){wavesCleared=[...s]}
function wavesDone(){return slamsNow().filter(s=>s.wave).every((s,i)=>wavesCleared[i])}
function checkWaves(){
 if(feedback)return;
 slamsNow().filter(s=>s.wave).forEach((s,i)=>{
  if(feedback||wavesCleared[i]||t<s.at)return;
  const past=waveRadius(s)-Math.hypot(x-s.x,y-s.y);
  if(past<0)return;
  if(past>WAVE.thick){wavesCleared[i]=true;return}
  if(height()>=WAVE.clearance||stage.waveImmune())return;
  feedback="A onda da pata "+(s.leg?"esquerda":"direita")+" do Ludra atingiu você"+(t-jumpAt<jumpDuration/2?" no início do salto.":jumpAt>0?" depois que você desceu.":" no chão.")+
   " Onda de patada só se evita pulando"+(t<guardUntil||t<dashUntil?", mesmo durante "+(t<guardUntil?"a postura.":"a esquiva."):".");
 });
}
