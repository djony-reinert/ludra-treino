"use strict";
// ---- Small pictures of each mechanic for the menu (drawn on a canvas, top-down, Ludra marked in
// purple). One per card (see `card` in defineDrill); a new mechanic should add its own here. ----
// Each function draws on a 2D context `g` in a 100 x 100 box.
const THUMB_INK={floor:"#1b2233",edge:"#c24dff",orange:"#ff9a3d",violet:"#9a5cff",blue:"#4c8dff",red:"#ff4d64",white:"#eef1f6",boss:"#8a6fd0",dim:"#3a4456"};
function thumbBoss(g,x,y,r=7){g.fillStyle=THUMB_INK.boss;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle="#e6a4ff";g.fillRect(x-3,y-2,2,2);g.fillRect(x+1,y-2,2,2)}
function thumbDot(g,x,y,c,r=3.2){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function thumbRing(g,x,y,r,c,w=2){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(x,y,r,0,7);g.stroke()}
function thumbSquare(g,pad=10){g.fillStyle=THUMB_INK.floor;g.fillRect(pad,pad,100-2*pad,100-2*pad);g.strokeStyle=THUMB_INK.edge;g.lineWidth=2;g.strokeRect(pad,pad,100-2*pad,100-2*pad)}
const THUMBS={
 // Two paw waves out of Ludra in the middle, the horn strike ahead of him.
 wave(g){
  g.fillStyle=THUMB_INK.orange+"55";g.fillRect(40,52,20,34);
  thumbRing(g,46,44,22,THUMB_INK.violet,4);thumbRing(g,54,44,34,THUMB_INK.violet,4);
  thumbBoss(g,50,44,9);thumbDot(g,50,92,THUMB_INK.white);
 },
 // Orange lanes from the middle, blue orbs around, the red one in front.
 combo(g){
  thumbRing(g,50,50,44,THUMB_INK.violet,2);
  // Twelve lanes; every orb lies on one of them, the red one on the lane straight ahead.
  g.fillStyle=THUMB_INK.orange+"77";
  for(let k=0;k<12;k++){const a=Math.PI/2+k*Math.PI/6;g.beginPath();g.moveTo(50,50);g.arc(50,50,44,a-.13,a+.13);g.closePath();g.fill()}
  for(const k of [2,5,7,10]){const a=Math.PI/2+k*Math.PI/6;thumbDot(g,50+Math.cos(a)*32,50+Math.sin(a)*32,THUMB_INK.blue,5)}
  thumbDot(g,50,82,THUMB_INK.red,5);thumbBoss(g,50,50);
 },
 // A cross from Ludra and tornadoes chasing players.
 return(g){
  g.fillStyle=THUMB_INK.orange+"77";g.save();g.translate(50,50);g.rotate(.4);g.fillRect(-46,-7,92,14);g.fillRect(-7,-46,14,92);g.restore();
  for(const [x,y] of [[20,22],[80,30],[24,78],[76,80]]){thumbRing(g,x,y,7,THUMB_INK.violet,2.5);thumbRing(g,x,y,3,THUMB_INK.violet,1.5)}
  thumbBoss(g,50,50);
 },
 // The 6 x 6 board: dark tiles, red revealed ones, the blue square, orbs out at the sides.
 board(g){
  const red=new Set([7,8,13,22,28,29]),blue=21;
  for(let i=0;i<36;i++){const c=i%6,r=Math.floor(i/6);g.fillStyle=i===blue?THUMB_INK.blue:red.has(i)?THUMB_INK.red:"#cdb8ff66";g.fillRect(17+c*11,17+r*11,10,10)}
  g.strokeStyle=THUMB_INK.orange;g.lineWidth=3;g.beginPath();g.moveTo(12,12);g.lineTo(88,88);g.stroke();
  thumbDot(g,7,50,THUMB_INK.blue,4.5);thumbDot(g,93,50,THUMB_INK.blue,4.5);thumbBoss(g,90,90,6);
 },
 // The second board: orbs at the four corners and paw waves from Ludra on the edge.
 board2(g){
  const red=new Set([0,1,5,30,35,14]),blue=15;
  for(let i=0;i<36;i++){const c=i%6,r=Math.floor(i/6);g.fillStyle=i===blue?THUMB_INK.blue:red.has(i)?THUMB_INK.red:"#cdb8ff66";g.fillRect(19+c*10,12+r*10,9,9)}
  for(const [x,y] of [[12,6],[88,6],[12,78],[88,78]])thumbDot(g,x,y,THUMB_INK.blue,4.5);
  g.strokeStyle=THUMB_INK.violet;g.lineWidth=3;g.beginPath();g.arc(50,100,26,Math.PI,2*Math.PI);g.stroke();g.beginPath();g.arc(50,100,40,Math.PI,2*Math.PI);g.stroke();
  thumbBoss(g,50,94,7);
 },
 // The square platform, an orange band across it and a wall of lightning pillars.
 zikel(g){
  thumbSquare(g);
  g.save();g.beginPath();g.rect(10,10,80,80);g.clip();g.translate(50,50);g.rotate(-Math.PI/4);
  g.fillStyle=THUMB_INK.orange+"cc";g.fillRect(-60,-7,120,14);g.restore();
  for(let k=0;k<6;k++)thumbDot(g,16+k*13.5,24,"#f1d6ff",3);
  thumbDot(g,42,58,THUMB_INK.white);thumbBoss(g,50,92,7);
 },
 // Blue and red halves, the two pizza slices fanning out from Ludra.
 colors(g){
  thumbSquare(g);
  g.fillStyle=THUMB_INK.orange+"88";
  for(const [a,b] of [[38,93],[110,180]]){g.beginPath();g.moveTo(50,86);g.arc(50,86,62,Math.PI+a*Math.PI/180,Math.PI+b*Math.PI/180);g.closePath();g.fill()}
  for(const [x,y] of [[22,70],[28,58],[18,52]])thumbDot(g,x,y,THUMB_INK.blue);
  for(const [x,y] of [[78,70],[72,58],[82,52]])thumbDot(g,x,y,THUMB_INK.red);
  thumbBoss(g,50,90,7);
 },
 // Red and blue circles scattered over the platform, a cast bar at the top.
 circles(g){
  thumbSquare(g);
  const spots=[[26,30],[58,24],[78,44],[34,56],[64,66],[24,78]];
  spots.forEach(([x,y],k)=>{const c=k%2?THUMB_INK.red:THUMB_INK.blue;g.fillStyle=c+"66";g.beginPath();g.arc(x,y,8,0,7);g.fill();thumbRing(g,x,y,8,c,2)});
  g.fillStyle="#0b0d14";g.fillRect(22,2,56,6);g.fillStyle=THUMB_INK.orange;g.fillRect(22,2,40,6);
  thumbBoss(g,50,92,7);
 },
 // The laser fan sweeping one side, then orange scythe strips.
 cuts(g){
  thumbSquare(g);
  g.fillStyle="#9fd8ff88";g.beginPath();g.moveTo(50,86);g.lineTo(90,86);g.lineTo(90,14);g.lineTo(58,10);g.closePath();g.fill();
  g.fillStyle=THUMB_INK.orange+"cc";
  for(const [x,y,a] of [[30,40,.5],[34,46,-.9],[26,66,1.4]]){g.save();g.translate(x,y);g.rotate(a);g.fillRect(-18,-3.5,36,7);g.restore()}
  thumbBoss(g,50,90,7);
 }
};
// Draws the picture of a card onto a canvas element.
function drawThumb(canvas,card){
 const g=canvas.getContext("2d"),s=canvas.width/100;
 g.setTransform(s,0,0,s,0,0);g.fillStyle="#121722";g.fillRect(0,0,100,100);
 (THUMBS[card]||(()=>thumbBoss(g,50,50)))(g);
}
