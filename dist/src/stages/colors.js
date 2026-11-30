"use strict";
// ---- Colours and pizza (recording 11-30-44, 21.7 s; stage time = clip time - 2 s). Ludra on the edge. ----
// Rules given by the user and confirmed by the written guides: every player gets red or blue at random;
// a red player close to a blue one gets linked to them and the link hurts on every tick (see
// src/mechanics/links.js), so the raid splits by colour. The orbs that show for a moment on Ludra's
// paws tell which colour goes to which side. There is no explosion damage.
// Measured frame by frame in the clip:
//    3.65 s  a blue orb lights up on one paw and a red one on the other; last seen at 6.2 s
//    6.35 s  white flash; from 6.81 s links hurt the recording player again and again
//   11.17 s  a purple ring leaves one paw, 11.98 s another leaves the other paw (jump both)
//   13.44 s  at least five big orange circles with an inner disc growing; 15.48 s lightning lands
//   16.44 s  first pizza: two orange slices fan out from Ludra's feet with a dark slit between them,
//            just off straight ahead. One slice runs right up to the platform edge; the other stops
//            well short of it, leaving that flank free. 18.44 s lightning on both slices.
//   19.02 s  second pizza: the same two slices mirrored to the other side. 20.2 s lightning.
// A second reading of the frames (Codex) agrees with these times. The colour is handed out after the
// paw orbs are gone, so the sides have to be memorised. Estimates: ring speed, circle count and size,
// and the exact angles and reach of the pizza slices (drawn by the user on a top-down board).
const colors={half:600,assign:4.35,orbs:1.65,hide:4.2,links:4.8,
 slam:9.17,spots:11.44,spotHit:13.48,spotRadius:130,spotCount:6,
 pizza:[{show:14.44,hit:16.44},{show:17.0,hit:18.2}],reach:800,damage:60,end:19.3};
const colorBoss={x:center.x,y:center.y+colors.half+90};
// Ludra faces north, so his right paw is the east one. Paw 0 is the right paw and slams first.
const colorPaws=[1,-1].map(s=>({x:colorBoss.x+s*76,y:colorBoss.y-53}));
const pizzaApex={x:colorBoss.x,y:colorBoss.y-53};
let colorHp,colorStep,colorMark,colorLink,colorPlan;
function buildColors(){
 const blueEast=Math.random()<.5,mine=Math.random()<.5?"blue":"red",mirror=Math.random()<.5;
 // Allies start mixed in front of Ludra and walk to the side of their colour. One or two are slow
 // and are still among the other colour when the links switch on.
 const slow=new Set();
 for(let k=0;k<1+Math.floor(Math.random()*2);k++)slow.add(Math.floor(Math.random()*9));
 // Five of each colour in the raid: four allies share the trainee's colour and five have the other.
 const tones=Array.from({length:9},(_,k)=>(k<4)===(mine==="blue")).sort(()=>Math.random()-.5);
 const allies=Array.from({length:9},(_,a)=>{
  // Everybody is hitting Ludra: five melee right at his feet, four ranged a little further back.
  const blue=tones[a],side=(blue===blueEast?1:-1),ranged=a>=5,back=()=>ranged?250+Math.random()*130:60+Math.random()*140;
  const home={x:center.x+(Math.random()*2-1)*(ranged?330:230),y:center.y+colors.half-back()};
  const to={x:center.x+side*(ranged?150+Math.random()*250:100+Math.random()*190),y:center.y+colors.half-back()};
  // Where this ally stands for each pizza. The colour whose side has the free flank tucks into that
  // corner beside Ludra; the other colour takes the slit, further out, so the two never link.
  const shelter=[0,1].map(k=>{
   const gaps=pizzaGaps(k,mirror),flank=gaps.find(([a,b])=>a===0||b===180),slit=gaps.find(q=>q!==flank);
   const inFlank=(to.x<center.x)===(flank[0]===0),[a,b]=inFlank?flank:slit,pad=inFlank?7:4;
   const at=a+pad+Math.random()*(b-a-2*pad),reach=inFlank?110+Math.random()*150:270+Math.random()*210,r=(180-at)*Math.PI/180;
   return {x:pizzaApex.x+Math.cos(r)*reach,y:pizzaApex.y-Math.sin(r)*reach};
  });
  return {blue,home,to,shelter,lag:.1+Math.random()*.4,delay:slow.has(a)?2.2+Math.random()*1.5:.1+Math.random()*1.2,walk:3+Math.random()*2};
 });
 // The first circle is dropped on the trainee when the circles show (see colorMark).
 const spots=Array.from({length:colors.spotCount-1},()=>({x:center.x+(Math.random()*2-1)*450,y:center.y+colors.half-80-Math.random()*420}));
 return {blueEast,mine,allies,spots,mirror};
}
function scoreColors(){return "Cores e pizza · etapa "+Math.min(colorStep,3)+" / 3   ·   Vida · "+Math.max(0,Math.round(colorHp))+"%"}
function colorPaw(k){return {...colorPaws[k],blue:(k===0)===colorPlan.blueEast}}
function colorAllyNow(a){
 const ally=colorPlan.allies[a],g=progress(t,colors.assign+ally.delay,colors.assign+ally.delay+ally.walk),f=g*g*(3-2*g);
 let p={x:ally.home.x+(ally.to.x-ally.home.x)*f,y:ally.home.y+(ally.to.y-ally.home.y)*f};
 // Step out of each pizza in turn.
 colors.pizza.forEach((q,k)=>{
  const goal=ally.shelter[k],m=progress(t,q.show+ally.lag,q.show+ally.lag+(k?.85:1.3)),e=m*m*(3-2*m);
  p={x:p.x+(goal.x-p.x)*e,y:p.y+(goal.y-p.y)*e};
 });
 return p;
}
// Every linked pair on the field, trainee included.
function colorPairs(){
 if(t<colors.links)return [];
 return linkPairs([{p:{x,y},blue:colorPlan.mine==="blue",me:true},...colorPlan.allies.map((ally,a)=>({p:colorAllyNow(a),blue:ally.blue}))]);
}
function colorSpots(){return t<colors.spots?[]:[colorMark??{x,y},...colorPlan.spots]}
// Slices fan out from Ludra over the half turn in front of him: west is 0°, north 90°, east 180°.
function sliceAngle(px,py){return 180-Math.atan2(pizzaApex.y-py,px-pizzaApex.x)*180/Math.PI}
// The two pizzas, as slices in degrees (west edge 0, straight ahead 90, east edge 180), set by the
// user on a top-down board:
//   first   free 0-38 | slice 38-93 | slit 93-110 | slice 110-180 (right up to the edge)
//   second  the mirror image: slice 0-70 | slit 70-87 | slice 87-142 | free 142-180
// Each run may also swap which of the two comes first.
const pizzaShape=[[[38,93],[110,180]],[[0,70],[87,142]]];
function pizzaSpans(round,mirror){return pizzaShape[round].map(([a,b])=>mirror?[180-b,180-a]:[a,b])}
// The dark parts of a pizza, as the angles left between its slices.
function pizzaGaps(round,mirror){
 const gaps=[];let from=0;
 for(const [a,b] of pizzaSpans(round,mirror).sort((u,v)=>u[0]-v[0])){if(a>from)gaps.push([from,a]);from=b}
 if(from<180)gaps.push([from,180]);
 return gaps;
}
function sliceSpans(round){return pizzaSpans(round,colorPlan.mirror)}
function inSlice(round,px,py){
 if(py>pizzaApex.y||Math.hypot(px-pizzaApex.x,py-pizzaApex.y)>colors.reach)return false;
 const at=sliceAngle(px,py);
 return sliceSpans(round).some(([a,b])=>at>a&&at<b);
}
function pizzaRound(){let round=-1;colors.pizza.forEach((q,k)=>{if(t>=q.show&&t<q.hit+.45)round=k});return round}

defineStage({
 id:"colors",arena:"edge",half:colors.half,
 reset(){colorHp=100;colorStep=0;colorMark=null;colorLink={next:0};colorPlan=buildColors()},
 save:()=>({colorHp,colorStep,colorMark:colorMark&&{...colorMark},link:colorLink.next}),
 load(s){colorHp=s.colorHp;colorStep=s.colorStep;colorMark=s.colorMark&&{...s.colorMark};colorLink={next:s.link}},
 start:back=>({x:center.x+40,y:center.y+colors.half-(isRanged()?310:170),facing:0}),
 intro:()=>"Cores e pizza: você recebe azul ou vermelho. Vá para o lado da pata com a sua cor e nunca fique perto da cor oposta: o link dá dano por tick.",
 score:scoreColors,
 hp:()=>Math.max(0,Math.min(100,colorHp)),
 end:()=>colors.end,
 spot:()=>colorBoss,
 facing:()=>Math.PI,
 slams:()=>edgePawPair(colorBoss,colors.slam),
 people:()=>colorPlan.allies.map((ally,a)=>({...colorAllyNow(a),body:PERSON_TINTS[a],team:t>=colors.assign?(ally.blue?"blue":"red"):null})),
 links:colorPairs,
 myColor:()=>t>=colors.assign?colorPlan.mine:null,
 // Tornado drill (user): each colour's party is on its own side and handles its own tornadoes, since
 // a player crossing to the other colour gets linked. The trainee's tornadoes sit on melee players of
 // the trainee's colour, the other side's on theirs. Targets alternate own colour / other colour,
 // melee (allies 0-4) before ranged.
 tornadoHost:{
  ally:a=>colorAllyNow(a),life:()=>colorHp,hurt(n){colorHp-=n;$("score").textContent=scoreColors()},
  targets(mine,spawn){
   const P=colorPlan,mineBlue=P.mine==="blue",sideOf=a=>(P.allies[a].blue?1:-1)*(P.blueEast?1:-1),byRole=(p,q)=>(p>=5)-(q>=5);
   const mates=P.allies.map((_,a)=>a).filter(a=>P.allies[a].blue===mineBlue).sort(byRole),rivals=P.allies.map((_,a)=>a).filter(a=>P.allies[a].blue!==mineBlue).sort(byRole);
   const melee=[mates[0],rivals[0],mates[1],rivals[1],mates[2]],own=melee.map((_,m)=>m%2===0);
   const mySide=(mineBlue?1:-1)*(P.blueEast?1:-1);
   const side=spawn.map((_,i)=>{const k=i<mine?-1:(i-mine)%melee.length;return k<0?mySide:sideOf(melee[k])});
   return {melee,own,side};
  }
 },
 step(){
  if(feedback)return;
  const shieldUp=shielded();
  const hurt=(amount,text)=>{colorHp-=amount;if(colorHp<=0)feedback=text};
  if(colorMark===null&&t>=colors.spots)colorMark={x,y};
  const linked=linkDamage(colorPairs(),colorLink,n=>hurt(n,"O link com a cor oposta zerou sua vida. Azul e vermelho não podem ficar perto: vá para o lado da sua cor."));
  if(!feedback&&colorStep===0&&t>=colors.spotHit){
   colorStep=1;
   if(!shieldUp&&colorSpots().some(p=>Math.hypot(x-p.x,y-p.y)<=colors.spotRadius))hurt(colors.damage,"O raio caiu no círculo laranja com você dentro. Saia do círculo antes de ele encher.");
  }
  colors.pizza.forEach((round,k)=>{
   if(feedback||colorStep!==1+k||t<round.hit)return;
   colorStep++;
   if(!shieldUp&&inSlice(k,x,y))hurt(colors.damage,"O raio caiu na fatia laranja com você dentro. Fique numa parte escura: a fresta entre as fatias ou a área livre ao lado.");
  });
  $("score").textContent=scoreColors();
  if(feedback)return;
  const blue=colorPlan.mine==="blue",name=blue?"AZUL":"VERMELHA",warn=linked?" LINK com a cor oposta, afaste-se!":"";
  if(t>=colors.end){if(height()===0)win("Cores e pizza superado!")}
  else if(t>=colors.pizza[1].show)say("Segunda pizza · espelhada: fresta na frente ou o flanco livre do outro lado!"+warn);
  else if(t>=colors.pizza[0].show)say("Pizza · duas fatias: fique na fresta na frente do Ludra ou no flanco livre."+warn);
  else if(t>=colors.spots)say("Círculos laranja · saia de dentro antes do raio."+warn);
  else if(t>=colors.slam-1.2)say("Ludra vai bater as patas · pule cada anel!"+warn);
  else if(t>=colors.links)say("Você é "+name+" · fique no seu lado e longe de quem é "+(blue?"vermelho":"azul")+"."+warn);
  else if(t>=colors.assign)say("Você é "+name+" · vá para o lado da pata que tinha a bola "+(blue?"azul":"vermelha")+"!");
  else if(t>=colors.orbs)say("Bolas nas patas do Ludra · decore de que lado fica o azul e o vermelho.");
  else say("Cores · olhe as patas do Ludra, depois cada jogador recebe azul ou vermelho.");
 },
 scene(scene){
  const group=new THREE.Group();scene.add(group);
  const rad=Math.PI/180;
  // Pizza: the slices of one round, turned as a whole about Ludra. A floor mesh maps its local angle
  // straight onto the compass used by sliceAngle once it is mirrored (west 0°, north 90°).
  const pizza=new THREE.Group();group.add(pizza);pizza.rotation.x=-Math.PI/2;pizza.position.set(pizzaApex.x,1.5,pizzaApex.y);pizza.scale.x=-1;
  const slices=[0,1].map(()=>({fill:shape(pizza,new THREE.BufferGeometry(),0xffa94c,.5,4),edge:shape(pizza,new THREE.BufferGeometry(),0xffc37a,1,6)}));
  let drawn=null;
  // The slices depend on the run and on the strike, so their geometry is rebuilt when either changes.
  function cutSlices(round){
   const key=round+"/"+colorPlan.mirror;if(drawn===key)return;drawn=key;
   sliceSpans(round).forEach(([a,b],k)=>{
    const {fill,edge}=slices[k];fill.geometry.dispose();edge.geometry.dispose();
    fill.geometry=new THREE.CircleGeometry(colors.reach,32,a*rad,(b-a)*rad);
    edge.geometry=new THREE.RingGeometry(colors.reach-8,colors.reach,32,1,a*rad,(b-a)*rad);
   });
  }
  const spots=Array.from({length:colors.spotCount},()=>({
   edge:floor(group,new THREE.RingGeometry(colors.spotRadius-6,colors.spotRadius,56),0xffc37a,1,6),
   area:floor(group,new THREE.CircleGeometry(colors.spotRadius,56),0xffa94c,.22,4),
   fill:floor(group,new THREE.CircleGeometry(colors.spotRadius,56),0xffa94c,.5,5)}));
  // The link range around the trainee.
  const reachRing=floor(group,new THREE.RingGeometry(LINK.range-3,LINK.range,64),0xffffff,.25,12);
  // The colour orbs on Ludra's paws.
  const orbs=[0,1].map(()=>makeOrb(group));
  return ()=>{
   orbs.forEach((o,k)=>{
    const p=colorPaw(k),grow=progress(t,colors.orbs,colors.orbs+.25);
    o.group.visible=t>=colors.orbs&&t<colors.hide;o.landing.visible=false;o.group.position.set(p.x,95,p.y);o.group.scale.setScalar(52*(.3+.7*grow));o.group.rotation.y=(k?-2:2)*t;
    o.body.material.color.set(p.blue?TEAM.blue:TEAM.red);o.net.material.color.set(0xffffff);
   });
   reachRing.visible=t>=colors.links;reachRing.position.set(x,2.2,y);
   const points=colorSpots(),fillAt=progress(t,colors.spots,colors.spotHit),flash=t-colors.spotHit;
   spots.forEach(({edge,area,fill},k)=>{
    const live=k<points.length&&flash<.45;edge.visible=area.visible=fill.visible=live;if(!live)return;
    const p=points[k];for(const m of [edge,area,fill])m.position.set(p.x,m===edge?1.9:m===fill?1.7:1.6,p.y);
    const s=flash>=0?1:Math.max(.05,fillAt);fill.scale.set(s,s,1);
    fill.material.color.set(flash>=0?0xcfe8ff:0xffa94c);fill.material.opacity=flash>=0?.95*(1-flash/.45):.5;
   });
   const round=pizzaRound();
   pizza.visible=round>=0;
   if(round>=0){
    const q=colors.pizza[round],hit=t-q.hit;
    cutSlices(round);
    for(const {fill:m} of slices){m.material.color.set(hit>=0?0xe9d9ff:0xffa94c);m.material.opacity=hit>=0?.95*(1-hit/.45):.25+.3*progress(t,q.show,q.hit)}
   }
  };
 },
 flat(){
  const round=pizzaRound();
  if(round>=0){
   const hit=t>=colors.pizza[round].hit;
   const at=deg=>{const a=(180-deg)*Math.PI/180;return [pizzaApex.x+Math.cos(a)*colors.reach,sy(pizzaApex.y-Math.sin(a)*colors.reach)]};
   for(const [a,b] of sliceSpans(round)){
    const pts=[[pizzaApex.x,sy(pizzaApex.y)]];for(let j=0;j<=10;j++)pts.push(at(a+(b-a)*j/10));
    polygon(pts,hit?"#e9d9ffcc":"#f7823477","#ffc37a");
   }
  }
  if(t-colors.spotHit<.45)for(const p of colorSpots()){
   ring2D(p.x,p.y,colors.spotRadius,"#ffc37a","#f7823433");
   ring2D(p.x,p.y,colors.spotRadius*(t>=colors.spotHit?1:Math.max(.05,progress(t,colors.spots,colors.spotHit))),null,t>=colors.spotHit?"#cfe8ffdd":"#f7823488");
  }
  if(t>=colors.orbs&&t<colors.hide)for(const k of [0,1]){const p=colorPaw(k);ring2D(p.x,p.y,40,p.blue?"#bff3ff":"#ffc2d6",p.blue?"#2f7dffcc":"#ff2a4dcc")}
 }
});
defineDrill({id:"colors",card:"colors",variant:"Normal",stage:"colors",group:"Ludra na borda",name:"Cores e pizza",options:{},
 summary:"Azul ou vermelho: cada cor vai para o lado da sua pata. Duas ondas, círculos laranja e duas pizzas.",
 tags:["cores","link","ondas","pizza"]});
defineDrill({id:"colorsT",card:"colors",variant:"Com tornados",stage:"colors",group:"Ludra na borda",name:"Cores, pizza e tornados",options:{tornados:true},
 summary:"Cores e pizza com tornados: cada cor cuida dos tornados do seu lado. Ranged puxam dos melees.",
 tags:["cores","tornados"]});
