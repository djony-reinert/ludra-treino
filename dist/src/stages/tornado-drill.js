"use strict";
// ---- Tornado drills (user, 2026-11-29): Zikel with colours, colours and pizza, and the side laser with
// the cuts can each be played with the Urugugu tornadoes on top (drill option `tornados`). ----
// The tornadoes themselves are the shared mechanic (src/mechanics/tornados.js). The jobs, as the user
// gave them:
// - ranged players (Ranged DPS and Healer) take the tornadoes off the melee players and lead them far
//   away; to pass, the ranged trainee must pull at least two of them within 12 s of them forming
//   (pulling takes time: a tornado needs a while to leave a melee and reach the ranged player);
// - melee players (Melee DPS, Templar, Gladiador) keep dodging the tornadoes that chase them for at
//   least 7 s, until a ranged ally comes and leads them away.
// In Zikel there are no jobs (user, 2026-11-30): every player for themselves.
// A stage supports this drill through its `tornadoHost`:
//   solo        true: one tornado per player, nobody pulls or rescues (Zikel)
//   melee       ally indexes of the melee players (Zikel), or
//   targets(mine, spawn)  {melee, own, side}: per-colour targets (colours), or
//   walkers     n: the stage has no allies, so this drill walks n melee players around Ludra (cuts)
//   ally(a)     where the stage's ally a is now
//   life() / hurt(amount)   the trainee's life in that stage
// Estimates: spawn time, count, rescue times.
const twist={spawn:1.5,count:5,rescue:7,spread:2,need:2,window:12,allow:1.5,touch:90,allySpeed:190};
let tw,twT,twNear,twPlan,twHelp;
function tornadoDrillOn(){return !!(drill&&drill.options&&drill.options.tornados)}
function twHost(){return stage.tornadoHost}
function twMeleeCount(){return twPlan.melee.length}
// Where melee m stands now.
function twMelee(m){
 const host=twHost();
 if(host.walkers)return walkLoop(twPlan.walks[m],t);
 return host.ally(twPlan.melee[m]);
}
function twClamp(p){const h=stage.half-30;return {x:Math.max(center.x-h,Math.min(center.x+h,p.x)),y:Math.max(center.y-h,Math.min(center.y+h,p.y))}}
function buildTwist(){
 const host=twHost(),solo=!!host.solo,ranged=isRanged()&&!solo,h=stage.half,edge=center.y+h;
 // Melee players hit Ludra at his feet; ranged ones stand further back.
 const walks=Array.from({length:4},()=>Array.from({length:12},()=>({x:center.x+(Math.random()*2-1)*230,y:edge-50-Math.random()*170})));
 // A melee trainee is hunted by one or two tornadoes; a ranged one starts free.
 const mine=solo?1:ranged?0:1+Math.floor(Math.random()*2);
 const spawn=Array.from({length:twist.count},()=>Math.random()*2*Math.PI);
 // One ranged ally per tornado that is not the trainee's to take. They come for it between 7 and 9 s
 // after the tornadoes rise; then they lead it to a far corner.
 const rescue=spawn.map(()=>solo?Infinity:twist.spawn+TORNADO.form+twist.rescue+Math.random()*twist.spread);
 let melee=host.melee||Array.from({length:host.walkers||4},(_,m)=>m),own=[],side=spawn.map((_,n)=>n%2?1:-1);
 const colours=host.targets?host.targets(mine,spawn):null;
 if(colours)({melee,own,side}=colours);
 const homes=spawn.map((_,n)=>({x:center.x+(colours?side[n]*(80+Math.random()*300):(Math.random()*2-1)*380),y:edge-300-Math.random()*130}));
 const corners=spawn.map((_,n)=>({x:center.x+side[n]*(h-110-Math.random()*120),y:center.y-h+110+Math.random()*260}));
 return {solo,ranged,mine,walks,spawn,rescue,homes,corners,melee,own,colours:!!colours};
}
function resetTornadoDrill(){tw=null;twT=0;twNear=0;twHelp=null;twPlan=tornadoDrillOn()?buildTwist():null}
function saveTornadoDrill(){return {tw:tw&&tw.map(w=>({...w})),twT,twNear,twHelp:twHelp&&twHelp.map(r=>({...r}))}}
function loadTornadoDrill(s){tw=s.tw&&s.tw.map(w=>({...w}));twT=s.twT;twNear=s.twNear;twHelp=s.twHelp&&s.twHelp.map(r=>({...r}))}
// Who tornado w chases: -1 the trainee, 0..n a melee player, 100+r the ranged ally r.
function twTarget(k){return k<0?{x,y}:k>=100?twHelp[k-100]:twMelee(k)}
function twChasing(){return tw?tw.filter(w=>w.k<0).length:0}
// Which tornadoes the ranged trainee may pull: those still on a melee (of the trainee's own colour).
function twPullable(w){return w.k>=0&&w.k<100&&(!twPlan.colours||twPlan.own[w.k])}
// True while one of the trainee's tornadoes is inside a melee's keep-away circle.
function twNearMelee(){
 if(!tw)return false;
 const mel=Array.from({length:twMeleeCount()},(_,m)=>twMelee(m)).filter(p=>!p.dead);
 return tw.some(w=>w.k<0&&mel.some(p=>Math.hypot(w.x-p.x,w.y-p.y)<twist.touch));
}
function stepTornadoDrill(){
 if(!tornadoDrillOn()||feedback)return;
 const host=twHost();
 if(!tw&&t>=twist.spawn){
  const n=twMeleeCount();
  tw=twPlan.spawn.map((a,i)=>{const k=i<twPlan.mine?-1:(i-twPlan.mine)%n;return spawnTornado(a,twTarget(k),k,twClamp)});
  twHelp=tw.map((_,i)=>({...twPlan.homes[i],w:-1,go:twPlan.rescue[i]}));twT=t;
 }
 if(!tw)return;
 const dt=t-twT;twT=t;
 // Ranged allies: each walks to its tornado when its time comes and then leads it to a far corner.
 // For a ranged trainee they always leave enough tornadoes on the melees for the trainee's job.
 const free=()=>tw.filter(twPullable).length;
 twHelp.forEach((r,i)=>{
  if(r.w<0&&t>=r.go){
   const w=tw[i];
   if(w.k>=100||(w.k<0&&twPlan.ranged))r.w=-2;
   else if(twPlan.ranged&&w.k>=0&&free()<=Math.max(0,twist.need-twChasing()))r.go=t+1;
   else r.w=i;
  }
  // A melee trainee's tornadoes are rescued too: the ally walks into the one chasing the trainee.
  const mine=r.w>=0&&tw[r.w].k<0&&!twPlan.ranged;
  let goal=r;
  if(r.w>=0&&(tw[r.w].k>=0||mine)){const w=tw[r.w];goal=w.k===100+i?{x:twPlan.corners[i].x+Math.cos(t*.7+i)*60,y:twPlan.corners[i].y+Math.sin(t*.7+i)*60}:w}
  const d=Math.hypot(goal.x-r.x,goal.y-r.y),v=twist.allySpeed*dt;
  if(d>1){const f=Math.min(1,v/d);r.x+=(goal.x-r.x)*f;r.y+=(goal.y-r.y)*f}
  // A ranged ally only takes a tornado that is still on a melee: never one the trainee is leading.
  if(r.w>=0&&tw[r.w].k<0&&twPlan.ranged)r.w=-2;
  if(r.w>=0&&tw[r.w].k<100&&(tw[r.w].k>=0||!twPlan.ranged)&&Math.hypot(r.x-tw[r.w].x,r.y-tw[r.w].y)<TORNADO.radius)tw[r.w].k=100+i
 });
 chaseTornadoes(tw,dt,twTarget,t>=twist.spawn+TORNADO.form,hurt=>{
  if(hurt)host.hurt(tornadoTick());
  if(host.life()<=0){feedback=twPlan.solo?"Os tornados zeraram sua vida. No Zikel cada um desvia do seu tornado: ele é um pouco mais rápido que você, use Shift"+(hasGuard()?" e a postura (Q).":" (esquiva perfeita no instante do toque)."):twPlan.ranged?"Os tornados zeraram sua vida. Para puxar um tornado sem perder vida, passe por ele esquivando (Shift): a esquiva perfeita puxa o tornado sem o dano.":"Os tornados zeraram sua vida. Melee: continue andando e desviando por pelo menos 7 s, até um ranged chegar e levar o tornado embora.";return true}
 });
 if(feedback||!twPlan.ranged)return;
 const by=twist.spawn+TORNADO.form+twist.window,chasing=twChasing();
 if(t>=by&&chasing<twist.need){feedback="Ranged: só "+chasing+" tornado"+(chasing===1?"":"s")+" com você (base rosa) no fim do prazo. Puxe "+twist.need+" dos tornados de base amarela (os que estão nos melees"+(twPlan.colours?" da sua cor":"")+"): passe por eles esquivando (Shift) no toque.";return}
 if(t>=by&&twNearMelee()){
  twNear+=dt;
  if(twNear>=twist.allow)feedback="Ranged: um tornado seu (base rosa) ficou dentro do círculo vermelho de um melee por "+twist.allow+" s no total. Leve os seus tornados para longe dos melees.";
 }
}
// Short tornado status added to every tip while a tornado drill runs.
function tornadoNote(){
 if(!tornadoDrillOn()||!twPlan)return "";
 if(!tw)return t<twist.spawn-.01?"   ·   Tornados subindo em breve.":"";
 const c=twChasing(),left=twist.spawn+TORNADO.form+twist.window-t;
 if(twPlan.solo)return c?"   ·   "+c+(c===1?" tornado segue":" tornados seguem")+" você: cada um por si, desvie com Shift e Q.":"";
 if(twPlan.ranged)return c<twist.need?"   ·   Tornados: puxe os de base AMARELA ("+c+" / "+twist.need+(left>0?", faltam "+Math.ceil(left)+" s":"")+").":"   ·   "+c+" tornados com você (base rosa): mantenha fora dos círculos vermelhos dos melees"+(twNear>0?" ("+twNear.toFixed(1)+" / "+twist.allow+" s)":"")+".";
 return c?"   ·   "+c+(c===1?" tornado segue":" tornados seguem")+" você: desvie até um ranged buscar.":"   ·   Tornados com os ranged.";
}
// Who this drill adds to the field: the melee walkers (cuts) and the ranged allies who come to help.
function tornadoPeople(){
 if(!tornadoDrillOn()||!tw)return [];
 const list=[];
 if(twHost().walkers)for(let m=0;m<twMeleeCount();m++)list.push({...twMelee(m),body:PERSON_TINTS[m]});
 twHelp.forEach(r=>{if(r.w>=0||t>=r.go-1.5)list.push({x:r.x,y:r.y,body:0x3fae6a,helper:true})});
 return list;
}
// Tornado foot colour: pink chases you, yellow is one a ranged trainee should pull, purple the rest.
function twTint(w){return w.k<0?"pink":twPlan.ranged&&twPullable(w)?"yellow":"purple"}
function makeTornadoDrillScene(scene){
 const group=new THREE.Group();scene.add(group);
 const twisters=Array.from({length:twist.count},()=>makeVortex(group));
 const zoneGeo=new THREE.RingGeometry(twist.touch-5,twist.touch,64);
 const zones=Array.from({length:5},()=>floor(group,zoneGeo,0xff3b3b,.3));
 const tags=Array.from({length:5},()=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:textTexture("MELEE",128,40,"bold 26px Segoe UI"),depthTest:false,fog:false,color:0xff6b6b}));sp.scale.set(36,11,1);sp.renderOrder=45;group.add(sp);return sp});
 const tint={pink:0xff3f8e,yellow:0xffd23a,purple:0x7122ab};
 return ()=>{
  group.visible=tornadoDrillOn()&&!!tw;if(!group.visible)return;
  const grow=progress(t,twist.spawn,twist.spawn+TORNADO.form),s=TORNADO.radius/VORTEX_RADIUS;
  twisters.forEach((v,k)=>{
   const w=tw[k];v.position.set(w.x,1,w.y);v.scale.set(s,s*2.2*Math.max(.05,grow),s);v.children[1].rotation.y=t*11+k;
   v.children[2].material.color.set(tint[twTint(w)]);
  });
  // Ranged trainee: a red keep-away circle and a MELEE tag over every melee player.
  const near=twPlan.ranged&&twNearMelee();
  zones.forEach((z,m)=>{
   const on=twPlan.ranged&&m<twMeleeCount();z.visible=tags[m].visible=on;if(!on)return;
   const q=twMelee(m);z.position.set(q.x,1.3,q.y);tags[m].position.set(q.x,52,q.y);
   z.material.opacity=near?.55+.3*Math.sin(t*18):.28;
  });
 };
}
function drawTornadoDrillFlat(){
 if(!tornadoDrillOn()||!tw)return;
 if(twPlan.ranged)for(let m=0;m<twMeleeCount();m++){const p=twMelee(m);if(p.dead)continue;ring2D(p.x,p.y,twist.touch,"#e33b3b");label2D("MELEE",p.x,p.y-24,"#c42020",11)}
 const flat={pink:["#d0306a","#ff3f8e55"],yellow:["#e0a800","#ffd23a66"],purple:["#79259e","#79259e66"]};
 for(const w of tw){const [edge,fill]=flat[twTint(w)];ring2D(w.x,w.y,TORNADO.radius,edge,fill)}
}
