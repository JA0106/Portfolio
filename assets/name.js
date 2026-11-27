// Canvas typography: event-driven, no GPU required. The semantic heading is always present.
(()=>{
const btn=document.querySelector('#deconstruct'),hero=document.querySelector('.hero-stage');
if(!btn||!hero)return;
let manual=false;
// Both lines use the same entrance clock; geometry is assembled per triangle.
const introStart=(!location.hash&&!document.documentElement.hasAttribute('data-skip-intro')&&scrollY<24&&!matchMedia('(prefers-reduced-motion: reduce)').matches)?performance.now():null;
let introCancelled=false;
function skipAssembly(){introCancelled=true;hero.dispatchEvent(new Event('type-toggle'))}
window.addEventListener('scroll',()=>{if(scrollY>24&&!introCancelled)skipAssembly()},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')skipAssembly()});window.addEventListener('portfolio-skip-intro',skipAssembly);
function toggle(){skipAssembly();manual=!manual;btn.setAttribute('aria-pressed',String(manual));btn.textContent=manual?'Reconstruct type':'Deconstruct type';hero.dispatchEvent(new Event('type-toggle'));}
btn.addEventListener('click',toggle);
function initLine(stage,canvas,word,color,delay){
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
if(stage&&canvas&&btn){const ctx=canvas.getContext('2d');if(ctx){
let w=0,h=0,d=1,tiles=[],mask=document.createElement('canvas'),m=mask.getContext('2d',{willReadFrequently:true}),frame=0,last=0,amount=0,velocity=0,target=0,hover=0,hoverTarget=0,pointer={x:-1000,y:-1000},visible=true,held=false,scrollTarget=0,assembly= introStart===null?1:0;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function resize(){if(reduce.matches)return;let r=stage.getBoundingClientRect();if(!r.width||!r.height)return;let nw=Math.round(r.width),nh=Math.round(r.height);if(nw===w&&nh===h)return;w=nw;h=nh;d=Math.min(devicePixelRatio||1,1.5,Math.sqrt(950000/(w*h)));canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);mask.width=canvas.width;mask.height=canvas.height;m.setTransform(mask.width/w,0,0,mask.height/h,0,0);m.clearRect(0,0,w,h);m.fillStyle=getComputedStyle(stage).color;m.font=`900 ${h*(270/230)}px Arial, Helvetica, sans-serif`;m.textBaseline='alphabetic';function line(t,y,f){let a=m.measureText(t);m.save();m.translate(0,y);m.scale(w*f/a.width,1);m.fillText(t,0,0);m.restore()}line(word,h*(212/230),.996);let image=m.getImageData(0,0,mask.width,mask.height).data;tiles=[];let s=Math.max(12,Math.round(w/46));function add(v){let xs=v.map(q=>q[0]),ys=v.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),tw=Math.min(w-x,s),th=Math.min(h-y,s);if(tw<=0||th<=0)return;let hit=false;for(let yy=y;yy<y+th&&!hit;yy+=3)for(let xx=x;xx<x+tw;xx+=3){if(image[(Math.min(mask.height-1,Math.floor(yy*mask.height/h))*mask.width+Math.min(mask.width-1,Math.floor(xx*mask.width/w)))*4+3]>20){hit=true;break}}let cx=xs.reduce((a,b)=>a+b,0)/3,cy=ys.reduce((a,b)=>a+b,0)/3,rr=Math.sin(cx*19.1+cy*7.3)*43891.1,r=rr-Math.floor(rr);tiles.push({v,x,y,tw,th,cx,cy,r})}for(let y=0;y<h;y+=s)for(let x=0;x<w;x+=s){let X=Math.min(x+s,w),Y=Math.min(y+s,h);add([[x,y],[X,y],[X,Y]]);add([[x,y],[X,Y],[x,Y]])}stage.classList.add('ready');btn.hidden=false;paint();kick()}
// Rasterize stationary triangles as one union, avoiding antialias gaps on shared edges.
function pathTile(a,overlap=0){const n=a.v.length;for(let i=0;i<n;i++){let [x,y]=a.v[i];if(overlap){let dx=x-a.cx,dy=y-a.cy,len=Math.hypot(dx,dy)||1;x+=dx/len*overlap;y+=dy/len*overlap}if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath()}
function paint(){
 ctx.clearRect(0,0,w,h);
 if(assembly>=1&&amount<.003&&hover<.003){ctx.drawImage(mask,0,0,w,h);return}
 const moving=[];
 for(const a of tiles){
  let dx=a.cx-pointer.x,dy=a.cy-pointer.y,dist=Math.hypot(dx,dy),f=Math.pow(Math.max(0,1-dist/Math.min(150,w*.25)),2)*hover,ang=a.r*6.283;
  let local=clamp((assembly-a.r*.30)/.70),scatter=Math.pow(1-local,3);
  if(amount<.003&&f<.015&&scatter<.003){continue}
  let ox=(a.cx-w/2)*amount*.17+Math.cos(ang)*amount*(12+a.r*42)+dx/Math.max(6,dist)*f*(held?62:25),oy=(a.cy-h/2)*amount*.28+Math.sin(ang)*amount*(12+a.r*42)+dy/Math.max(6,dist)*f*(held?62:25);
  moving.push({a,f,ox,oy,scatter,ang});
 }
 // Start with the complete glyph raster, then erase ONLY the cells which actually move.
 // No stationary triangle is ever clipped or individually composited, so the rest of
 // the lettering is pixel-identical to the idle state (no grid/diagonal seams).
 ctx.drawImage(mask,0,0,w,h);
 if(moving.length){ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';ctx.beginPath();for(const {a} of moving)pathTile(a);ctx.fill();ctx.restore()}
 for(const {a,f,ox,oy,scatter,ang} of moving){
  const driftX=Math.cos(ang)*(w*.065+38)*scatter+(a.cx-w/2)*.16*scatter,driftY=Math.sin(ang)*(h*.36+18)*scatter;
  ctx.save();ctx.globalAlpha=.30+.70*(1-scatter);ctx.translate(a.cx+ox+driftX,a.cy+oy+driftY);ctx.rotate((a.r-.5)*amount*.8+f*.13+(a.r-.5)*2.4*scatter);ctx.scale(1-.25*scatter,1-.25*scatter);ctx.translate(-a.cx,-a.cy);
  // Extend both clip and source sample beyond the original cell, covering subpixel seams.
  ctx.beginPath();pathTile(a);ctx.clip();let x=Math.max(0,a.x-3),y=Math.max(0,a.y-3),tw=Math.min(w-x,a.tw+6),th=Math.min(h-y,a.th+6);ctx.drawImage(mask,x*mask.width/w,y*mask.height/h,tw*mask.width/w,th*mask.height/h,x,y,tw,th);ctx.restore()
 }
}
function draw(t){frame=0;if(!visible||document.hidden||reduce.matches)return;let dt=last?Math.min(2,(t-last)/16.667):1;last=t;assembly=introStart===null||introCancelled?1:clamp((t-introStart-delay)/1650);let desired=manual?1:scrollTarget;velocity=(velocity+(desired-amount)*.065*dt)*Math.pow(.77,dt);amount=clamp(amount+velocity*dt);hover+=(hoverTarget-hover)*Math.min(1,.18*dt);paint();if(assembly<1||Math.abs(desired-amount)>.002||Math.abs(velocity)>.002||Math.abs(hover-hoverTarget)>.005)kick();else{amount=desired;hover=hoverTarget;velocity=0;last=0;paint()}}
function kick(){if(!frame&&visible&&!document.hidden&&!reduce.matches)frame=requestAnimationFrame(draw)}
function move(e){let r=canvas.getBoundingClientRect();pointer={x:e.clientX-r.left,y:e.clientY-r.top};hoverTarget=1;kick()}
function release(){held=false;hoverTarget=0;kick()}
hero.addEventListener('type-toggle',kick);hero.addEventListener('portfolio-show',()=>{w=0;resize();kick()});
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||held)move(e)});let start;canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;held=true;start=[e.clientX,e.clientY];move(e)});canvas.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')return;if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<8)toggle();start=null;release()});for(const evt of ['pointerleave','pointercancel'])canvas.addEventListener(evt,()=>{start=null;release()});
let sf=0;function syncScroll(){sf=0;const r=hero.getBoundingClientRect();scrollTarget=clamp((document.querySelector('.nav').getBoundingClientRect().bottom-r.top-r.height*.12)/(r.height*.85))*.48;kick()}window.addEventListener('scroll',()=>{if(!sf)sf=requestAnimationFrame(syncScroll)},{passive:true});window.addEventListener('resize',syncScroll,{passive:true});syncScroll();new ResizeObserver(resize).observe(stage);new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible)kick();else{cancelAnimationFrame(frame);frame=0;last=0;hoverTarget=0}}).observe(stage);document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0}else kick()});reduce.addEventListener('change',()=>{if(reduce.matches){introCancelled=true;assembly=1;cancelAnimationFrame(frame);frame=0;stage.classList.remove('ready');btn.hidden=true}else{w=0;resize()}});if(!reduce.matches)resize();
}}
}
initLine(document.querySelector('.hero-backtype'),document.querySelector('#backTypeCanvas'),'JOHN MARC','#a9a39a',1480);
initLine(document.querySelector('#heroType'),document.querySelector('#typeCanvas'),'ALLYSTER MENDOZA','#ffffff',1760);
})();
