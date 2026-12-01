"use strict";
// ---- The setup panel: the trainee's role (first) and the drill cards (built from DRILLS). ----
// The chosen values live in two hidden inputs (#role, #drill) that the rest of the code reads;
// changing either calls onSetupChange() (game.js). The last choice is remembered per browser.
// Drills that share a `card` show as one card; their `variant` names show as buttons above the arena.
// Where the trainee starts follows the role (user): Gladiador and Templar in front of Ludra, the
// others behind him.
const GROUPS=[
 {name:"Ludra no meio",hint:"começo da luta"},
 {name:"Tabuleiro",hint:"primeiro tabuleiro"},
 {name:"Ludra na borda",hint:"Zikel e cores"},
 {name:"Segundo tabuleiro",hint:"mais bolas e ondas"},
 {name:"Pouca vida",hint:"fim da luta"}
];
const ROLES=[
 {id:"Ranged",name:"Ranged DPS",tag:"RANGED",info:"Pega as bolas azuis e puxa os tornados dos melees. Sem postura (Q): sobrevive correndo e com a esquiva perfeita. Começa nas costas do Ludra."},
 {id:"Healer",name:"Healer",tag:"HEALER",info:"Pega bolas azuis (no primeiro tabuleiro, as das laterais). Sem postura (Q). Começa nas costas do Ludra."},
 {id:"Melee",name:"Melee DPS",tag:"MELEE",info:"Fica batendo no Ludra e não busca bola (no Hard, pega a bola vermelha da cauda no Urugugu, bloqueando). Tem postura (Q) com 2 cargas. Começa nas costas do Ludra."},
 {id:"Gladiador",name:"Gladiador",tag:"GLADIADOR",info:"Melee com bloqueio: pega a bola vermelha, bloqueando, quando o Ludra está no meio (Urugugu). Começa na frente do Ludra."},
 {id:"Templar",name:"Templar",tag:"TEMPLAR",info:"O tank: segura o Ludra pela frente e pega a bola vermelha, bloqueando, quando ele está na borda (depois do Zikel)."}
];
function roleInfo(){return ROLES.find(r=>r.id===$("role").value)||ROLES[0]}
// Ludra Normal or Hard (isHard in core.js). A drill whose stage changes in Hard says how in `hard`.
const MODES=[{id:"normal",name:"Normal"},{id:"hard",name:"Hard"}];
// Tanks (Templar and Gladiador) face Ludra from the front; everyone else starts behind him.
function startsInFront(){const k=roleKind();return k==="tank"||k==="glad"}
// The choice is kept in two places (user, 2026-11-30: F5 must keep what you were playing): the address
// (?treino=zikel2&classe=Templar, so a link opens that drill and Back returns to the previous one) and
// the browser's storage (so opening the plain address again starts where you left off).
// v2: choices saved before Zikel became the default (2026-11-30) are ignored, so everyone starts there once.
const setupKey="ludra.setup.v2";
function cardOf(d){return d.card||d.id}
function el(tag,attrs={},...kids){
 const e=document.createElement(tag);
 for(const [k,v] of Object.entries(attrs)){if(k==="class")e.className=v;else if(k.startsWith("on"))e[k]=v;else e.setAttribute(k,v)}
 e.append(...kids);return e;
}
function saveSetup(push){
 const drill=$("drill").value,role=$("role").value,mode=$("mode").value;
 try{localStorage.setItem(setupKey,JSON.stringify({drill,role,mode}))}catch(e){}
 try{
  const url=new URL(location.href);url.searchParams.set("treino",drill);url.searchParams.set("classe",role);
  if(mode==="hard")url.searchParams.set("modo","hard");else url.searchParams.delete("modo");
  if(url.href!==location.href)history[push?"pushState":"replaceState"]({drill,role,mode},"",url.href);
 }catch(e){}
}
function chooseSetup(field,value){
 if($(field).value===value)return;
 $(field).value=value;saveSetup(true);
 renderSetup();onSetupChange();
}
// Read a choice: the address first, then the browser's storage. Unknown values are ignored.
function loadSetup(){
 let saved={};
 try{saved=JSON.parse(localStorage.getItem(setupKey)||"{}")||{}}catch(e){}
 let query=null;try{query=new URL(location.href).searchParams}catch(e){}
 const drill=query?.get("treino")||saved.drill,role=query?.get("classe")||saved.role;
 // A link without ?modo opens Normal, unless it is the plain address (then the saved choice counts).
 const mode=query?.get("modo")||(query?.get("treino")?"normal":saved.mode);
 if(DRILLS.some(d=>d.id===drill))$("drill").value=drill;
 if(ROLES.some(r=>r.id===role))$("role").value=role;
 $("mode").value=MODES.some(m=>m.id===mode)?mode:"normal";
}
// The menu is rebuilt on every change: it is small, and this keeps it in step with the hidden inputs.
function renderSetup(){
 const current=drillById($("drill").value),box=$("drills");
 box.replaceChildren();
 for(const group of GROUPS){
  const drills=DRILLS.filter(d=>d.group===group.name);if(!drills.length)continue;
  box.append(el("h3",{class:"group"},group.name,el("small",{}," · "+group.hint)));
  for(const card of [...new Set(drills.map(cardOf))]){
   const variants=drills.filter(d=>cardOf(d)===card),on=cardOf(current)===card;
   const pic=el("canvas",{class:"thumb",width:"88",height:"88","aria-hidden":"true"});drawThumb(pic,card);
   const featured=variants.find(v=>v.featured)?.featured;
   const pick=el("button",{class:"drill"+(on?" on":"")+(featured?" featured":""),role:"radio","aria-checked":String(on),title:variants[0].summary,onclick:()=>{if(!on)chooseSetup("drill",variants[0].id);pick.blur()}},
    pic,el("span",{class:"drill-text"},el("span",{class:"card-title"},variants[0].name,...(featured?[el("span",{class:"badge"},featured)]:[])),el("span",{class:"tags"},(variants[0].tags||[]).join(" · ")+(variants.length>1?" · "+variants.length+" variantes":""))));
   box.append(pick);
  }
 }
 $("roles").replaceChildren(...ROLES.map(r=>{
  const b=el("button",{class:"chip",role:"radio","aria-checked":String($("role").value===r.id),onclick:()=>{chooseSetup("role",r.id);b.blur()}},r.name);return b;
 }));
 $("roleInfo").textContent=roleInfo().info;
 $("modes").replaceChildren(...MODES.map(m=>{
  const b=el("button",{class:"chip",role:"radio","aria-checked":String($("mode").value===m.id),onclick:()=>{chooseSetup("mode",m.id);b.blur()}},m.name);return b;
 }));
 const hard=isHard();
 $("kicker").textContent="Aion 2 · Eternal Ludra ("+(hard?"Hard":"Normal")+")";
 // The chosen drill, above the arena: its picture, name, summary and variants.
 const variants=DRILLS.filter(d=>cardOf(d)===cardOf(current));
 const pic=$("nowThumb");drawThumb(pic,cardOf(current));
 $("nowGroup").textContent=current.group+(hard?" · Hard":"");
 $("nowName").textContent=current.name;
 $("nowSummary").textContent=current.summary+(hard?" "+(current.hard?"Hard: "+current.hard:"No Hard esta mecânica é igual à do Normal."):"");
 $("variants").replaceChildren(...(variants.length>1?variants.map(v=>{
  const b=el("button",{class:"variant","aria-pressed":String(v.id===current.id),onclick:()=>{chooseSetup("drill",v.id);b.blur()}},v.variant||v.name);return b;
 }):[]));
 $("roleBadge").textContent=roleInfo().name+(hard?" · Hard":"");
}
loadSetup();saveSetup(false);
// Back and Forward in the browser go through the choices made on this page.
addEventListener("popstate",()=>{loadSetup();saveSetup(false);renderSetup();onSetupChange()});
renderSetup();

// ---- Camera settings box (sensitivity, zoom speed, invert Y), saved per browser (see camPrefs). ----
function renderCamPrefs(){
 $("sens").value=camPrefs.sens;$("sensOut").textContent=(+camPrefs.sens).toFixed(2).replace(".",",")+"×";
 $("zoomSpeed").value=camPrefs.zoom;$("zoomOut").textContent=(+camPrefs.zoom).toFixed(1).replace(".",",")+"×";
 $("invertY").checked=!!camPrefs.invertY;$("follow").checked=!!camPrefs.follow;
}
$("sens").oninput=e=>{camPrefs.sens=+e.target.value;saveCamPrefs();renderCamPrefs()};
$("zoomSpeed").oninput=e=>{camPrefs.zoom=+e.target.value;saveCamPrefs();renderCamPrefs()};
$("invertY").onchange=e=>{camPrefs.invertY=e.target.checked;saveCamPrefs();e.target.blur()};
$("follow").onchange=e=>{camPrefs.follow=e.target.checked;saveCamPrefs();e.target.blur()};
$("camReset").onclick=e=>{Object.assign(camPrefs,{sens:1,invertY:false,zoom:1,follow:false});saveCamPrefs();renderCamPrefs();e.target.blur()};
// Let go of the slider after using it, so W A S D and Space go back to the game.
for(const id of ["sens","zoomSpeed"])$(id).onchange=e=>e.target.blur();
renderCamPrefs();
// Close the camera box when clicking anywhere else (for example back on the arena).
document.addEventListener("pointerdown",e=>{const box=document.querySelector(".settings");if(box&&box.open&&!box.contains(e.target))box.open=false});
