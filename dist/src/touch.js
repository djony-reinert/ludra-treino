"use strict";
// ---- Phones and tablets (user, 2026-11-30): full screen in landscape, a joystick and action buttons. ----
// "Jogar em tela cheia" puts the arena over the whole screen and turns it to landscape at once: the
// browser's own full screen plus an orientation lock where the phone allows it (Android), otherwise the
// arena is drawn turned by 90° while the phone is held upright (iPhone allows neither). Inside it:
//   left half   touch and drag anywhere: a joystick appears under the thumb and moves the character
//   right side  Pular (again in the air: glide), Esquiva, Postura; drag on empty space to turn the camera
//   top right   zoom + and -, Novo, Voltar (hold), pausa, sair; pinch on the right side also zooms
// The buttons are ordinary [data-key] buttons wired in game.js; the joystick sets touchStick (game.js).
function touchDevice(){return matchMedia("(pointer:coarse)").matches}
const pad={stick:null,look:null};
let touchFullOn=false;
function setTouchFull(on){
 touchFullOn=on;
 arena.classList.toggle("full",on);
 document.body.classList.toggle("playing",on);
 if(!on){arena.classList.remove("rotated");arena.style.width=arena.style.height=arena.style.transform="";arena.style.removeProperty("--pad-scale")}
 layoutTouchFull();
}
// Size the full-screen game from the space really visible (CSS 100vh/100dvh is unreliable on phones
// in full screen: navigation bars and camera cutouts), turned to landscape while the phone is upright.
// Buttons shrink on short screens so none is cut off.
let laying=false;
function layoutTouchFull(){
 if(laying)return;laying=true;
 if(touchFullOn){
  const vv=window.visualViewport,W=Math.round(vv?vv.width:innerWidth),H=Math.round(vv?vv.height:innerHeight),turn=H>W;
  arena.classList.toggle("rotated",turn);
  arena.style.width=(turn?H:W)+"px";arena.style.height=(turn?W:H)+"px";
  arena.style.transform=turn?"translateX("+W+"px) rotate(90deg)":"";
  arena.style.setProperty("--pad-scale",Math.max(.6,Math.min(1,Math.min(W,H)/420)).toFixed(3));
 }
 dispatchEvent(new Event("resize"));
 laying=false;
}
function toggleTouchFull(){
 if(touchFullOn){
  setTouchFull(false);
  if(document.fullscreenElement)document.exitFullscreen?.().catch?.(()=>{});
  window.screen?.orientation?.unlock?.();
  return;
 }
 setTouchFull(true);
 // Real full screen and a landscape lock where supported; the layout follows the screen once it settles.
 const real=document.documentElement.requestFullscreen?.({navigationUI:"hide"});
 if(real&&real.then)real.then(()=>window.screen?.orientation?.lock?.("landscape").catch(()=>{})).catch(()=>{});
}
// Re-measure whenever the visible area changes (rotation, full screen, bars showing or hiding).
function relayoutSoon(){if(!touchFullOn)return;layoutTouchFull();setTimeout(layoutTouchFull,150);setTimeout(layoutTouchFull,500)}
addEventListener("resize",()=>{if(!laying)relayoutSoon()});
window.visualViewport?.addEventListener?.("resize",relayoutSoon);
window.screen?.orientation?.addEventListener?.("change",relayoutSoon);
document.addEventListener("fullscreenchange",relayoutSoon);
// A drag measured on the screen, expressed in the arena's own (possibly turned) frame.
function padDelta(dx,dy){return arena.classList.contains("rotated")?{x:dy,y:-dx}:{x:dx,y:dy}}

// Joystick: the base appears where the thumb lands; the knob follows up to `reach` pixels away.
const stickReach=55;
$("stickZone").addEventListener("pointerdown",e=>{
 e.preventDefault();try{$("stickZone").setPointerCapture(e.pointerId)}catch(err){}
 const base=$("stickBase");
 pad.stick={id:e.pointerId,x:e.clientX,y:e.clientY};
 // offsetX/offsetY are in the zone's own frame, even when the arena is turned.
 base.style.left=e.offsetX+"px";base.style.top=e.offsetY+"px";base.classList.add("on");$("stickKnob").style.transform="";
 touchStick={x:0,y:0};
});
$("stickZone").addEventListener("pointermove",e=>{
 if(!pad.stick||e.pointerId!==pad.stick.id)return;
 const d=padDelta(e.clientX-pad.stick.x,e.clientY-pad.stick.y),len=Math.hypot(d.x,d.y),k=len>stickReach?stickReach/len:1;
 $("stickKnob").style.transform="translate("+d.x*k+"px,"+d.y*k+"px)";
 touchStick={x:d.x*k/stickReach,y:d.y*k/stickReach};
});
function stickUp(e){if(pad.stick&&e.pointerId===pad.stick.id){pad.stick=null;touchStick=null;$("stickBase").classList.remove("on")}}
$("stickZone").addEventListener("pointerup",stickUp);$("stickZone").addEventListener("pointercancel",stickUp);
// Camera: drag on the empty right side to turn it; pinch there with two fingers to zoom.
const lookTouches=new Map();
const setZoom=z=>{zoom=Math.max(85,Math.min(510,z))};
const pinchGap=()=>{const [a,b]=[...lookTouches.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
$("lookZone").addEventListener("pointerdown",e=>{
 e.preventDefault();try{$("lookZone").setPointerCapture(e.pointerId)}catch(err){}
 lookTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 pad.look=lookTouches.size===1?{id:e.pointerId,x:e.clientX,y:e.clientY}:null;
 if(lookTouches.size===2)pad.pinch={gap:pinchGap(),zoom};
});
$("lookZone").addEventListener("pointermove",e=>{
 if(!lookTouches.has(e.pointerId))return;
 lookTouches.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(lookTouches.size>=2&&pad.pinch){setZoom(pad.pinch.zoom*pad.pinch.gap/Math.max(20,pinchGap()));return}
 if(!pad.look||e.pointerId!==pad.look.id)return;
 const d=padDelta(e.clientX-pad.look.x,e.clientY-pad.look.y);pad.look.x=e.clientX;pad.look.y=e.clientY;
 orbit(d.x*1.4,d.y*1.4);
});
for(const ev of ["pointerup","pointercancel"])$("lookZone").addEventListener(ev,e=>{
 lookTouches.delete(e.pointerId);pad.pinch=null;
 // One finger left after a pinch: carry on turning with it.
 const [id,p]=[...lookTouches.entries()][0]||[];pad.look=id!=null?{id,x:p.x,y:p.y}:null;
});
// Zoom buttons: each tap moves the camera about a fifth closer or further.
$("zoomIn").onclick=e=>{e.preventDefault();setZoom(zoom*.8)};
$("zoomOutBtn").onclick=e=>{e.preventDefault();setZoom(zoom*1.25)};
// The ✕ must not reach the arena below it, which would open the full screen again at once.
$("exitFull").addEventListener("click",e=>{e.preventDefault();e.stopPropagation();if(touchFullOn)toggleTouchFull()});
$("pad").addEventListener("click",e=>e.stopPropagation());
// On a phone the button says what it does, and tapping the small arena also opens the full-screen game.
if(touchDevice()){
 document.body.classList.add("touch");
 $("full").textContent="Jogar em tela cheia";
 // "Iniciar treino" on a phone: full screen, then the run starts 1 s later (time to turn the phone).
 $("start").onclick=e=>{e.stopPropagation();$("start").blur();if(!touchFullOn)toggleTouchFull();setTimeout(startRun,1000)};
 $("ready").innerHTML="▶ Toque em <b>Novo</b> para começar<span>Até lá você pode andar, pular e testar os botões.</span>";
 arena.addEventListener("click",e=>{if(!touchFullOn&&!$("pad").contains(e.target))toggleTouchFull()});
}
