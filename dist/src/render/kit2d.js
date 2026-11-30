"use strict";
// ---- Top-down 2D drawing (the fallback view when WebGL is not available). ----
// Arena y is squashed by sy() to fake a little perspective; circles become ellipses 0.7 as tall.
const ctx=document.querySelector(".arena canvas").getContext("2d");
const sy=v=>125+v*.70;
const TEAM_HEX={blue:"#2f7dff",red:"#ff2a4d"};
function ellipse(x,y,a,b,fill,stroke,width=1){
 ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}
}
function polygon(points,color,stroke){
 ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}
}
// A circle lying on the floor at arena point (px, py).
function ring2D(px,py,r,stroke,fill){ellipse(px,sy(py),r,r*.70,fill||null,stroke,3)}
// A rectangle lying on the floor: centre (cx, cy), direction angle a, half length and half width.
function strip2D(cx,cy,a,half,wide,fill,stroke){
 const u={x:Math.cos(a),y:Math.sin(a)},at=(along,side)=>[cx+u.x*along-u.y*side,sy(cy+u.y*along+u.x*side)];
 polygon([at(-half,-wide),at(half,-wide),at(half,wide),at(-half,wide)],fill,stroke);
}
function label2D(text,px,py,color,size=13){ctx.font="bold "+size+"px Segoe UI";ctx.textAlign="center";ctx.fillStyle=color;ctx.fillText(text,px,sy(py));ctx.textAlign="left"}
