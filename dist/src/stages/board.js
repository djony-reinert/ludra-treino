"use strict";
// ---- Board: the board (third recording; stage time 0 is 3.0 s into it). ----
// The floor lights up as a 6x6 grid. Four times a circle appears under every player and follows them
// while it fills. At about 80% it lets go and stays on the floor; lightning lands there when it is
// full and reveals the tile (second wave: appears 8.45 s, lets go 9.6 s, strike 10.66 s).
// Revealed tiles turn red and burn whoever stands on them. One tile is blue: the only safe square.
// After the second wave Ludra sits on a corner, flashes an orange band to the opposite corner and
// breathes a beam along it that kills outright and cannot be blocked.
// With the beam, one blue orb drops on each side of the board. The two healers catch them.
// The cast ends at 16 s (white flash) and the pink sphere bursts at 19 s. Everyone outside the
// blue square dies. Tile size, band width, orb timing and red-tile damage are estimates.
// Orbs fall the way they do after Zikel: about 6.2 s from the sky to the floor, within reach of a
// jump for roughly the last second.
const board={size:6,cell:110,cast:16,blast:19,end:19.6};
const boardHalf=board.size*board.cell/2;
// ---- Second board (recording 13-48-50; stage time = clip time - 4 s, the grid shows at 4.1 s). ----
// Same grid and the same circles, but:
//   8.3 s    first circles; lightning at 10.53 s, then again at 14.30 s, 18.12 s and 21.81 s. In the
//            clip the first round already uncovers the blue tile (seen at 10.70 s), the second round
//            is dropped outside the board and the last two are taken inside the blue square, which
//            shields them.
//   8.5 s    a blue orb is coming down outside a corner of the board; one at another corner is
//            taken at 13.38 s. The user: one orb at each of the four corners.
//   13.76 s  a purple ring comes in from Ludra's side and a second one behind it; they cross the
//            blue tile at 15.98 s and 16.86 s (jump them, unless already inside the blue square).
//   22.86 s  a second pair of rings leaves Ludra's feet.
//   25.58 s  the "Ludra's Trial" bar (started 9.56 s) runs out and the pink sphere, up since
//            22.8 s, bursts: only the blue square is safe.
// Frames read twice (Claude and Codex). No corner-to-corner breath in this one. A pink-red orb is
// partly visible overhead at 15.9 - 16.4 s and is not modelled. Estimates: how far Ludra stands from the
// board, when the orbs appear and land, who fetches which orb, and
// where the allies drop their second circle.
const boardKinds=[
 {cast:16,blast:19,end:19.6,waves:[2.1,5.45,9.25,12.9],orbs:{spawn:3.2,ground:9.4,gone:9.4},rings:[]},
 {cast:20.8,sphere:18.8,blast:21.58,end:24,waves:[4.33,8.1,11.92,15.61],orbs:{spawn:3.2,ground:9.4,gone:9.4},rings:[9.6,18.86]}
];
// On the second board Ludra stays where he always is, on the edge, and does the same paw slams as
// after Zikel: right paw, then left paw 0.9 s later, each sending a ring. He does it twice: once
// shortly after the orb nearest to him is taken, and once near the end, when everyone is already
// waiting inside the blue square. The blue square protects from everything, rings included.
// Ring speed: the Draupnir's own (WAVE.speed, 155; user, 2026-11-30: 290 looked far too fast here).
const board2Boss={x:center.x,y:center.y+boardHalf+200};
// Ludra faces north, so his right paw is the east one; rings alternate right, left.
const board2Paws=[1,-1].map(s=>({x:board2Boss.x+s*76,y:board2Boss.y-53}));
// The rings start almost under Ludra's middle (as in the Draupnir): two rings from centres 152 apart
// would nearly overlap on one side.
let boardKind=0;
const wavesOf=kind=>boardKinds[kind].waves.map(start=>({start,gold:start+.5,lock:start+1.15,strike:start+2.2}));
let waves=wavesOf(0);
const puddle={radius:45,damage:80,letGo:.8}, redTick={every:.4,damage:10};
// An orb that touches the floor wipes the raid (user, 2026-11-29): it has to be caught in the air,
// so `gone` is the landing itself. Recordings 23-35-20 and 23-38-24 (Codex): the green landing ring shows
// about 1.15 s before the first circle, and the orb is taken in the air about 6.1 s after the ring.
const boardOrbs={spawn:3.2,ground:9.4,gone:9.4,height:380,radius:40,side:boardHalf+75,speed:190};
const beam={warn:6.95,warnEnd:7.35,from:8.2,to:10.3,half:88,perch:boardHalf*Math.SQRT2+140};
// The usual raid plan for ten players. Healers take the outer columns from a corner: one circle, then
// the orb, then two more tiles in a straight line. Everyone else takes one inner column and walks away
// from the middle. `cells` holds the tile for each wave (null = drop the circle off the plan).
// Rows count from the far (north) side.
const lane=(col,rows)=>rows.map(row=>row==null?null:row*6+col);
// This is the older "columns" plan, kept as its own drill (boardL / board2L).
const laneSlots=[
 {num:5,label:"P1 H1",healer:true,cells:lane(0,[5,null,4,3])},
 ...[1,2,3,4].map((col,n)=>({num:n+1,label:"P1 "+(n?"D"+(n+1):"T1"),cells:lane(col,[3,4,5,null])})),
 ...[1,2,3,4].map((col,n)=>({num:n+6,label:"P2 "+(n?"D"+(n+1):"T1"),cells:lane(col,[2,1,0,null])})),
 {num:10,label:"P2 H1",healer:true,cells:lane(5,[0,null,1,2])}
].map(s=>({...s,name:String(s.num)}));
// Healers take the two corner lanes (and their side orb); the ranged DPS takes an outer inner lane.
const roleSlot={Healer:0,Templar:1,Gladiador:2,Melee:3,Ranged:4};
// ---- Main plan, "corners" (the user's drawing). Eight players start in pairs on the four corners
// (one on the corner tile, one on the tile beside it) and two in the middle. Every circle each pair
// steps one dark tile forward, side by side, towards the next corner (clockwise): 1-2 walk towards
// 3-4, 3-4 towards 5-6, 5-6 towards 7-8, 7-8 towards 1-2. So the board is uncovered little by little
// in a pinwheel and nobody ever steps on a red tile. 9 and 0 start in the middle and swap rows (one
// goes up, the other down). Two circles on the plan, then everyone goes into the blue square for the
// last two (a third step would close the dark paths to the middle). Whoever walks the outer edge
// fetches the orbs.
// Which screen corner of the drawing is which compass corner is our choice: the drawing's near corner
// is south-east here, and clockwise is seen from above.
const cornerStart=[[[5,5],[5,4]],[[0,5],[1,5]],[[0,0],[0,1]],[[5,0],[4,0]]];   // SE, SW, NW, NE: [outer, inner] as [col,row]
const cornerStep=[[-1,0],[0,-1],[1,0],[0,1]];                                // west, north, east, south
const cornerPairs=[["1","2"],["3","4"],["6","5"],["7","8"]];
const cornerSlots=[
 ...[0,1,2,3].flatMap(c=>[0,1].map(m=>({corner:c,holder:m===0,name:cornerPairs[c][m]}))),
 {mid:0,name:"9"},{mid:1,name:"0"}
].sort((p,q)=>"1234567890".indexOf(p.name)-"1234567890".indexOf(q.name)).map((s,n)=>({...s,num:n+1,label:s.mid!=null?"meio":s.holder?"borda":"dupla"}));
// Healer = 3 and ranged = 7: they walk the west and east edges and fetch on both boards.
// Melee DPS = 2, Templar = 9, Gladiador = 0.
const cornerRole={Healer:2,Ranged:6,Melee:1,Templar:8,Gladiador:9};
const midTiles=[[20,14],[15,21]];   // 9: (2,3) then up to (2,2); 0: (3,2) then down to (3,3)
let boardCorners=true,slots=cornerSlots;
// Tiles each slot drops its circles on; null = that circle goes into the blue square.
function cornerCells(s,rot){
 return [0,1,2,3].map(k=>{
  if(s.mid!=null)return k<2&&k<rot?midTiles[s.mid][k]:null;
  if(k>=rot||(boardKind&&s.holder&&k>0))return null;
  const [col,row]=cornerStart[s.corner][s.holder?0:1],[dc,dr]=cornerStep[s.corner];
  return (row+dr*k)*board.size+col+dc*k;
 });
}
// Board orbs of the second board in order [SW,NE,SE,NW]; compass corners [SE,SW,NW,NE].
const cornerOrb=[2,0,3,1];
// Which orb a slot fetches (-1 = none). First board: the two who walk the west and east edges (3 and
// 7) reveal their two tiles and then step out to the side orb. Second board: each outer walker takes
// the orb outside the corner they started from; the recordings show those players reveal only one
// tile (the first circle) before running for the orb, and the second circle follows them out there.
function orbOf(s){
 if(!s.holder)return -1;
 return boardKind?cornerOrb[s.corner]:s.corner===1?0:s.corner===3?1:-1;
}
// Every tile a slot would uncover in order if the search went on (k = 0..3). Corner pairs keep walking
// their edge (the eight of them cover the two outer rings); 9 and 0 take the four middle tiles. On the
// second board the outer walkers spend their second circle out by the orb (null here), so their last
// edge tile is left over and 9 and 0 take those with their third and fourth circles.
function searchTiles(s){
 const step=(sl,k)=>{const [col,row]=cornerStart[sl.corner][sl.holder?0:1],[dc,dr]=cornerStep[sl.corner];return (row+dr*k)*board.size+col+dc*k};
 if(s.mid==null)return boardKind&&s.holder?[step(s,0),null,step(s,1),step(s,2)]:[0,1,2,3].map(k=>step(s,k));
 const left=boardKind?cornerSlots.filter(q=>q.holder).map(q=>step(q,3)):[],me=cellCenter(midTiles[s.mid][1]);
 left.sort((a,b)=>Math.hypot(cellCenter(a).x-me.x,cellCenter(a).y-me.y)-Math.hypot(cellCenter(b).x-me.x,cellCenter(b).y-me.y));
 // Split the leftovers: 9 takes the west ones, 0 the east ones.
 const mine=left.filter(c=>(c%board.size<3)===(s.mid===0));
 return [...midTiles[s.mid],mine[0]??null,mine[1]??null];
}
function buildCorners(){
 const me=cornerRole[$("role").value]??1,others=slots.filter((_,n)=>n!==me);
 // The blue tile can be any of the 36 and nobody knows which until a circle's lightning lands on it
 // (user, 2026-11-30). So the raid keeps uncovering new tiles, one per circle, until the blue one
 // shows; the circles after that go into the blue square. The plan's first two circles are a little
 // less likely to find it (weight 0.8 against 1), so the board tends to last longer. Rarely it shows
 // so late, or so walled in by red, that there is no time left: that is wanted.
 const seq=slots.map(searchTiles);
 const early=new Set(seq.flatMap(q=>q.slice(0,2).filter(c=>c!=null)));
 const weight=c=>early.has(c)?.8:1,total=Array.from({length:36},(_,c)=>weight(c)).reduce((a,b)=>a+b);
 let roll=Math.random()*total,safe=0;
 for(let c=0;c<36;c++){roll-=weight(c);if(roll<0){safe=c;break}}
 let found=seq.reduce((b,q)=>{const k=q.indexOf(safe);return k>=0?Math.min(b,k):b},4);
 slots.forEach((s,n)=>{s.cells=seq[n].map((c,k)=>k<=found?c:null)});
 const reach=boardHalf+75;
 const orbs=boardKind?[[-1,1],[1,-1],[1,1],[-1,-1]].map(([sx,sy])=>({x:center.x+sx*reach,y:center.y+sy*reach})):[-1,1].map(side=>({x:center.x+side*boardOrbs.side,y:center.y}));
 const corner=Math.floor(Math.random()*4),dir={x:(corner&1?1:-1)*Math.SQRT1_2,y:(corner&2?1:-1)*Math.SQRT1_2};
 const home=cellCenter(safe),arrive=orbs.map(()=>Infinity);
 const paths=others.map((s,a)=>{
  const path=[];let at=cellCenter(s.cells[0]);
  const leg=(to,leave,end)=>{end=Math.max(end,leave+.1);path.push([leave,end,at,to]);at=to;return end};
  // Right after a circle lets go, walk to the next tile to uncover. The orb runners fetch their orb
  // on the way (first board: between the second and third circles; second board: instead of the
  // second circle) and catch it in the air, a moment before it would land.
  let free=waves[0].lock+.1;const k=orbOf(s),orbWave=boardKind?1:2;
  for(let w=1;w<4&&w<=found;w++){
   if(k>=0&&w===orbWave){free=leg(orbs[k],Math.max(free,boardOrbs.ground-1.8),boardOrbs.ground-.35);arrive[k]=free}
   if(s.cells[w]!=null)free=leg(cellCenter(s.cells[w]),free+.05,Math.max(free+.85,Math.min(free+1.6,waves[w].lock-.3)));
   free=waves[w].lock+.1;
  }
  if(k>=0&&arrive[k]===Infinity){free=leg(orbs[k],Math.max(free,boardOrbs.ground-1.8),boardOrbs.ground-.35);arrive[k]=free;free+=.1}
  // Into the blue square once its tile has been revealed.
  if(found<4){const spot={x:home.x+(a%3-1)*28,y:home.y+(Math.floor(a/3)-1)*28},go=Math.max(free,waves[found].strike+.05);leg(spot,go,go+1.6)}
  return path;
 });
 const mineOrb=orbOf(slots[me]);
 if(mineOrb>=0)arrive[mineOrb]=Infinity;
 return {me,cells:slots[me].cells,safe,orbs,mineOrb,arrive,others,paths,dir,found};
}
function numName(num){const s=slots.find(q=>q.num===num);return s?s.name:""}
// Only each player's starting tile carries a number (0 = no number); the raid knows which lanes walk
// north and which walk south. Ranged players usually fetch blue orbs; on this first board only the
// healers do. A later, harder board will send more people to the orbs.
const cellOwner=Array(36).fill(0);
function ownCells(){cellOwner.fill(0);for(const s of slots)cellOwner[s.cells[0]]=s.num}
let boardHp,boardLocks,boardMine,boardTick,boardStruck,boardPlan;
// ---- Hard: the red ring (src/mechanics/links.js) follows some players for the whole board, from the
// moment the grid lights up until the blast. The user remembers five on the first board and everyone on
// the second (2026-12-01; the recording shows at least three at once and someone beside a ringed player
// without one). Which five is rolled per run, the trainee included.
let boardHard=false,boardRinged=[],boardRing={next:0};
function rollRings(){
 const n=slots.length,all=Array.from({length:n},(_,k)=>k);
 if(boardKind)return all.map(()=>true);
 for(let k=n-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[all[k],all[j]]=[all[j],all[k]]}
 const pick=new Set(all.slice(0,5));return all.map((_,k)=>pick.has(k));
}
// Slot index of ally a (the allies are every slot but the trainee's, in order).
function allySlot(a){return a<boardPlan.me?a:a+1}
// The ring goes away while its player stands inside the revealed blue square (recording 14-17-54:
// the Templar steps into it at 21.6 s and his ring fades out by 21.8 s, while the cleric outside keeps
// hers), and the blue square shields from everything (user), so nobody inside is hurt by a ring.
function inBlueAt(p){return cellAt(p.x,p.y)===boardPlan.safe&&revealedCells()[boardPlan.safe]}
// Everyone for the ring check, the trainee first: [{p, ring}].
function ringPeople(){
 const person=(p,marked)=>({p,ring:marked&&!inBlueAt(p)});
 return [person({x,y},boardRinged[boardPlan.me]),...boardPlan.paths.map((_,a)=>person(boardAllyAt(a,t),boardRinged[allySlot(a)]))];
}
function redRingsOn(){return boardHard&&t>=0&&t<board.blast}
function cellCenter(i){
 return {x:center.x-boardHalf+(i%board.size+.5)*board.cell,y:center.y-boardHalf+(Math.floor(i/board.size)+.5)*board.cell};
}
function cellAt(px,py){
 const col=Math.floor((px-center.x+boardHalf)/board.cell),row=Math.floor((py-center.y+boardHalf)/board.cell);
 return col<0||row<0||col>=board.size||row>=board.size?-1:row*board.size+col;
}
// Second board: everyone uncovers one tile with the first circle and the blue tile is among those.
// Four players (the two healers and two more) then run to the orbs outside the corners; the rest drop
// their second circle just outside the board. Everybody ends up inside the blue square.
const orbFetcher={0:0,9:1,4:2,5:3};
function buildBoard2(){
 const me=roleSlot[$("role").value]??3,first=s=>({...s,cells:[s.cells[0],null,null,null]});
 const others=slots.filter((_,n)=>n!==me).map(first),safe=slots[Math.floor(Math.random()*slots.length)].cells[0];
 const reach=boardHalf+75,orbs=[[-1,1],[1,-1],[1,1],[-1,-1]].map(([sx,sy])=>({x:center.x+sx*reach,y:center.y+sy*reach}));
 const corner=Math.floor(Math.random()*4),dir={x:(corner&1?1:-1)*Math.SQRT1_2,y:(corner&2?1:-1)*Math.SQRT1_2};
 const home=cellCenter(safe),arrive=orbs.map(()=>Infinity),timing=boardKinds[1].orbs;
 const paths=others.map((s,a)=>{
  const path=[];let at=cellCenter(s.cells[0]);
  const leg=(to,leave,end)=>{path.push([leave,Math.max(end,leave+.1),at,to]);at=to;return Math.max(end,leave+.1)};
  const k=orbFetcher[slots.findIndex(q=>q.num===s.num)];let free=waves[0].strike+.2;
  if(k!=null){leg(orbs[k],free,timing.ground-.4);arrive[k]=timing.ground-.4;free=Math.max(timing.ground+.1,waves[1].lock+.15)}
  else{
   // Step straight out over the nearest north or south edge.
   const south=at.y>center.y,out={x:at.x,y:center.y+(south?1:-1)*(boardHalf+60+(a%2)*45)};
   leg(out,free,waves[1].start+.9);free=waves[1].lock+.15;
  }
  const spot={x:home.x+(a%3-1)*28,y:home.y+(Math.floor(a/3)-1)*28};
  leg(spot,free,waves[2].start+.9);
  return path;
 });
 const mineOrb=orbFetcher[me]??-1;
 if(mineOrb>=0)arrive[mineOrb]=Infinity;
 return {me,cells:first(slots[me]).cells,safe,orbs,mineOrb,arrive,others,paths,dir};
}
function buildBoard(){
 if(boardCorners)return buildCorners();
 if(boardKind)return buildBoard2();
 const me=roleSlot[$("role").value]??3,others=slots.filter((_,n)=>n!==me);
 // The blue tile is always one the plan reveals by the third wave, so there is time to reach it.
 const early=slots.flatMap(s=>s.cells.slice(0,3)).filter(c=>c!=null),safe=early[Math.floor(Math.random()*early.length)];
 const orbs=[-1,1].map(side=>({x:center.x+side*boardOrbs.side,y:center.y}));
 const corner=Math.floor(Math.random()*4),dir={x:(corner&1?1:-1)*Math.SQRT1_2,y:(corner&2?1:-1)*Math.SQRT1_2};
 const home=cellCenter(safe),arrive=orbs.map(()=>Infinity);
 const paths=others.map((s,a)=>{
  const path=[];let at=cellCenter(s.cells[0]),free=waves[0].strike+.2;
  const leg=(to,leave,end)=>{path.push([leave,Math.max(end,leave+.1),at,to]);at=to;return Math.max(end,leave+.1)};
  const k=s.cells[0]%6?1:0;
  s.cells.forEach((c,w)=>{
   if(!w)return;
   if(c!=null)leg(cellCenter(c),free,waves[w].start+.8);
   else if(s.healer){leg(orbs[k],free,waves[w].start+.6);arrive[k]=boardOrbs.ground-.3}
   free=Math.max(waves[w].strike+.2,s.healer&&c==null?boardOrbs.ground+.1:0);
   if(s.healer&&c==null)free=boardOrbs.ground+.1;
  });
  if(!s.healer)free=waves[2].strike+.2;
  const spot={x:home.x+(a%3-1)*28,y:home.y+(Math.floor(a/3)-1)*28};
  leg(spot,free,Math.min(free+Math.hypot(spot.x-at.x,spot.y-at.y)/boardOrbs.speed,board.cast-.5));
  return path;
 });
 // The trainee's orb is only spoken for when the trainee is not the healer on that side.
 const mineOrb=slots[me].healer?(slots[me].cells[0]%6?1:0):-1;
 if(mineOrb>=0)arrive[mineOrb]=Infinity;
 return {me,cells:slots[me].cells,safe,orbs,mineOrb,arrive,others,paths,dir};
}
function boardAllyAt(a,time){return walkPath(cellCenter(boardPlan.others[a].cells[0]),boardPlan.paths[a],time)}
function scoreBoard(){
 return (boardPlan.mineOrb>=0?"Bola azul · "+(boardMine?1:0)+" / 1   ·   ":"")+"Você é o "+slots[boardPlan.me].name+"   ·   Vida · "+Math.max(0,Math.round(boardHp))+"%";
}
// Circle centres of one wave: they follow each player until the circle lets go, then stay put.
function puddlePoints(k){
 const time=Math.min(t,waves[k].lock);
 return [boardLocks[k]??{x,y},...boardPlan.paths.map((_,a)=>boardAllyAt(a,time))];
}
// Fill of the inner disc: 80% when it lets go, full when the lightning lands.
function puddleFill(w){return t<w.lock?puddle.letGo*progress(t,w.start,w.lock):puddle.letGo+(1-puddle.letGo)*progress(t,w.lock,w.strike)}
function revealedCells(time=t){
 const shown=Array(board.size*board.size).fill(false);
 waves.forEach((w,k)=>{
  if(time<w.strike)return;
  for(const s of boardPlan.others)if(s.cells[k]!=null)shown[s.cells[k]]=true;
  const mine=boardLocks[k]&&cellAt(boardLocks[k].x,boardLocks[k].y);
  if(mine!=null&&mine>=0)shown[mine]=true;
 });
 return shown;
}
function boardOrb(k){const o=boardPlan.orbs[k];return {x:o.x,y:o.y,spawn:boardOrbs.spawn,ground:boardOrbs.ground,radius:boardOrbs.radius}}
function boardOrbGone(k){return t>=boardOrbs.gone||t>=boardPlan.arrive[k]||(!!boardMine&&boardMine.k===k)}
function inBeam(px,py){
 const dx=px-center.x,dy=py-center.y,d=boardPlan.dir;
 return Math.abs(dx*d.y-dy*d.x)<=beam.half&&dx*d.x+dy*d.y<=beam.perch;
}
function inBlueSquare(){return cellAt(x,y)===boardPlan.safe&&revealedCells()[boardPlan.safe]}
function hurtBoard(amount,cause){
 boardHp-=amount;$("score").textContent=scoreBoard();
 if(boardHp<=0)feedback=cause;
}
// The tile the trainee should reveal with the current or next circle (-1 = none this wave).
function boardGoal(){const k=waves.findIndex(w=>t<w.strike);return k<0?-1:boardPlan.cells[k]??-1}

defineStage({
 id:"board",
 // options: kind 0 = first board, 1 = second board; corners = the main "corners" plan (else columns).
 reset(o){
  boardKind=o.kind||0;boardCorners=!!o.corners;slots=boardCorners?cornerSlots:laneSlots;
  if(boardCorners)slots.forEach(s=>{s.cells=cornerCells(s,2)});ownCells();
  const kind=boardKinds[boardKind];waves=wavesOf(boardKind);Object.assign(board,{cast:kind.cast,blast:kind.blast,end:kind.end});Object.assign(boardOrbs,kind.orbs);
  boardHp=100;boardLocks=waves.map(()=>null);boardMine=null;boardTick=0;boardStruck=0;boardPlan=buildBoard();
  boardHard=isHard();boardRinged=rollRings();boardRing={next:0};
 },
 save:()=>({boardHp,boardLocks:boardLocks.map(p=>p&&{...p}),boardMine:boardMine&&{...boardMine},boardTick,boardStruck,ring:boardRing.next}),
 load(s){boardHp=s.boardHp;boardLocks=s.boardLocks.map(p=>p&&{...p});boardMine=s.boardMine&&{...s.boardMine};boardTick=s.boardTick;boardStruck=s.boardStruck;boardRing={next:s.ring}},
 intro:()=>boardCorners?(boardKind?"Segundo tabuleiro: cada dupla avança uma casa por círculo rumo à próxima quina, 9 e 0 trocam no meio, quem anda pela borda pega a bola da quina e todos terminam no quadrado azul.":"Tabuleiro: cada dupla avança uma casa por círculo rumo à próxima quina (sentido horário), 9 e 0 trocam no meio, ninguém pisa em casa vermelha e todos terminam no quadrado azul."):boardKind?"Segundo tabuleiro: um círculo na sua casa, quatro bolas azuis nas quinas, ondas do Ludra para pular e todos no quadrado azul no fim.":"O chão vira tabuleiro. Revele casas com os círculos, pegue uma bola azul e termine no quadrado azul.",
 score:scoreBoard,
 hp:()=>Math.max(0,Math.min(100,boardHp)),
 end:()=>board.end,
 // First board: Ludra leaves the board for the corner he will breathe from. Second board: he stays on
 // the edge, as always.
 spot(){
  if(boardKind)return board2Boss;
  const f=progress(t,3.6,5),s=f*f*(3-2*f)*beam.perch;
  return {x:center.x+boardPlan.dir.x*s,y:center.y+boardPlan.dir.y*s};
 },
 facing(){
  if(boardKind)return Math.PI;
  if(t<3.6)return 0;
  return Math.PI/2-Math.atan2(-boardPlan.dir.y,-boardPlan.dir.x);
 },
 flight:()=>boardKind?0:160*Math.sin(Math.PI*progress(t,3.6,5)),
 // Second board: Ludra stays on the edge and slams like after Zikel, twice: right paw, then left.
 slams:()=>boardKinds[boardKind].rings.flatMap(at=>edgePawPair(board2Boss,at).map(s=>({...s,warn:true}))),
 // The blue square protects from everything, rings included.
 waveImmune:inBlueSquare,
 people:()=>boardPlan.paths.map((_,a)=>({...boardAllyAt(a,t),body:PERSON_TINTS[a]})),
 orbs:()=>t<boardOrbs.spawn?[]:boardPlan.orbs.map((_,k)=>k).filter(k=>!boardOrbGone(k)).map(boardOrb),
 step(){
  if(feedback)return;
  const shieldUp=shielded(),safe=boardPlan.safe;
  let shown=revealedCells(),cell=cellAt(x,y),inBlue=cell===safe&&shown[safe];
  waves.forEach((w,k)=>{
   if(!boardLocks[k]&&t>=w.lock)boardLocks[k]={x,y};
   if(boardStruck===k&&t>=w.strike){
    boardStruck++;
    // The blue square shields whoever is inside it (user: it is always safe), including the strike
    // that reveals it.
    if(!shieldUp&&!(cell===safe&&revealedCells(w.strike+.01)[safe])&&puddlePoints(k).some(p=>Math.hypot(x-p.x,y-p.y)<=puddle.radius))
     hurtBoard(puddle.damage,"Os raios dos círculos zeraram sua vida. Quando o círculo solta de você, saia de cima.");
   }
  });
  if(feedback)return;
  if(!boardKind&&t>=beam.from&&t<beam.to&&inBeam(x,y)&&!(cell===safe&&shown[safe])){feedback="A baforada do Ludra cortou o tabuleiro de quina a quina e pegou você. Ela mata na hora e não pode ser bloqueada.";return}
  shown=revealedCells();inBlue=cell===safe&&shown[safe];
  // Hard: someone inside a red ring, the trainee's or another's, hurts on every tick (not inside the
  // blue square: the ring goes away there and the square shields from everything).
  const ringTouch=redRingsOn()&&!inBlue&&ringTouching(ringPeople());
  if(ringTouch)ringDamage(true,boardRing,n=>hurtBoard(n,"Os anéis vermelhos zeraram sua vida. Ninguém pode ficar dentro do anel de outro jogador: espalhe-se. Dentro do quadrado azul o anel some e não dá dano."));
  if(feedback)return;
  // Red tiles keep burning until the final blast (crossing them while Ludra charges still hurts).
  if(t<board.blast&&cell>=0&&shown[cell]&&cell!==safe&&t>=boardTick){
   boardTick=t+redTick.every;
   if(!shieldUp)hurtBoard(redTick.damage,"As casas vermelhas zeraram sua vida. Dê a volta por fora do tabuleiro.");
   if(feedback)return;
  }
  const needOrb=boardPlan.mineOrb>=0;
  if(needOrb&&!boardMine&&t>=boardOrbs.spawn&&t<boardOrbs.gone&&touchingOrb(boardOrb(boardPlan.mineOrb))){boardMine={k:boardPlan.mineOrb,at:t};$("score").textContent=scoreBoard()}
  if(needOrb&&!boardMine&&t>=boardOrbs.gone){feedback="A bola azul tocou o chão: wipe. "+(boardCorners?(boardKind?"Quem anda pela borda revela só a primeira casa e corre para a bola fora da quina onde começou; pule para pegar antes de ela cair.":"Quem anda pela borda oeste ou leste revela duas casas e sai para a lateral; pule para pegar a bola antes de ela cair."):boardKind?"São quatro bolas, uma em cada quina do tabuleiro; pegue a sua no ar.":"O healer precisa estar na lateral e pegar a bola no ar.");return}
  // What counts is being inside the blue square when the blast lands; the cast bar is the time to get
  // there (the blue tile can show as late as the last circle).
  if(t>=board.blast&&t<board.blast+.3){
   if(!shown[safe]){feedback=boardKind||boardCorners?"Ninguém revelou a casa azul: o círculo que devia cair nela era o seu, o do "+slots[boardPlan.me].name+" (a casa com moldura amarela).":"Ninguém revelou a casa azul: ela estava na sua fileira, a do "+slots[boardPlan.me].name+".";return}
   if(!inBlue){feedback="A explosão pegou você fora do quadrado azul.";return}
  }
  const ringNote=!redRingsOn()||inBlue?"":ringTouch?" · ANEL ENCOSTANDO, afaste-se!":boardRinged[boardPlan.me]?" · Anel vermelho em você: ninguém pode encostar (no quadrado azul ele some).":"";
  const tell=text=>say(text+ringNote);
  const wave=waves.find(w=>t>=w.start&&t<w.strike),goal=boardGoal(),me=slots[boardPlan.me];
  const rings=boardKinds[boardKind].rings,ringsOn=rings.length&&t>=rings[0]-.6&&!wavesDone();
  const route=boardKind&&me.holder?"Você anda pela borda: revele só a primeira casa, depois corra para a bola fora da sua quina e pegue no ar.":me.mid!=null?"9 e 0 trocam de fileira (um sobe, o outro desce) e depois esperam no quadrado azul.":"A cada círculo sua dupla avança uma casa escura rumo à próxima quina, lado a lado. Nunca pise em casa vermelha.";
  const jumpC=ringsOn&&!inBlue?" Patada do Ludra · pule as duas ondas!":"";
  if(t>=board.cast)tell(inBlue?"Fique dentro do quadrado azul até a explosão!":"Ludra carregando a explosão · corra para o quadrado azul!");
  else if(boardCorners){
   const beamOn=!boardKind&&t>=beam.warn&&t<beam.to;
   if(beamOn)tell(t<beam.from?"Faixa laranja de quina a quina · a baforada vem por ali, saia da diagonal!":"Baforada do Ludra · mata na hora, não bloqueia!");
   else if(t<waves[0].start)tell("Você é o "+me.name+". Comece na casa "+me.name+". "+route);
   else if(wave&&t>=wave.lock)tell((inBlue?"Dentro do quadrado azul o raio não pega.":"O círculo soltou de você · saia de cima antes do raio!")+jumpC);
   else if(wave&&goal>=0)tell("Círculo em você · fique na casa com moldura amarela até ele soltar."+jumpC);
   else if(needOrb&&!boardMine&&t>=boardOrbs.ground-2.5)tell((boardKind?"Borda · pegue a bola azul fora da quina onde você começou!":"Borda · saia para a lateral, pegue a bola azul e depois vá para o quadrado azul!")+jumpC);
   else if(wave)tell((shown[safe]?"Último(s) círculo(s) · leve para dentro do quadrado azul, lá o raio não pega.":"Solte este círculo fora do tabuleiro.")+jumpC);
   else tell((goal>=0?"Avance para a casa com moldura amarela. "+route:"Vá para o quadrado azul sem pisar nas vermelhas.")+jumpC);
  }
  else if(boardKind){
   const jump=ringsOn&&!inBlue?" Patada do Ludra · pata direita e depois esquerda, pule as duas ondas!":"";
   if(t<waves[0].start)tell("Segundo tabuleiro · você é o "+me.num+" ("+me.label+"). O primeiro círculo vai na casa "+me.num+".");
   else if(wave&&t>=wave.lock)tell((inBlue?"Dentro do quadrado azul o raio não pega.":"O círculo soltou de você · saia de cima antes do raio!")+jump);
   else if(wave&&goal>=0)tell("Círculo em você · leve-o para a casa com moldura amarela.");
   else if(needOrb&&!boardMine)tell("Healer · sua bola azul cai fora do tabuleiro, na quina mais perto de você. Vá para lá!"+jump);
   else if(wave)tell((shown[safe]?"Solte este círculo fora do tabuleiro ou fique dentro do quadrado azul.":"Solte este círculo fora do tabuleiro.")+jump);
   else tell((shown[safe]?"Vá para o quadrado azul por fora, evitando as casas vermelhas.":"Casas vermelhas dão dano.")+jump);
  }
  else if(t>=beam.warn&&t<beam.to)tell(t<beam.from?"Faixa laranja de quina a quina · a baforada vem por ali, saia da diagonal!":"Baforada do Ludra · mata na hora, não bloqueia!");
  else if(wave&&t>=wave.lock)tell("O círculo soltou de você · saia de cima antes do raio!");
  else if(wave)tell(goal>=0?"Círculo em você · leve-o para a casa com moldura amarela.":needOrb&&!boardMine?"Solte este círculo fora do tabuleiro e espere a bola azul na lateral.":"Sem casa nesta rodada · solte o círculo fora do tabuleiro ou numa casa já vermelha.");
  else if(t<waves[0].start)tell("Você é o "+me.num+" ("+me.label+"). Comece na casa "+me.num+" e siga em linha reta, uma casa por círculo.");
  else if(needOrb&&!boardMine&&t>=waves[0].strike&&goal<0)tell("Healer · vá para a lateral e pegue a bola azul quando ela cair.");
  else if(shown[safe]&&goal<0)tell("Vá para o quadrado azul por fora, evitando as casas vermelhas.");
  else tell("Casas vermelhas dão dano. Prepare o próximo círculo na casa seguinte da sua fileira.");
  if(t>=board.end&&height()===0)win("Tabuleiro superado!");
 },
 scene(scene){
  const group=new THREE.Group();scene.add(group);
  const tile=new THREE.PlaneGeometry(board.cell-7,board.cell-7);
  const cells=Array.from({length:board.size*board.size},(_,i)=>{
   const m=floor(group,tile,0xcdb8ff,.34,2),c=cellCenter(i);m.position.set(c.x,1.2,c.y);return m;
  });
  // Labels change with the plan (columns or corners), so every tile gets a sprite and picks its text each frame.
  const cellNumbers=cellOwner.map((_,i)=>{const s=makeLabel(group,"1",46),c=cellCenter(i);s.position.set(c.x,9,c.y);return s});
  const tags=laneSlots.map(()=>makeLabel(group,"1",30));
  // Bright seams between tiles and around the board.
  const seams=floor(group,new THREE.PlaneGeometry(2*boardHalf+8,2*boardHalf+8),0xf1e2ff,.6,1);seams.position.set(center.x,.8,center.y);
  const reach=board.cell/2-4;
  const goal=floor(group,new THREE.RingGeometry((reach-7)*Math.SQRT2,reach*Math.SQRT2,4,1),0xffe45c,.9,4);goal.rotation.z=Math.PI/4;
  const pillar=shape(group,new THREE.BoxGeometry(board.cell-4,230,board.cell-4),0x58b8ff,.2,10);
  const circle=new THREE.CircleGeometry(puddle.radius,48),ring=new THREE.RingGeometry(puddle.radius-2.5,puddle.radius,48);
  const puddles=Array.from({length:slots.length},()=>({
   edge:floor(group,ring,0xffffff,.95,6),fill:floor(group,circle,0xffffff,.4,5),bolt:shape(group,new THREE.CylinderGeometry(3,18,260,7),0xdb9cff,.95,10)
  }));
  // Hard: the thick red-orange ring around each marked player.
  const ringGeo=new THREE.RingGeometry(RING.radius-9,RING.radius,48);
  const rings=Array.from({length:slots.length},()=>floor(group,ringGeo,0xff2b2b,.9,7));
  const span=2*beam.perch+200;
  const band=floor(group,new THREE.PlaneGeometry(span,2*beam.half),0xffa94c,.5,3);
  const ray=shape(group,new THREE.CylinderGeometry(34,34,span,16,1,true),0xcff4ff,.75,10);
  const doom=shape(group,new THREE.SphereGeometry(1,24,16),0xff4fc4,.5,10);
  const flash=floor(group,new THREE.CircleGeometry(900,48),0xffd9f4,.7,10);flash.position.set(center.x,3,center.y);
  const up=new THREE.Vector3(0,1,0);
  return ()=>{
   const shown=revealedCells(),safe=boardPlan.safe,lit=progress(t,0,.4),mine=slots[boardPlan.me].num;
   seams.material.opacity=.6*lit;
   // Every dark tile keeps the same light lilac so none of them looks special.
   cells.forEach((m,i)=>{
    if(!shown[i]){m.material.color.set(0xcdb8ff);m.material.opacity=.5*lit}
    else if(i===safe){m.material.color.set(0x2f8dff);m.material.opacity=.9}
    else{m.material.color.set(0xff2f55);m.material.opacity=.85}
    const label=cellNumbers[i];label.visible=!!cellOwner[i]&&!shown[i]&&t<board.cast;if(!label.visible)return;
    relabel(label,numName(cellOwner[i]));
    const own=cellOwner[i]===mine;label.material.color.set(own?0xffe45c:0xffffff);label.material.opacity=own?1:.55;
   });
   const next=boardGoal();goal.visible=next>=0;
   if(next>=0){const c=cellCenter(next);goal.position.set(c.x,1.6,c.y);goal.material.opacity=.55+.35*Math.sin(t*6)}
   // The blue pillar rises only once the blue tile is revealed (user: no hint before that).
   const home=cellCenter(safe);
   pillar.visible=shown[safe];pillar.position.set(home.x,115,home.y);
   const k=waves.findIndex(w=>t>=w.start&&t<w.strike+.35),w=waves[k],points=w?puddlePoints(k):[];
   puddles.forEach(({edge,fill,bolt},j)=>{
    const warn=!!w&&t<w.strike;
    edge.visible=fill.visible=warn;bolt.visible=!!w&&!warn;
    if(!w)return;
    const {x:px,y:py}=points[j],tone=t>=w.lock?0xff7a1c:t>=w.gold?0xffc050:0xffffff;
    edge.position.set(px,2.4,py);fill.position.set(px,2.2,py);bolt.position.set(px,130,py);
    fill.scale.setScalar(Math.max(.001,puddleFill(w)));
    edge.material.color.set(tone);fill.material.color.set(tone);fill.material.opacity=t>=w.lock?.6:.4;
   });
   const d=boardPlan.dir,firing=t>=beam.from&&t<beam.to,mid=beam.perch-span/2;
   band.visible=!boardKind&&((t>=beam.warn&&t<beam.warnEnd)||firing);band.position.set(center.x+d.x*mid,1.9,center.y+d.y*mid);
   band.rotation.z=-Math.atan2(d.y,d.x);band.material.color.set(firing?0x9fe8ff:0xffa94c);band.material.opacity=firing?.45:.5;
   ray.visible=!boardKind&&firing;ray.position.set(center.x+d.x*mid,60,center.y+d.y*mid);
   ray.quaternion.setFromUnitVectors(up,new THREE.Vector3(d.x,0,d.y));
   const people=redRingsOn()?ringPeople():[];
   rings.forEach((m,j)=>{const q=people[j];m.visible=!!q&&q.ring;if(m.visible){m.position.set(q.p.x,2.6,q.p.y);m.material.opacity=.75+.2*Math.sin(t*7+j)}});
   let a=0;
   slots.forEach((s,n)=>{
    const me=n===boardPlan.me,p=me?{x,y}:boardAllyAt(a++,t);
    relabel(tags[n],s.name);tags[n].position.set(p.x,50+(me?height()*49:0),p.y);tags[n].material.color.set(me?0xffe45c:0xffffff);
   });
   const sphere=boardKinds[boardKind].sphere??board.cast,falling=progress(t,sphere,board.blast);
   doom.visible=t>=sphere&&t<board.blast;doom.scale.setScalar(120+200*falling);doom.position.set(center.x,820-520*falling,center.y);
   // On the second board the run goes on after the burst until the last ring has passed.
   flash.visible=boardKind?t>=board.blast&&t<board.blast+.6:(t>=board.cast&&t<board.cast+.25)||t>=board.blast;
  };
 },
 flat(){
  const shown=revealedCells(),safe=boardPlan.safe,h=board.cell/2-3,next=boardGoal(),mine=slots[boardPlan.me].num;
  for(let i=0;i<shown.length;i++){
   const c=cellCenter(i);
   polygon([[c.x-h,sy(c.y-h)],[c.x+h,sy(c.y-h)],[c.x+h,sy(c.y+h)],[c.x-h,sy(c.y+h)]],!shown[i]?"#cdb8ff77":i===safe?"#3aa0ffaa":"#ff2f5599",i===next?"#ffe45c":"#e9c8ff");
   if(cellOwner[i]&&!shown[i])label2D(numName(cellOwner[i]),c.x,c.y+10,cellOwner[i]===mine?"#8a6400":"#6b5a94",20);
  }
  const d=boardPlan.dir,firing=t>=beam.from&&t<beam.to;
  if(!boardKind&&((t>=beam.warn&&t<beam.warnEnd)||firing)){
   const far=-beam.perch-200,mid=(far+beam.perch)/2;
   strip2D(center.x+d.x*mid,center.y+d.y*mid,Math.atan2(d.y,d.x),(beam.perch-far)/2,beam.half,firing?"#9fe8ffaa":"#f7823466");
  }
  const k=waves.findIndex(w=>t>=w.start&&t<w.strike+.35),w=waves[k];
  if(w)for(const p of puddlePoints(k)){
   const fill=puddle.radius*puddleFill(w);
   if(t<w.strike){ring2D(p.x,p.y,puddle.radius,t>=w.lock?"#ff7a1c":"#e3a700");ellipse(p.x,sy(p.y),fill,fill*.7,"#ff9a2477")}
   else ring2D(p.x,p.y,puddle.radius,"#7a2fc0","#a64be399");
  }
  if(redRingsOn())for(const q of ringPeople())if(q.ring)ring2D(q.p.x,q.p.y,RING.radius,"#ff2b2b");
  let a=0;
  slots.forEach((s,n)=>{
   const me=n===boardPlan.me,p=me?{x,y}:boardAllyAt(a++,t);
   label2D(s.name,p.x,p.y-30+10,me?"#8a6400":"#2d3a66",20);
  });
 }
});
defineDrill({id:"board",card:"board",variant:"Plano das quinas",stage:"board",group:"Tabuleiro",name:"Tabuleiro",options:{kind:0,corners:true},
 summary:"Plano das quinas: cada dupla revela uma casa por círculo; baforada de quina a quina; bolas nas laterais; todos no quadrado azul.",
 hard:"um anel vermelho segue 5 jogadores sorteados (pode ser você) durante todo o tabuleiro: quem fica dentro do anel de alguém toma dano a cada 0,4 s; dentro do quadrado azul o anel some.",
 tags:["círculos","bolas","casa azul"]});
defineDrill({id:"boardL",card:"board",variant:"Colunas (antigo)",stage:"board",group:"Tabuleiro",name:"Tabuleiro em colunas",options:{kind:0,corners:false},
 summary:"O plano antigo: cada um segue a própria coluna, uma casa por círculo.",
 hard:"um anel vermelho segue 5 jogadores sorteados (pode ser você) durante todo o tabuleiro: quem fica dentro do anel de alguém toma dano a cada 0,4 s; dentro do quadrado azul o anel some.",
 tags:["plano antigo"]});
defineDrill({id:"board2",card:"board2",variant:"Plano das quinas",stage:"board",group:"Segundo tabuleiro",name:"Segundo tabuleiro",options:{kind:1,corners:true},
 summary:"Mais difícil: quatro bolas nas quinas, ondas de patada para pular e o quadrado azul no fim.",
 hard:"todo mundo tem um anel vermelho durante todo o tabuleiro: quem fica dentro do anel de alguém toma dano a cada 0,4 s; dentro do quadrado azul o anel some.",
 tags:["bolas","ondas","casa azul"]});
defineDrill({id:"board2L",card:"board2",variant:"Colunas (antigo)",stage:"board",group:"Segundo tabuleiro",name:"Segundo tabuleiro em colunas",options:{kind:1,corners:false},
 summary:"O segundo tabuleiro com o plano antigo das colunas.",
 hard:"todo mundo tem um anel vermelho durante todo o tabuleiro: quem fica dentro do anel de alguém toma dano a cada 0,4 s; dentro do quadrado azul o anel some.",
 tags:["plano antigo"]});
