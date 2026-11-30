"use strict";
// ---- Tornadoes: one mechanic for the Urugugu return and every tornado drill. ----
// A tornado chases one player. Touching it costs one tick of 15-18% health (about six kill, user
// 2026-11-30); a stance blocks the tick and a dodge passes through it. From then on it chases whoever
// touched it.
// Speed (user, 2026-11-30): constant, a little slower than a running player (155): it never stops after
// a hit and never speeds up, so a player who keeps running stays ahead of it. A tornado can tick the same
// player again only `again` seconds after its last touch (it keeps moving meanwhile).
// Targets: -1 is the trainee; any other number means whatever the caller's targetOf(k) returns.
const TORNADO={radius:38,speed:140,form:.7,again:1.2,offset:150,tick:[15,18]};
function tornadoTick(){return TORNADO.tick[0]+Math.random()*(TORNADO.tick[1]-TORNADO.tick[0])}
// A tornado rises `offset` away from its target at angle a, but never on top of the trainee: it flips
// to the far side of its target instead.
function spawnTornado(a,target,k,clamp=p=>p){
 const at=s=>clamp({x:target.x+s*Math.cos(a)*TORNADO.offset,y:target.y+s*Math.sin(a)*TORNADO.offset}),w=at(1);
 return {...(Math.hypot(w.x-x,w.y-y)<120?at(-1):w),k,hitAt:-1e9};
}
// Moves every tornado after its target for `dt` seconds, always at TORNADO.speed. A formed tornado that
// touches the trainee switches to the trainee and, unless it touched them less than `again` seconds ago,
// calls touched(); stop as soon as touched() returns true (trainee dead).
function chaseTornadoes(list,dt,targetOf,formed,touched){
 const move=TORNADO.speed*dt;
 for(const w of list){
  const p=targetOf(w.k);
  if(p.dead)continue;
  const d=Math.hypot(p.x-w.x,p.y-w.y);
  if(d>1){const f=Math.min(d,move)/d;w.x+=(p.x-w.x)*f;w.y+=(p.y-w.y)*f}
  if(formed&&Math.hypot(x-w.x,y-w.y)<TORNADO.radius){
   w.k=-1;
   if(t>=w.hitAt+TORNADO.again){w.hitAt=t;if(touched(!shielded()))return}
  }
 }
}
