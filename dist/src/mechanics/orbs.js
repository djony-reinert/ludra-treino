"use strict";
// ---- Falling orbs: one mechanic for every stage. ----
// Every orb in this fight comes down slowly from the sky (user): it shows high up at `spawn` and touches
// the floor at `ground`. Standing you reach it only near the end of the fall; a jump reaches it a little
// sooner. An orb that touches the floor wipes the raid (user, 2026-11-29), so every orb has to be caught
// in the air. A red orb must be taken while blocking (stance active), or the raid wipes.
// Who has to catch which orb is each stage's rule; stages list the orbs still falling in orbs():
//   [{x, y, spawn, ground, radius, red, high}]   (high defaults to ORB.high)
const ORB={high:380,standReach:30,jumpReach:49,touch:8};
function orbAltitude(o,time=t){return (o.high??ORB.high)*(1-progress(time,o.spawn,o.ground))}
// The trainee touches an orb when beside it and the orb is low enough to reach.
function touchingOrb(o){return Math.hypot(x-o.x,y-o.y)<o.radius+ORB.touch&&orbAltitude(o)<=ORB.standReach+ORB.jumpReach*height()}
