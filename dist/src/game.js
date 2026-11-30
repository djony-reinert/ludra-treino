"use strict";
// ---- The engine: the trainee (input, movement, jump, glide, dodge, stance), the run clock, rewind,
// the HUD and the top-down fallback view. The rules of each fight phase live in src/stages/*.js. ----
const keys=new Set();
const jumpDuration=.82;
// Run status: "ready" (before the start: keys work, no mechanic runs), "play", "failed", "won".
let status="ready";
let x,y,t,jumpAt,last,feedback,glideAt=null,glideH=0,glideV=0;
// Before the start the player can already move, jump, glide, dodge or sprint and use the stance to try
// the keys. The clock then runs far below zero, so no mechanic is due yet; starting sets it back to 0.
const idleT0=-1e5;
// Gliding (user, 2026-11-30): as in Aion 2, pressing Space again while in the air opens the wings and
// the character sinks slowly, so two waves that come close together can be crossed in one go.
// Clip 01-15-07 (every frame read): the height gauge appears at 1.8 m and reaches 0.0 m 0.84 s later;
// it falls slowly at first and faster towards the end, never rising or hovering. Total time in the air
// about 1.1 s. So opening the wings stops any rise and the character then sinks, speeding up towards a
// steady rate. While gliding the character also moves forward a little faster than running.
const glide={sink:1.4,drag:4,minAir:.12,boost:1.35};
function glideHeight(){const u=t-glideAt;return glideH-glide.sink*u+(glideV+glide.sink)*(1-Math.exp(-glide.drag*u))/glide.drag}
function gliding(){return glideAt!=null&&glideHeight()>0}
function height(){const u=(t-jumpAt)/jumpDuration,jump=u>=0&&u<=1?4*u*(1-u):0;return glideAt!=null?Math.max(0,glideHeight()):jump}
const retryHint=" Segure R para voltar no tempo ou N para recomeçar.";
// Rewind: one snapshot per rendered frame while playing; holding R pops them back.
const timeline=[],rewindSpeed=2;
// P freezes the run in every mode (the camera still moves, for screenshots); R still rewinds while paused.
let paused=false;
const stances={Melee:"Evasion Stance",Templar:"Shield of Protection",Gladiador:"Focused Block",Healer:"Sem postura",Ranged:"Sem postura"};
let guardUntil,guardRecharge,dashUntil,dodgeUntil,dashReady,dashX,dashY,facing,sprint,sprintAt;
// Movement speeds. In combat everyone runs at 155 (all mode timings were tuned to it). Out of combat
// (user: during Zikel, when Ludra cannot be hit) the character jogs and Shift switches to a sprint.
// User, 2026-11-30: combat run and jog both 155, Shift sprint 210 (the clip ratios read by Codex,
// jog 163 and sprint 260, felt too fast). A 0.3 s lunge when the sprint starts; it ends when the
// character stops.
const pace={combat:155,jog:155,sprint:210,lunge:.3};
function outOfCombat(){return stage.outOfCombat()}
function trainHp(){return status==="failed"?0:stage.hp()}
// Where the trainee may walk: the arena plus a margin (the Draupnir drill keeps you nearer Ludra).
const roomBounds={x:[-100,1100],y:[-420,780]};
// The phone joystick (src/touch.js) sets touchStick to {x, y} (right and down positive) while held.
let touchStick=null;
function direction(){
 let side=Number(keys.has("KeyD"))-Number(keys.has("KeyA"));
 let forward=Number(keys.has("KeyS"))-Number(keys.has("KeyW"));
 if(touchStick&&Math.hypot(touchStick.x,touchStick.y)>.25){side=touchStick.x;forward=touchStick.y}
 const angle=view3D?yaw:0;
 return [side*Math.cos(angle)+forward*Math.sin(angle),forward*Math.cos(angle)-side*Math.sin(angle)];
}
function release(code){keys.delete(code)}
function skillStatus(){
 const stance=stances[$("role").value];
 const pending=guardRecharge.filter(ready=>ready>t).sort((a,b)=>a-b);
 const timers=pending.map(ready=>Math.ceil(ready-t)+" s").join(" / ");
 const text=(hasGuard()?stance+" · Q "+(2-pending.length)+"/2"+(timers?" · recarga "+timers:""):stance+" (sem Q)")+
 (t<guardUntil?" · ativa "+(guardUntil-t).toFixed(1)+" s":"")+"   |   Shift "+(outOfCombat()?(sprint?"correndo (fora de combate)":"corrida (fora de combate)"):t<dashReady?"em recarga":"disponível");
 if($("skill").textContent!==text)$("skill").textContent=text;
}
function reset(play){
 paused=false;timeline.length=0;tip="";
 resetStage();
 // Where the trainee starts follows the role (startsInFront, ui.js) unless the stage places them.
 const rear=!startsInFront(),start=stage.start(rear);
 x=530;y=rear?5:338;facing=rear?0:Math.PI;
 if(start)({x,y,facing}=start);
 guardRecharge=[0,0];guardUntil=dashUntil=dodgeUntil=dashReady=0;sprint=false;sprintAt=-9;dashX=dashY=0;t=0;jumpAt=-10;glideAt=null;glideH=0;glideV=0;status=play?"play":"ready";feedback="";
 if(!play){t=idleT0;jumpAt=guardUntil=dashUntil=dodgeUntil=dashReady=sprintAt=idleT0-10;guardRecharge=[idleT0-10,idleT0-10]}
 $("start").textContent=play?"Recomeçar":"Iniciar treino";
 $("score").textContent=stage.score();showClock();
 let intro=stage.intro();
 if(tornadoDrillOn())intro+=twPlan.solo?" Tornados: cada um por si, desvie do seu com Shift"+(hasGuard()?" e Q.":"."):twPlan.ranged?" Tornados: puxe pelo menos 2 de base AMARELA (estão nos melees) passando por eles com Shift; depois mantenha os seus (base rosa) fora dos círculos vermelhos dos melees.":" Tornados: desvie por pelo menos 7 s até um ranged levar embora.";
 $("msg").textContent=intro;
}
function control(code){
 if(code==="KeyN"){paused=false;reset(true);return}
 if(code==="KeyP"){paused=!paused;return}
 if((status==="play"||status==="ready") && !feedback){
  if(code==="KeyQ" && t>=guardUntil && hasGuard()){
   const charge=guardRecharge.findIndex(ready=>ready<=t);
   if(charge>=0){guardUntil=t+3;guardRecharge[charge]=t+20}
  }
  // Out of combat Shift is the sprint (on, or off again), not the dodge.
  if(code.startsWith("Shift")&&outOfCombat()){sprint=!sprint;if(sprint)sprintAt=t;return}
  if(code.startsWith("Shift"))guardUntil=t;
  if(code.startsWith("Shift") && t>=dashReady){
   let [dx,dy]=direction();
   if(!dx&&!dy){const a=view3D?yaw:0;dx=-Math.sin(a);dy=-Math.cos(a)}
   const length=Math.hypot(dx,dy);
   dashX=dx/length;dashY=dy/length;dashUntil=t+.2;dodgeUntil=t+.34;dashReady=t+.7;guardUntil=t;
  }
  if(code==="Space"){
   if(t-jumpAt>=jumpDuration&&!gliding())jumpAt=t;
   else if(glideAt==null&&height()>0&&t-jumpAt>=glide.minAir){const u=(t-jumpAt)/jumpDuration;glideH=height();glideV=Math.min(0,u<=1?(4-8*u)/jumpDuration:0);glideAt=t}
  }
 }
}
function step(dt){
 if(status!=="play"&&status!=="ready")return;
 let [dx,dy]=direction();
 const dashing=t<dashUntil;
 if(dashing){dx=dashX;dy=dashY}
 const calm=outOfCombat();
 if(!calm||(!dx&&!dy&&!dashing))sprint=false;
 const speed=(dashing?380:calm?(sprint?pace.sprint:pace.jog):pace.combat)*(gliding()?glide.boost:1)*dt/(Math.hypot(dx,dy)||1);
 if(dx||dy)facing=Math.atan2(dx,dy);
 const room=stage.bounds||roomBounds;
 x=Math.max(room.x[0],Math.min(room.x[1],x+dx*speed));y=Math.max(room.y[0],Math.min(room.y[1],y+dy*speed));
 t+=dt;
 if(glideAt!=null&&!gliding()&&t-jumpAt>=jumpDuration)glideAt=null;
 if(status==="ready")return;
 stepTornadoDrill();
 stage.step();
 checkWaves();
 if(feedback&&height()===0){status="failed";$("msg").textContent=feedback+retryHint;$("start").textContent="Repetir treino"}
}
// Ludra's life bar runs down over the length of the run.
// The clock over the arena: every mechanic lasts a fixed time (stage.end()); survive until it runs out.
// Before the start it shows the whole duration; once the run is won it says so.
let clockShown="";
function showClock(){
 const end=stage.end(),left=status==="ready"?end:Math.max(0,end-t),text=status==="won"?"Concluído":left.toFixed(1).replace(".",",")+" s";
 if(text!==clockShown){clockShown=text;$("clock").textContent=text;$("bar").style.width=(100*left/end).toFixed(1)+"%"}
}
function snapshot(){
 return {x,y,t,jumpAt,glideAt,glideH,glideV,status,feedback,guardUntil,guardRecharge:[...guardRecharge],dashUntil,dodgeUntil,dashReady,dashX,dashY,facing,sprint,sprintAt,tip,
  stage:saveStage(),score:$("score").textContent,msg:$("msg").textContent,start:$("start").textContent};
}
function restore(s){
 ({x,y,t,jumpAt,glideAt,glideH,glideV,status,feedback,guardUntil,dashUntil,dodgeUntil,dashReady,dashX,dashY,facing,sprint,sprintAt,tip}=s);
 guardRecharge=[...s.guardRecharge];loadStage(s.stage);
 $("score").textContent=s.score;$("msg").textContent=s.msg;$("start").textContent=s.start;showClock();
}
function rewind(elapsed){
 const target=t-elapsed*rewindSpeed;
 while(timeline.length>1&&timeline[timeline.length-1].t>target)timeline.pop();
 restore(timeline[timeline.length-1]);
}

// Follow camera (camPrefs.follow): while the character walks, the camera swings round behind it, faster
// the more sideways the walk; walking back towards the camera does not turn it (no spinning).
function followCamera(dt){
 if(!camPrefs.follow||!view3D||(status!=="play"&&status!=="ready"))return;
 let [dx,dy]=direction();
 if(!dx&&!dy)return;
 const back=facing+Math.PI,diff=angleDiff(back,yaw);
 if(Math.abs(diff)>2.4)return;                       // mostly walking at the camera
 yaw+=diff*Math.min(1,dt*2.2);
}
// ---- Top-down 2D view (only when WebGL is unavailable). ----
function drawDragon2D(){
 // Ludra where the stage puts him (middle, a corner, or the edge), lifted by his flight.
 const lift=stage.pose().paws||pawLift(),spot=stage.spot();
 ctx.save();ctx.translate(spot.x,sy(spot.y+25)-stage.flight());
 ellipse(0,3,123,42,"#29263b33");
 for(const side of [-1,1]){
  ctx.save();ctx.scale(side,1);
  polygon([[15,-46],[85,-102],[213,-145],[184,-83],[205,-59],[139,-58],[109,-24],[68,-28],[34,8]],"#363047","#252337");
  polygon([[26,-40],[85,-97],[199,-138],[135,-65]],"#745394");
  polygon([[85,-97],[184,-83],[139,-58]],"#513f6d");polygon([[85,-97],[109,-24],[68,-28]],"#62497c");
  ctx.restore()
 }
 polygon([[-21,-37],[-24,-94],[5,-132],[44,-142],[15,-124],[-3,-93],[22,-41]],"#494253");
 polygon([[-27,-63],[0,-87],[28,-56],[34,-9],[13,25],[-14,25],[-36,-11]],"#474054","#262434");
 polygon([[-24,-51],[0,-77],[2,-5],[-14,8]],"#685c79");
 for(const leg of [0,1]){
  const side=leg?1:-1,up=lift[leg]*28;
  ctx.save();ctx.scale(side,1);
  polygon([[19,-38],[46,-30-up*.4],[69,-1-up],[84,18-up],[80,29-up],[63,24-up],[52,4-up],[24,-4]],"#494052","#2e2937");
  for(const k of [0,1,2])polygon([[61+k*7,17-up],[67+k*7,16-up],[68+k*8,32-up]],"#d4c1ac");
  ctx.restore()
 }
 polygon([[-24,-19],[-40,-40],[-34,-7],[-20,10],[-12,32],[0,44],[14,33],[24,8],[36,-7],[39,-39],[21,-19],[0,-28]],"#494052","#292434");
 polygon([[-14,6],[-4,13],[-15,11]],"#e6a4ff");polygon([[14,6],[4,13],[15,11]],"#e6a4ff");ctx.restore();
}
// What every stage shares, drawn from the lists the stage returns.
function drawShared2D(){
 for(const s of slamsNow()){
  const u=slamWarning(s),wx=s.warnX??s.x,wy=s.warnY??s.y;
  if(u>=0){
   const r=SLAM_WARN.radius,inner=r*(.05+.95*u),half=(rad,fill)=>{ctx.beginPath();ctx.moveTo(wx-rad,sy(wy));ctx.ellipse(wx,sy(wy),rad,rad*.7,0,Math.PI,2*Math.PI);ctx.closePath();ctx.fillStyle=fill;ctx.fill()};
   half(r,"#ff8a1e2e");half(inner,"#ff8a1e6b");
   ctx.beginPath();ctx.ellipse(wx,sy(wy),r,r*.7,0,Math.PI,2*Math.PI);ctx.strokeStyle="#ff8a1e";ctx.lineWidth=3;ctx.stroke();
  }
  const r=waveRadius(s);
  if(!s.wave||t<s.at||r>=WAVE.maxRadius)continue;
  ellipse(s.x,sy(s.y),Math.max(.1,r),Math.max(.1,r*.7),null,"#7832ae",8);
  if(r>5)ellipse(s.x,sy(s.y),r-4,(r-4)*.7,null,"#edceff",2);
  if(t-s.at<.28)ellipse(s.x,sy(s.y),18,12,"#deb0ff","#872fbd",3);
 }
 for(const o of stage.orbs())ring2D(o.x,o.y,o.radius,o.red?"#b0103f":"#007aae",o.red?"#ff2a6d88":"#48b9ff66");
 for(const [p,q,own] of stage.links()){ctx.beginPath();ctx.moveTo(p.x,sy(p.y));ctx.lineTo(q.x,sy(q.y));ctx.strokeStyle=own?"#ffffff":"#d9a8ff";ctx.lineWidth=own?5:3;ctx.stroke()}
 for(const p of [...stage.people(),...tornadoPeople()]){
  const c=p.team&&!p.dead?TEAM_HEX[p.team]:null;
  ring2D(p.x,p.y,9,p.dead?"#555a66":c||(p.helper?"#2f7a4a":"#3d4f8a"),p.dead?"#8a8f99":c?c+"aa":p.helper?"#7fe0a0":"#7f9be6");
 }
 const mine=stage.myColor();
 if(mine)ring2D(x,y,26,TEAM_HEX[mine]);
}
function draw2D(){
 ctx.fillStyle="#d9dfe4";ctx.fillRect(0,0,1000,540);
 const scale=stage.flatScale??.64;
 ctx.save();if(scale!==1){ctx.translate(180,110);ctx.scale(scale,scale)}
 ctx.strokeStyle="#c4ccd3";ctx.lineWidth=1;
 for(let i=-550;i<1600;i+=78){for(const k of [-1,1]){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i+k*540,540);ctx.stroke()}}
 if(stage.arena==="edge"){const h=stage.half;polygon([[center.x-h,sy(center.y-h)],[center.x+h,sy(center.y-h)],[center.x+h,sy(center.y+h)],[center.x-h,sy(center.y+h)]],"#0b1030dd","#c24dff")}
 else for(const [angle,color] of [[0,"#c7eeff"],[Math.PI,"#ffcb44"]]){
  ctx.beginPath();ctx.ellipse(500,sy(180),107,75,0,angle+.035,angle+Math.PI-.035);ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke();
 }
 stage.flat();drawShared2D();drawTornadoDrillFlat();drawDragon2D();
 // The trainee, with a life bar.
 const z=height()*49,py=sy(y);
 ellipse(x,py,12,5,"#15202c55");ellipse(x,py-8-z,8,10,"#21614d","#123c34",2);ellipse(x,py-20-z,6,6,"#befa91","#224d40",2);
 label2D("VOCÊ · "+roleInfo().tag,x,y-(31+z)/.7,"#153f35");
 const life=trainHp(),left=x-17,top=py-52-34*height();
 ctx.fillStyle="#1b1f2a";ctx.fillRect(left-1,top-1,36,6);
 ctx.fillStyle=life>50?"#3fd26b":life>25?"#f0b429":"#e5484d";ctx.fillRect(left,top,34*life/100,4);
 ctx.restore();
}

// ---- The verdict in the middle of the arena: why the run ended, a tip for the trainee's role and the keys. ----
const roleNames={tank:"Templar",glad:"Gladiador",healer:"Healer",ranged:"Ranged DPS",melee:"Melee DPS"};
// A tip for the failure just reported, chosen by what the message is about and by the role.
function verdictTip(why){
 const role=roleKind(),has=word=>why.includes(word),orbRole=role==="healer"||role==="ranged";
 if(has("bola vermelha"))return role==="glad"||role==="tank"?"A vermelha é tarefa sua quando cai perto de você: ative a postura (Q) um instante ANTES de encostar e só então entre nela. Sem bloqueio é wipe.":"A vermelha nunca é do seu papel: quem bloqueia pega. Passe longe dela, principalmente enquanto está no ar.";
 if(has("bola azul")||has("bola do fundo"))return orbRole?"Como "+roleNames[role]+", buscar a bola azul é tarefa sua. Vá cedo para o anel azul no chão, espere a bola descer e pule quando ela estiver baixa.":"Fique de olho no anel azul no chão: a bola cai devagar e só dá para pegar no fim da queda, pulando.";
 if(has("tornado")&&has("Ranged"))return "Como "+roleNames[role]+", você puxa os tornados sem postura: passe pelo tornado que segue um melee esquivando (Shift) bem no toque, assim ele passa a te seguir sem tirar vida. Depois corra por fora, longe do Ludra, e esquive quando ele te alcançar.";
 if(has("tornado"))return "Tornado segue quem encosta nele e é um pouco mais rápido que você. Continue andando e use "+defWord()+" quando ele te alcançar.";
 if(has("onda")||has("anel")||has("Draupnir"))return "Não se esqueça de pular: onda de patada só se evita no ar, bloqueio e esquiva não servem. A pata sobe 0,7 s antes; pule quando a borda da onda estiver chegando em você.";
 if(has("chifrada"))return "Quando o chifre brilha e a cabeça desce, saia da frente do Ludra: a chifrada e os espinhos pegam só na frente dele.";
 if(has("furacão"))return "Na hora do aviso laranja, memorize os setores e pare ENTRE dois deles, longe do Ludra: perto dele as faixas se cruzam.";
 if(has("baforada")&&has("aliados"))return "Com o olhinho, você decide para onde o Ludra vira: fique do lado mais vazio até a mira travar e só depois saia do cone.";
 if(has("baforada")&&has("tabuleiro"))return "A baforada do tabuleiro corta de quina a quina. Olhe em que quina o Ludra pousou e saia da diagonal assim que a faixa laranja piscar.";
 if(has("baforada"))return "Quando a mira trava, o cone não muda mais: ande para o lado até sair dele antes do sopro.";
 if(has("explosão final"))return "A explosão final cobre o centro: saia do círculo assim que a borda abrir ou use "+defWord()+" na hora do golpe.";
 if(has("raio de um aliado"))return "No raio rápido cada jogador larga uma marca no chão. Afaste-se dos outros antes de as marcas travarem para não ficar dentro da marca de ninguém.";
 if(has("raio rápido")||has("borda violeta"))return "Fique dentro da borda até ela abrir e, no raio rápido, largue a marca no chão e saia de cima dela.";
 if(has("cruz"))return "A cruz segue a frente, as costas e os lados do Ludra. O lugar seguro são as diagonais dele.";
 if(has("casa azul")||has("quadrado azul"))return "A casa azul é a única que salva no fim. Assim que ela aparecer, dê a volta por fora do tabuleiro e entre nela antes da barra do Ludra acabar.";
 if(has("casas vermelhas"))return "Casa revelada que não é a azul queima. Não atravesse o tabuleiro: contorne por fora.";
 if(has("círculos")&&has("raios"))return "O círculo te segue enchendo e solta de você perto do fim. Leve-o até a casa certa, e quando ele soltar saia de cima antes do raio.";
 if(has("passarela")||has("faixa do Zikel")||has("raio do Zikel")||has("faixa com você"))return "Não se desespere, a ordem é sempre a mesma: a faixa laranja pisca (não pise), o raio cai nela, ela vira passarela (entre), a plataforma inteira estoura, e então a faixa gira no sentido anti-horário. Veja a animação abaixo.";
 if(has("pilares"))return "O paredão de raios sempre vem de um lado conhecido: passe pelo VÃO entre dois pilares ou use "+defWord()+". A ordem dos lados está na animação abaixo.";
 if(has("link")||has("cor oposta"))return "Azul e vermelho perto um do outro criam o link e ele dá dano por tick. Decore de que lado fica a sua cor e nunca cruze pelo meio do outro grupo.";
 if(has("fatia")||has("círculo laranja"))return "Laranja no chão é raio daqui a 2 s. Na pizza, o seguro é a fresta entre as duas fatias ou o flanco livre; a segunda pizza é a primeira espelhada.";
 if(has("cedo demais"))return "A proteção do círculo dura pouco. Espere AO LADO do seu círculo e só entre quando a barra Ure's Area estiver em 1 a 1,5 s.";
 if(has("rajada")||has("proteção"))return "Ache um círculo da SUA cor que esteja sem ninguém ao lado"+(orbRole?" (para ranged, os mais afastados do Ludra)":" (para melee, os mais perto do Ludra)")+", espere do lado de fora e entre quando faltar cerca de 1 s.";
 if(has("marcas laranja"))return "As marcas laranja viram círculos com um raio. Não fique em cima de nenhuma enquanto elas se formam.";
 if(has("laser"))return "Quando o Ludra sobe e vira para uma ponta, o laser vai varrer daquele lado até passar um pouco do meio. Corra para o lado oposto e fique bem longe do meio. Não bloqueia.";
 if(has("foice"))return "Quando ele balança a cabeça, as faixas laranja enchem em menos de meio segundo."+(orbRole?" Ranged: fique sempre em movimento.":" Melee: use a postura (Q) na hora do golpe.")+" Saia de uma olhando onde está a outra.";
 return "Volte um pouco no tempo e observe o aviso que aparece antes do golpe.";
}
let verdictShown="";
function updateVerdict(){
 const box=$("verdict"),over=status==="failed",won=status==="won";
 if(!over&&!won){if(verdictShown){verdictShown="";box.classList.toggle("on",false)}return}
 const why=over?feedback:"",key=status+"|"+why+"|"+$("role").value;
 if(key!==verdictShown){
  verdictShown=key;box.classList.toggle("on",true);box.classList.toggle("win",won);
  $("verdictTitle").textContent=over?"Você morreu":"Mecânica concluída!";
  $("verdictWhy").textContent=over?why:"Você passou por tudo como "+roleNames[roleKind()]+".";
  $("verdictTip").textContent=over?"Dica ("+roleNames[roleKind()]+"): "+verdictTip(why):"Repita algumas vezes: as posições e os lados mudam a cada tentativa.";
  $("verdictKeys").innerHTML=over?"Segure <b>R</b> para voltar no tempo e tentar de novo do ponto do erro · <b>N</b> recomeça do início":"<b>N</b> joga de novo · <b>R</b> volta no tempo para rever";
 }
 // The Zikel order, animated, whenever a Zikel band or pillar wall was the problem.
 const guide=over&&stage.id==="zikel"&&/Zikel|passarela|pilares|faixa/.test(why);
 $("guides").classList.toggle("on",guide);$("guideText").classList.toggle("on",guide);
 if(guide&&$("guide").getContext){
  drawZikelGuide($("guide").getContext("2d"),performance.now()/1000,$("guideText"));
  drawZikelGuide($("guide2").getContext("2d"),performance.now()/1000,null,true);
 }
}
// Boss cast bar, only where the game shows one (a stage's cast()).
function updateCast(){
 const cast=status==="play"&&stage.cast?stage.cast():null,bar=$("cast");
 bar.classList.toggle("on",!!cast);if(!cast)return;
 $("castName").textContent=cast.name;
 $("castFill").style.width=(100*(1-cast.left/cast.total)).toFixed(1)+"%";
 $("castLeft").textContent=cast.left.toFixed(1);
}
function overlay(){
 const full=document.fullscreenElement===arena;if(!full)return;
 const text=["Sobreviva · "+clockShown+"   ·   "+$("score").textContent,$("msg").textContent,$("skill").textContent].join("\n");
 if($("overlay").textContent!==text)$("overlay").textContent=text;
}
function frame(now){const elapsed=last==null?0:Math.min((now-last)/1000,.1);last=now;
 const rewinding=keys.has("KeyR")&&timeline.length>0;$("rw").classList.toggle("on",rewinding);
 $("pause").classList.toggle("on",paused&&!rewinding);$("ready").classList.toggle("on",status==="ready");
 if(rewinding)rewind(elapsed);
 else if(!paused){
  const steps=Math.ceil(elapsed*120);for(let i=0;i<steps;i++)step(elapsed/steps);
  if(status==="play"&&(!timeline.length||timeline[timeline.length-1].t<t)){timeline.push(snapshot());if(timeline.length>16000)timeline.splice(0,4000)}
 }
 if(!paused)followCamera(elapsed);
 skillStatus();showClock();overlay();if(view3D)draw3D();else draw2D();updateCast();updateVerdict();requestAnimationFrame(frame)}

// ---- Input ----
arena.addEventListener("pointerdown",e=>{if(e.button===0 && e.pointerType==="mouse")guardUntil=t});
$("full").onclick=()=>{toggleFullscreen();$("full").blur()};
// Start (or restart) the run; from the ready state the trainee keeps the spot they walked to.
function startRun(){const pos=[x,y],ready=status==="ready";reset(true);if(ready)[x,y]=pos}
$("start").onclick=()=>{startRun();$("start").blur()};
window.onkeydown=e=>{if(e.target.tagName==="SELECT"||e.target.tagName==="INPUT"&&e.target.type!=="radio"||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==="KeyF"){e.preventDefault();if(!e.repeat)toggleFullscreen();return}
 if(e.code==="KeyP"){e.preventDefault();if(!e.repeat)paused=!paused;return}
 if(["ShiftLeft","ShiftRight","KeyQ","Space","KeyW","KeyA","KeyS","KeyD","KeyR","KeyN"].includes(e.code)){
  if(e.code==="Space" && document.activeElement===$("start") && status!=="play")return;
  e.preventDefault();keys.add(e.code);if(!e.repeat)control(e.code);
 }
};
window.onkeyup=e=>release(e.code);
window.onblur=()=>{keys.clear();last=null};
document.addEventListener("visibilitychange",()=>{last=null;keys.clear()});
for(const b of document.querySelectorAll("[data-key]")){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);control(b.dataset.key)};
 b.onlostpointercapture=()=>release(b.dataset.key);
}
// The setup panel (src/ui.js) calls this whenever the drill or the role changes.
function onSetupChange(){yaw=startsInFront()?0:Math.PI;reset(false)}

yaw=startsInFront()?0:Math.PI;
try{draw3D=makeScene();view3D=true;flat.style.display="none"}
catch(error){console.warn("WebGL indisponível. Exibindo arena simplificada.",error)}
reset(false);requestAnimationFrame(frame);
