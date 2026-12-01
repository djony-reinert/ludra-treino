// Smoke test: plays every drill, with every role, from start to end with random inputs, with the 3D view
// on (a stub renderer) and with the 2D fallback, plus a rewind. Deaths are cleared as they happen, so
// every phase of every stage runs. It fails on any exception, or when a run does not reach its end.
// Usage (Node 18+):  node tools/smoke.js            or  node tools/smoke.js zikel2,board2
const fs=require("fs"),vm=require("vm"),path=require("path");
const DIST=path.join(__dirname,"..","dist");
// Same order as the <script> tags in dist/index.html.
const html=fs.readFileSync(path.join(DIST,"index.html"),"utf8");
const files=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const ctx2d=()=>new Proxy({},{get:(o,k)=>k in o?o[k]:k==="measureText"?()=>({width:10}):()=>{},set:(o,k,v)=>(o[k]=v,true)});
function element(id){
 return {id,textContent:"",innerHTML:"",value:"",style:{},dataset:{},children:[],classList:{toggle(){},add(){},remove(){},contains:()=>false},
  blur(){},focus(){},setAttribute(k,v){this[k]=v},append(...k){this.children.push(...k)},replaceChildren(...k){this.children=k},
  addEventListener(){},querySelector:()=>element("q"),querySelectorAll:()=>[],getContext:ctx2d,requestFullscreen(){},setPointerCapture(){}};
}
const clock={now:0};
function boot(webgl){
 const els={},el=id=>els[id]??=element(id);let raf;
 const sb={matchMedia:()=>({matches:false}),console:webgl?console:{...console,warn(){}},Math,JSON,Object,Array,Set,Map,Number,String,Promise,Error,Infinity,Float32Array,Uint16Array,Uint32Array,Int32Array,Uint8Array,
  document:{createElement:()=>element("new"),getElementById:el,querySelector:()=>el("canvas"),querySelectorAll:()=>[],addEventListener(){},fullscreenElement:null},
  requestAnimationFrame:f=>{raf=f},performance:{now:()=>clock.now},innerWidth:1000,innerHeight:540,devicePixelRatio:1,addEventListener(){},matchMedia:()=>({matches:false}),localStorage:{getItem:()=>null,setItem(){}}};
 sb.window=sb;sb.globalThis=sb;vm.createContext(sb);
 el("drill").value="wave";el("role").value="Ranged";
 for(const f of files){
  vm.runInContext(fs.readFileSync(path.join(DIST,f),"utf8"),sb,{filename:f});
  if(f==="three.min.js"&&webgl)vm.runInContext(`THREE.WebGLRenderer=class{constructor(){this.domElement=document.createElement("canvas")}setPixelRatio(){}setSize(){}render(){}}`,sb);
 }
 const key=(code,down)=>down?sb.onkeydown({code,target:{tagName:"B"},preventDefault(){}}):sb.onkeyup({code});
 return {sb,el,key,frame:now=>raf(now)};
}
let failures=0;
const only=process.argv[2]?process.argv[2].split(","):null;
{const known=vm.runInContext("DRILLS.map(d=>d.id)",boot(false).sb),wrong=(only||[]).filter(d=>!known.includes(d));
 if(wrong.length){console.log("Treino desconhecido: "+wrong.join(", ")+" | Existem: "+known.join(", "));process.exit(1)}}
for(const webgl of [true,false]){
 const g=boot(webgl),drills=vm.runInContext("DRILLS.map(d=>d.id)",g.sb).filter(d=>!only||only.includes(d));
 // Drills that change in Hard (they have a `hard` note) are played in both modes.
 const hardOnes=vm.runInContext("DRILLS.filter(d=>d.hard).map(d=>d.id)",g.sb);
 const runs=drills.flatMap(d=>hardOnes.includes(d)?[[d,"normal"],[d,"hard"]]:[[d,"normal"]]);
 for(const [drill,mode] of runs)for(const role of ["Ranged","Healer","Melee","Gladiador","Templar"]){
  try{
   g.el("drill").value=drill;g.el("role").value=role;g.el("mode").value=mode;
   const r=rng(drill.length*31+role.length);let now=0,held=[];
   g.key("KeyN",true);g.key("KeyN",false);
   const end=vm.runInContext("stage.end()",g.sb);
   // Play until the clock passes the end (deaths cost a little time, so count by the clock).
   for(let f=0;f<9000&&vm.runInContext("t",g.sb)<end+.5;f++){
    if(f%40===0){for(const k of held)g.key(k,false);held=[["KeyW"],["KeyA","KeyS"],["KeyD"],[]][Math.floor(r()*4)];for(const k of held)g.key(k,true)}
    if(r()<.03){g.key("Space",true);g.key("Space",false)}
    if(r()<.01){g.key("ShiftLeft",true);g.key("ShiftLeft",false)}
    if(r()<.005){g.key("KeyQ",true);g.key("KeyQ",false)}
    now+=1000/60;clock.now=now/1000;g.frame(now);
    // Keep the run alive so the later phases run too.
    vm.runInContext("if(status==='failed'){feedback='';status='play'}",g.sb);
   }
   const reached=vm.runInContext("t",g.sb);
   if(reached<end&&vm.runInContext("status",g.sb)!=="won")throw new Error(vm.runInContext("status+' '+feedback",g.sb)+" · a partida parou em "+reached.toFixed(1)+" s, antes do fim ("+end+" s)");
   g.key("KeyR",true);for(let f=0;f<60;f++){now+=1000/60;g.frame(now)}g.key("KeyR",false);
   for(let f=0;f<30;f++){now+=1000/60;g.frame(now)}
  }catch(e){failures++;console.log("FALHOU",webgl?"3D":"2D",drill,mode,role,"\n ",e.stack.split("\n").slice(0,4).join("\n  "))}
 }
 console.log((webgl?"3D":"2D")+": "+drills.length+" treinos ("+(runs.length-drills.length)+" também no Hard) x 5 papéis jogados");
}
if(failures){console.log(failures+" falha(s)");process.exit(1)}
console.log("Tudo certo.");
