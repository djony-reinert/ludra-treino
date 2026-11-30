// Recorder for the docs videos (see tools/video/README.md).
"use strict";
// Offline recorder for the docs videos: drives the game with a virtual clock (30 fps), pilots the
// trainee, composites the WebGL canvas with captions / key or touch hints, and POSTs JPEG frames.
(function(){
const FPS=30,DT=1000/FPS,gt=()=>t;
let V=performance.now(),idx=0,dir="x",W=1280,H=720,view={x:0,y:0,w:1280,h:720},phone=false;
performance.now=()=>V;
window.requestAnimationFrame=()=>0;
const comp=document.createElement("canvas"),g=comp.getContext("2d");
const gl=[...arena.querySelectorAll("canvas")].find(c=>c!==flat&&!c.id);
const hud={caption:"",sub:"",keys:new Set(),touch:null,card:null,cardSub:"",cardFoot:""};
function sizeGame(w,h){
 arena.classList.add("full");arena.style.width=w+"px";arena.style.height=h+"px";arena.style.transform="";
 $("pad").style.display="none";$("overlay").style.display="none";
 dispatchEvent(new Event("resize"));
}
function setup(o){
 dir=o.dir;idx=0;W=o.w;H=o.h;phone=!!o.phone;comp.width=W;comp.height=H;
 view=phone?{x:Math.round(W*.09),y:Math.round(H*.12),w:Math.round(W*.82),h:Math.round(H*.76)}:{x:0,y:0,w:W,h:H};
 sizeGame(view.w,view.h);
}
// ---- drawing helpers ----
function rr(x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function text(s,x,y,size,color,align="center",weight=700){g.font=weight+" "+size+"px Segoe UI, Arial, sans-serif";g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y)}
// A label readable on any floor: dark outline under white text.
function hint(s,x,y,size){g.font="700 "+size+"px Segoe UI, Arial, sans-serif";g.textAlign="center";g.lineJoin="round";g.lineWidth=5;g.strokeStyle="#0b0e14";g.strokeText(s,x,y);g.fillStyle="#ffffff";g.fillText(s,x,y)}
function keycap(label,x,y,on){
 g.font="700 18px Consolas, monospace";const w=Math.max(40,g.measureText(label).width+22);
 rr(x,y,w,38,7);g.fillStyle=on?"#b48cff":"#0f1219d9";g.fill();g.lineWidth=2;g.strokeStyle=on?"#ffffff":"#7c8699";g.stroke();
 text(label,x+w/2,y+26,18,on?"#160c2c":"#eef1f6","center",700);return w;
}
function captionBox(){
 if(!hud.caption)return;
 const y=phone?H-34:H-58;g.font="700 26px Segoe UI, Arial";const w=Math.min(W-60,g.measureText(hud.caption).width+60);
 rr(W/2-w/2,y-38,w,hud.sub?74:52,12);g.fillStyle="#0f1219e6";g.fill();g.strokeStyle="#b48cff";g.lineWidth=2;g.stroke();
 text(hud.caption,W/2,y-4,26,"#ffffff");
 if(hud.sub)text(hud.sub,W/2,y+26,18,"#c9cfdc","center",500);
}
function keysPanel(){
 let x=22;const y=20;
 for(const [k,label] of [["W","W"],["A","A"],["S","S"],["D","D"]]){x+=keycap(label,x,y,hud.keys.has(k))+6}
 x+=12;for(const [k,label] of [["Space","Espaço"],["Shift","Shift"],["Q","Q"],["R","R"]]){x+=keycap(label,x,y,hud.keys.has(k))+8}
}
function touchPanel(){
 const T=hud.touch||{};
 // Joystick ghost on the left, drawn as a generic gesture (not the game's own buttons).
 const jx=view.x+view.w*.16,jy=view.y+view.h*.72;
 g.beginPath();g.arc(jx,jy,58,0,7);g.fillStyle="#ffffff22";g.fill();g.strokeStyle="#ffffffaa";g.lineWidth=3;g.stroke();
 const kx=jx+(T.stick?T.stick.x*44:0),ky=jy+(T.stick?T.stick.y*44:0);
 g.beginPath();g.arc(kx,ky,26,0,7);g.fillStyle=T.stick?"#ffffffee":"#ffffff66";g.fill();
 hint("arraste: andar",jx,jy+92,19);
 // Camera drag on the right.
 const cx=view.x+view.w*.62,cy=view.y+view.h*.5;
 if(T.look){const p=T.look;g.beginPath();g.arc(cx+p*60,cy,22,0,7);g.fillStyle="#9fe8ffcc";g.fill();g.strokeStyle="#ffffff";g.lineWidth=2;g.stroke();
  g.beginPath();g.moveTo(cx-70,cy+40);g.lineTo(cx+70,cy+40);g.strokeStyle="#9fe8ffaa";g.lineWidth=3;g.stroke();hint("arraste: câmera",cx,cy+70,19)}
 // Tap on the right for the actions (jump, dodge, stance).
 const tx=view.x+view.w*.88,ty=view.y+view.h*.76;
 g.beginPath();g.arc(tx,ty,T.tap?34:28,0,7);g.fillStyle=T.tap?"#9fe870dd":"#9fe87055";g.fill();g.strokeStyle="#ffffffaa";g.lineWidth=2;g.stroke();
 hint("toque: pular",tx,ty+58,18);
}
function phoneFrame(){
 const pad=18;rr(view.x-pad,view.y-pad,view.w+2*pad,view.h+2*pad,34);g.fillStyle="#05070b";g.fill();g.strokeStyle="#3a4456";g.lineWidth=3;g.stroke();
 g.beginPath();g.arc(view.x-pad/2,view.y+view.h/2,4,0,7);g.fillStyle="#1d2330";g.fill();
}
function drawCard(){
 const grd=g.createLinearGradient(0,0,W,H);grd.addColorStop(0,"#151a26");grd.addColorStop(1,"#241a3a");g.fillStyle=grd;g.fillRect(0,0,W,H);
 text("AION 2 · ETERNAL LUDRA (NORMAL)",W/2,H*.32,20,"#b48cff","center",700);
 text(hud.card,W/2,H*.45,phone?50:58,"#ffffff","center",800);
 const lines=hud.cardSub.split("\n");lines.forEach((l,i)=>text(l,W/2,H*.56+i*36,26,"#d7dbe6","center",500));
 if(hud.cardFoot)text(hud.cardFoot,W/2,H*.86,22,"#9fe870","center",700);
}
async function shoot(){
 if(hud.card)drawCard();
 else{
  g.fillStyle="#0b0e14";g.fillRect(0,0,W,H);
  if(phone)phoneFrame();
  g.drawImage(gl,view.x,view.y,view.w,view.h);
  if(phone)touchPanel();else keysPanel();
  captionBox();
 }
 const blob=await new Promise(r=>comp.toBlob(r,"image/jpeg",.9));
 idx++;await fetch("/frame?d="+dir+"&i="+String(idx).padStart(5,"0"),{method:"POST",body:blob});
}
// ---- game driving ----
// Keeps the recording going after a mistake, and notes it: the Zikel segment must end with deaths empty.
const deaths=[];
function godMode(){if(status==="failed"){deaths.push({drill:$("drill").value,t:+t.toFixed(2),why:feedback});feedback="";status="play"}
 try{if(stage.id==="board"&&boardHp<40)boardHp=100}catch(e){}}
// Walk towards world point p (stick in the camera's frame); stop when close.
function walkTo(p,tol=8){
 const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy);
 if(d<tol){touchStick=null;return true}
 const wx=dx/d,wy=dy/d;touchStick={x:wx*Math.cos(yaw)-wy*Math.sin(yaw),y:wx*Math.sin(yaw)+wy*Math.cos(yaw)};return false;
}
function pressedKeysFromStick(){
 hud.keys.clear();if(!touchStick)return;
 if(touchStick.y<-.35)hud.keys.add("W");if(touchStick.y>.35)hud.keys.add("S");if(touchStick.x<-.35)hud.keys.add("A");if(touchStick.x>.35)hud.keys.add("D");
}
let flash={};
function press(code,label){control(code);flash[label]=6}
async function run(seconds,before){
 const n=Math.round(seconds*FPS);
 for(let i=0;i<n;i++){
  V+=DT;
  if(before)before(i/FPS);
  frame(V);godMode();
  pressedKeysFromStick();for(const k in flash){if(flash[k]-->0)hud.keys.add(k)}
  if(hud.touch)hud.touch.stick=touchStick&&{...touchStick};
  await shoot();
 }
}
async function card(seconds,title,sub,foot){hud.card=title;hud.cardSub=sub||"";hud.cardFoot=foot||"";for(let i=0;i<seconds*FPS;i++){V+=DT;await shoot()}hud.card=null}
function choose(drill,role){$("drill").value=drill;$("role").value=role;onSetupChange();startRun();touchStick=null;camPrefs.follow=false}

// ---- Segments ----
async function draupnir(){
 choose("wave","Melee");x=640;y=360;facing=Math.PI;yaw=-.5;pitch=.42;zoom=250;
 const jumped=[false,false];
 await run(8.2,t=>{
  const tt=gt();
  hud.caption=tt<horn.hit?"A cabeça desce e o chifre brilha: a chifrada vem na frente dele":tt<paws[0].t-.3?"Saia da frente · agora vêm as patadas":"Cada patada solta uma onda: pule (Espaço)";
  hud.sub="";
  paws.forEach((p,i)=>{if(!jumped[i]&&tt>=p.t&&(tt-p.t)*WAVE.speed>=Math.hypot(x-p.x,y-p.y)-55){jumped[i]=true;press("Space","Space")}});
 });
}
// Zikel done right: wait beside the band, step on once the lightning has struck, and stand where the
// walkway crosses a gap of the pillar wall that sweeps the platform meanwhile (pillars kill on touch).
// For Zikel m the wall crossing is the one of Zikel m-1; its gaps are lines parallel to its travel, so
// the trainee waits and steps onto the walkway along that line and the pillars pass on both sides.
const zikelSpots=[];
function zikelSpotsFor(m){
 if(zikelSpots[m])return zikelSpots[m];
 if(m===0)return zikelSpots[0]={wait:lanePoint(0,-140,95),seat:lanePoint(0,-140,0)};
 const L=laneDir(m),D=zikelWall.dirs[m-1],det=-L.y*D.x+L.x*D.y,lim=zikel.half-50;
 // The point that is `a` across lane m and on the wall's line `s` (s measured as in wallPillars).
 const at=(a,s)=>({x:center.x+(a*D.x-L.x*s)/det,y:center.y+(-L.y*s+D.y*a)/det});
 const inside=p=>Math.abs(p.x-center.x)<=lim&&Math.abs(p.y-center.y)<=lim;
 let best=null;
 for(let k=-6;k<=5;k++)for(const a of [-95,95]){
  const s=zikelPlan.phase[m-1]+zikelWall.gap/2+k*zikelWall.gap,wait=at(a,s),seat=at(0,s);
  if(!inside(wait)||!inside(seat))continue;
  const cost=Math.hypot(wait.x-x,wait.y-y);
  if(!best||cost<best.cost)best={wait,seat,cost};
 }
 return zikelSpots[m]=best;
}
// One step of the Zikel autopilot at game time tt.
function zikelPilot(tt){
 let m=0;while(m<zikel.count-1&&tt>=zikelAt(m)+zikel.burst)m++;
 const spot=zikelSpotsFor(m),s=tt-zikelAt(m);
 walkTo(s<zikel.strike+.05?spot.wait:spot.seat,4);
}
async function zikelSeg(){
 choose("zikel","Ranged");yaw=Math.PI*1.12;pitch=1.15;zoom=510;zikelSpots.length=0;
 const from=deaths.length;
 await run(12.3,()=>{
  const tt=gt();zikelPilot(tt);
  const n=zikelShown().n,since=n<0?-1:tt-zikelAt(n),wall=[0,1,2,3].some(k=>wallTravel(k)>0);
  hud.caption=n<0?"Zikel: uma faixa vai cortar a plataforma":since<zikel.strike?"Faixa laranja: espere ao lado · o raio nela mata":since<zikel.walk?"O raio caiu na faixa":since<zikel.burst?(wall?"Na passarela e no vão do paredão":"Virou passarela: entre antes do estouro"):since<zikel.burst+.6?"Estouro: quem está fora da passarela morre":wall?"Paredão de raios: fique no vão entre dois pilares":"A faixa gira 45° no sentido anti-horário";
  hud.sub=wall?"encostar num pilar mata · a postura (Q) bloqueia":"";
 });
 hud.sub="";
 if(deaths.length>from)console.warn("zikelSeg morreu",deaths.slice(from));
}
async function rewindSeg(){
 hud.caption="Errou? Segure R para voltar no tempo";hud.sub="e tente de novo a partir do erro";
 touchStick=null;keys.add("KeyR");
 await run(2.6,()=>{hud.keys.add("R")});
 keys.delete("KeyR");hud.sub="";
 await run(.8,()=>{hud.caption="…e continue de onde quiser"});
}
// Urugugu done right: the orbs fall onto hurricane lanes, so wait between two lanes beside your orb
// while the hurricanes pass, then fetch the orb and jump to catch it before it lands.
async function urugugu(){
 choose("combo","Ranged");yaw=Math.PI*.15;pitch=.62;zoom=330;
 await run(7.5,()=>{
  const tt=gt(),q=rounds[0],R=plan.rounds[0],o=R.orbs[R.free],calm=tt>=q.impact+windGone;
  if(took[0])touchStick=null;
  else if(!calm){const a=R.angle+windSpacing/2+Math.floor((angleTo(o)-R.angle)/windSpacing)*windSpacing;walkTo(point(a,orbRing),6)}
  else{walkTo(o,20);if(orbAltitude(roundOrb(0,R.free))<70&&height()===0)press("Space","Space")}
  hud.caption=tt<q.orb?"Urugugu: bolas caem do céu":tt<q.warning?"Cada bola cai em cima de uma faixa de furacão":!calm?"Setores laranja: pare entre duas faixas":!took[0]?"Furacões passaram: pegue a sua bola azul no ar":"Bola azul pega";
 });
}
async function boardSeg(){
 choose("board","Melee");yaw=Math.PI*.1;pitch=1.0;zoom=470;
 await run(7.5,()=>{
  const tt=gt(),P=boardPlan,k=waves.findIndex(w=>tt<w.lock);
  const target=k>=0&&P.cells[k]!=null?cellCenter(P.cells[k]):{x:center.x-boardHalf-60,y:center.y};
  walkTo(target,10);
  hud.caption=tt<waves[0].start?"Tabuleiro: cada um revela casas com o seu círculo":"Leve o círculo até a casa e saia antes do raio";
 });
}

// Segments one at a time (a long single run can lose the page).
window.REC={deaths,setup,card,run,draupnir,zikelSeg,rewindSeg,urugugu,boardSeg,hud,choose,walkTo,get idx(){return idx}};
// ---- The two videos ----
window.recordDesktop=async function(){
 setup({dir:"desktop",w:1280,h:720});
 await card(3.2,"Treino de Ludra","Treine as mecânicas do Ludra no navegador\nescolha a sua classe, escolha a mecânica e jogue");
 await draupnir();
 await zikelSeg();
 await rewindSeg();
 await urugugu();
 await boardSeg();
 hud.caption="";
 await card(3.6,"Bons treinos!","Teclado: WASD andar · Espaço pular (de novo no ar: planar)\nShift esquivar · Q postura · R segurar: voltar no tempo","ludra-treino.vercel.app · github.com/djony-reinert/ludra-treino");
 return idx;
};
window.recordMobile=async function(){
 setup({dir:"mobile",w:1280,h:720,phone:true});
 hud.touch={};
 await card(3.4,"No celular","Abra o jogo em tela cheia: ele fica deitado\n(gire o celular na horizontal)");
 // The same Zikel autopilot as the desktop video: the pillar wall passes while the camera turns.
 choose("zikel","Ranged");yaw=Math.PI*1.05;pitch=.9;zoom=380;zikelSpots.length=0;
 await run(6,()=>{
  zikelPilot(gt());
  hud.caption="Dedo esquerdo: arraste para andar";hud.sub="";hud.touch.look=null;hud.touch.tap=false;
 });
 await run(3.5,t=>{
  zikelPilot(gt());
  hud.caption="Dedo direito: arraste para girar a câmera";hud.sub=[0,1,2,3].some(k=>wallTravel(k)>0)?"pilar de raio mata · fique no vão":"";
  const p=Math.sin(t*1.8);hud.touch.look=p;orbit(Math.cos(t*1.8)*6,0);
 });
 touchStick=null;hud.sub="";
 hud.touch.look=null;
 choose("wave","Melee");x=640;y=360;facing=Math.PI;yaw=-.5;pitch=.42;zoom=250;
 const jumped=[false,false];
 await run(8,()=>{
  const tt=gt();hud.touch.tap=false;
  hud.caption=tt<paws[0].t-.3?"Botões à direita: pular, esquivar, postura":"Toque para pular cada onda";
  paws.forEach((p,i)=>{if(!jumped[i]&&tt>=p.t&&(tt-p.t)*WAVE.speed>=Math.hypot(x-p.x,y-p.y)-55){jumped[i]=true;control("Space");hud.touch.tapUntil=tt+.35}});
  hud.touch.tap=tt<(hud.touch.tapUntil||0);
 });
 hud.caption="";
 await card(3.4,"Bons treinos!","Dois dedos no lado direito: zoom\nTudo o que é aleatório muda a cada tentativa","ludra-treino.vercel.app");
 return idx;
};
})();
