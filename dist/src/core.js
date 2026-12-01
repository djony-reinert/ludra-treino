"use strict";
// ---- Shared helpers. Loaded right after three.js, before every other file. ----
// The trainer is plain browser JavaScript with no build step: every file is a classic <script> and
// they share globals. Load order (index.html): core, mechanics, render kits, modes, scene, game.
// The trainee's state (x, y, t, height(), guardUntil, dodgeUntil, feedback, status...) is declared in
// game.js; functions here read it when they run, never while the files load.

const $=id=>document.getElementById(id);
// Arena coordinates: x grows east, y grows south, Ludra's spot in the middle of the arena is `center`.
const center={x:500,y:180};

function progress(time,start,end){return Math.max(0,Math.min(1,(time-start)/(end-start)))}
const ease=u=>u*u*(3-2*u);
function point(a,r){return {x:center.x+Math.cos(a)*r,y:center.y+Math.sin(a)*r}}
function angleDiff(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b))}
function angleTo(p){return Math.atan2(p.y-center.y,p.x-center.x)}
function polar(){return {angle:Math.atan2(y-center.y,x-center.x),r:Math.hypot(x-center.x,y-center.y)}}
// Body colours of the allies, in order (the same ally keeps its colour in every stage).
const PERSON_TINTS=[0xd9a441,0x4f8fe0,0xd96a8f,0x8a6fe0,0x58b08a,0xc77f4a,0x6fb6d9,0xb0a04f,0xd06060];
function mix(p,q,f){return {x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f}}
// Someone walking a list of legs [start, end, from, to] (seconds and points): where they are at `time`.
function walkPath(home,legs,time){
 let p=home;
 for(const [start,end,from,to] of legs){
  if(time<start)break;
  p=mix(from,to,progress(time,start,end));
 }
 return p;
}

// ---- Roles. The trainer offers five roles, not classes (user): Ranged DPS and Healer fetch orbs and
// pull tornadoes, Melee DPS fetches nothing, Templar is the tank, Gladiador is any melee with a block. ----
function roleKind(){const r=$("role").value;return r==="Templar"?"tank":r==="Gladiador"?"glad":r==="Healer"?"healer":r==="Ranged"?"ranged":"melee"}
function isRanged(){const k=roleKind();return k==="healer"||k==="ranged"}
// Ranged DPS and healers have no stance (user, 2026-11-30): Q does nothing for them and they live on
// running and the perfect dodge (Shift timed on the hit).
function hasGuard(){return !isRanged()}
function defWord(){return hasGuard()?"a postura (Q)":"a esquiva perfeita (Shift no instante do golpe)"}
// A stance or a dodge's invulnerable moment blocks single hits.
function shielded(){return t<guardUntil||t<dodgeUntil}

// ---- Difficulty: Ludra Normal or Ludra Hard (user, 2026-12-01). Stages read it in reset(), once per
// run, so a rewind replays the same mode. Hard only changes what the Hard recordings show; every other
// mechanic stays as in Normal. ----
function isHard(){return $("mode")?.value==="hard"}

// ---- Run outcome and the message line. ----
let tip="";
// Shows `text` (plus the tornado status when a tornado drill runs) on the message line.
function say(text){text+=tornadoNote();if(tip!==text){tip=text;$("msg").textContent=text}}
// Ends the run as won once the trainee is on the ground.
function win(text){status="won";say(text+" Pressione N para recomeçar.");$("start").textContent="Repetir treino"}
