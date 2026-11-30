"use strict";
// ---- Colour links: one mechanic for Zikel with colours, colours and pizza, and Ure's Area. ----
// Every player is red or blue; a red player close to a blue one gets linked to them and the link hurts
// on every tick, so the raid splits by colour. Link damage was cut 30% (user, 2026-11-30: in the game
// nobody dies that fast). Range and tick interval are estimates.
const LINK={range:160,tick:.4,damage:12.6};
// Every linked pair among `people` ([{p, blue, me}]) as [p, q, mine]: `mine` when one end is the trainee
// (the trainee must come first in the list).
function linkPairs(people){
 const pairs=[];
 for(let i=0;i<people.length;i++)for(let j=i+1;j<people.length;j++)
  if(people[i].blue!==people[j].blue&&Math.hypot(people[i].p.x-people[j].p.x,people[i].p.y-people[j].p.y)<LINK.range)pairs.push([people[i].p,people[j].p,!!people[i].me]);
 return pairs;
}
// Ticks link damage while the trainee is linked. `link` is the stage's {next} timer (rewind state);
// hurt(amount) applies it. Returns true when the trainee is linked right now.
function linkDamage(pairs,link,hurt){
 const mine=pairs.some(q=>q[2]);
 if(mine&&t>=link.next){link.next=t+LINK.tick;hurt(LINK.damage)}
 return mine;
}
