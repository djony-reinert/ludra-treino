"use strict";
// ---- Stages and drills. ----
// A *stage* is one phase of the fight: its own timeline, arena and rules (src/stages/*.js). A *drill*
// is what the menu lists: a stage plus options (the board plan, colours on or off, tornadoes on top).
// To add a mechanic to the trainer, write a stage with defineStage() and list it with defineDrill().
//
// What a stage can define (everything is optional except id and step):
//   id                 unique name
//   arena              "middle" (Ludra in the middle of a round arena) or "edge" (Ludra on the edge
//                      of a square platform `half` wide each side, drawn by the engine)
//   reset(options)     roll a new run: everything random is rolled here, once, so a rewind replays it
//   save() / load(s)   the state that changes while playing, for the rewind (R)
//   start(back)        where the trainee starts: {x, y, facing}; `back` = the role starts behind Ludra
//   intro()            first message
//   step()             one tick of the rules: hurt the trainee, set `feedback` to fail, call win()
//   score()            the HUD line;  hp()  the trainee's life (0-100);  end()  seconds the mechanic lasts
//                      (the "Sobreviva" clock counts down to it)
//   spot() facing() flight()   where Ludra is, where he looks (scene rotation) and how high he flies
//   pose()             Ludra's body tells: {rear, nod, roll, head, hornGlow, claw, clawGlow, clawFlash, paws}
//                      (paws: [right, left] lift 0..1, replacing the default lift before each slam)
//   slams()            paw slams [{x, y, at, leg, wave, speed, warn}]: the engine lifts the paw, shows
//                      the orange warning (warn), sends a Draupnir wave (wave) and checks it
//   waveImmune()       true while the trainee cannot be hit by waves (the board's blue square)
//   people()           allies to draw [{x, y, body, team, dead, shell, helper}]
//   orbs()             falling orbs to draw [{x, y, spawn, ground, radius, red}]
//   links()            colour links to draw [[p, q, mine]];  myColor()  "blue" | "red" | null
//   tornadoHost        support for the tornado variant (src/stages/tornado-drill.js)
//   outOfCombat()      true while Shift sprints instead of dodging
//   scene(scene)       build the stage's own 3D meshes once, return a function that updates them
//   flat()             draw the stage on the top-down 2D canvas (the fallback without WebGL)
const STAGES={};
const stageDefaults={arena:"middle",half:600,reset(){},save:()=>({}),load(){},start:()=>null,intro:()=>"",score:()=>"",hp:()=>100,end:()=>30,
 spot:()=>center,facing:()=>0,flight:()=>0,pose:()=>({}),slams:()=>[],waveImmune:()=>false,people:()=>[],orbs:()=>[],links:()=>[],
 myColor:()=>null,outOfCombat:()=>false,scene:()=>()=>{},flat(){}};
function defineStage(def){STAGES[def.id]=Object.assign({},stageDefaults,def);return STAGES[def.id]}

// The menu. `group` is the fight order; `options` go to the stage's reset().
const DRILLS=[];
function defineDrill(d){DRILLS.push(d)}

// The drill and stage being played.
let drill=null,stage=null;
// The drill most people come for (user, 2026-11-30): opened by default and highlighted in the menu.
const DEFAULT_DRILL="zikel";
function drillById(id){return DRILLS.find(d=>d.id===id)||DRILLS.find(d=>d.id===DEFAULT_DRILL)||DRILLS[0]}
// Only the stage of this drill is rolled, then the tornado variant (which reads that stage's plan).
function resetStage(){
 drill=drillById($("drill").value);stage=STAGES[drill.stage];
 stage.reset(drill.options||{});resetWaves();resetTornadoDrill();
}
function saveStage(){return {stage:stage.save(),waves:saveWaves(),tornado:saveTornadoDrill()}}
function loadStage(s){stage.load(s.stage);loadWaves(s.waves);loadTornadoDrill(s.tornado)}
