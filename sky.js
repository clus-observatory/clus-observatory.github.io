// A radial tree with a reproducible layout at any resolution.
const sky = document.querySelector('canvas');
const ctx = sky.getContext('2d');
ctx.translate(600,380);
let skySeed=173;
const random=()=> (skySeed=skySeed*16807%2147483647)/2147483647;
function dot(x,y,r,color) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}
for(let i=0;i<740;i++) dot(random()*1200-600,random()*760-380,random()*2,'#b9ddff80');
ctx.lineWidth=1.5;
ctx.strokeStyle='#7faee638';
for(const r of [94,170,250,330,410,490]){
  ctx.beginPath();
  ctx.arc(0,0,r,0,Math.PI*2);
  ctx.stroke();
}
function branch(x,y,a,spread,level,color){
  const n=level===0?9:level===4?4:2;
  for(let i=0;i<n;i++){
    const angle=a+spread*((i+.25+.5*random())/n-.5);
    const radius=90+level*77+random()*54;
    const u=Math.cos(angle)*radius, v=Math.sin(angle)*radius;
    const hue=level?color:['#70e5fc','#82abff','#43f4d0'][i%3];
    ctx.strokeStyle=hue+'85';
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(u,v);
    ctx.stroke();
    if(level<4) branch(u,v,angle,spread/n,level+1,hue);
    ctx.shadowColor=hue;
    ctx.shadowBlur=17;
    dot(u,v,level===4?2+random()*3:8-level,hue);
    ctx.shadowBlur=0;
  }
}
branch(0,0,0,2*Math.PI,0,'');
dot(0,0,23,'#62f9ed33');
dot(0,0,11,'white');
