"use strict";
// ---- Colour links: one mechanic for Zikel with colours, colours and pizza, and Ure's Area. ----
// (Also the Hard red ring, below: the same kind of damage on every tick while two players are close.)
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

// ---- Hard: the red ring (board). A thick red-orange ring follows some players for the whole board
// (Hard recording 14-17-54, read by Claude and Codex, 2026-12-01: radius about half a tile, at least
// three at once, not on everyone on that board). Anyone inside a marked player's ring hurts on every
// tick. Inside the revealed blue square the ring goes away (same recording; user, 2026-12-01), so the
// stack in the square is safe; the stage decides who still has a ring. It is not a single
// hit, so neither the stance nor a dodge stops it. Tick and damage per tick are estimates the user
// approved (the recording's party bars drop 6 - 13% at a time as the raid closes in on the square).
const RING={radius:55,tick:LINK.tick,damage:10};
// `people` = [{p, ring}], the trainee first: true while the trainee is inside someone's ring or someone
// is inside the trainee's.
function ringTouching(people){
 const me=people[0];
 return people.slice(1).some(q=>(me.ring||q.ring)&&Math.hypot(me.p.x-q.p.x,me.p.y-q.p.y)<RING.radius);
}
// Ticks ring damage while touching; `timer` is the stage's {next} (rewind state).
function ringDamage(touching,timer,hurt){
 if(touching&&t>=timer.next){timer.next=t+RING.tick;hurt(RING.damage)}
}
