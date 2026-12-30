(()=>{
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if('IntersectionObserver' in window && !reduced.matches){
  const reveal=new IntersectionObserver(items=>items.forEach(({target,isIntersecting})=>{
   if(isIntersecting){target.classList.add('signal-enter');reveal.unobserve(target)}
  }),{rootMargin:'0px 0px 45px'});
  document.querySelectorAll('.store-section,.rate-section,.sg-info-card,.profile-directory,.ft-tool-card,.cl-product,.web-studio article,.iptv-section').forEach(el=>reveal.observe(el))
 }
 const canvas=document.querySelector('.reactor canvas');
 if(!canvas)return;
 const ctx=canvas.getContext('2d'),box=canvas.parentElement;
 let spin=0,x=0,y=0,id,previous=0,visible=true;
 const points=Array.from({length:88},(_,i)=>[i*2.39996,Math.acos(1-(i+.5)/44)]);
 function resize(){
  canvas.width=canvas.height=Math.ceil(box.clientWidth*Math.min(2,devicePixelRatio));
  ctx.setTransform(canvas.width/1000,0,0,canvas.height/1000,canvas.width/2,canvas.height/2)
 }
 function draw(time){
  id=requestAnimationFrame(draw);
  if(time-previous<32)return;
  spin+=Math.min(60,time-previous)*.00013;previous=time;
  ctx.clearRect(-500,-500,1000,1000);
  for(let i=0;i<3;i++){
   ctx.save();ctx.rotate((i-1)*.64+y*.15);
   ctx.strokeStyle='#ff506442';ctx.lineWidth=1;
   ctx.beginPath();ctx.ellipse(0,0,490,150+i*52,0,0,Math.PI*2);ctx.stroke();
   let t=spin*(3+i)+i*2+x;
   ctx.fillStyle='#ffbfc6';ctx.shadowBlur=15;ctx.shadowColor='#ff143a';
   ctx.beginPath();ctx.arc(490*Math.cos(t),(150+i*52)*Math.sin(t),4,0,Math.PI*2);ctx.fill();ctx.restore()
  }
  for(let [a,b] of points){
   const z=Math.sin(b)*Math.sin(a+spin+x),px=Math.sin(b)*Math.cos(a+spin+x),py=Math.cos(b)*Math.cos(y)-z*Math.sin(y);
   if(z<0)continue;
   ctx.fillStyle='rgba(255,105,130,'+(.9-z*.55)+')';ctx.beginPath();ctx.arc(446*px,446*py,1+z*2,0,7);ctx.fill()
  }
 }
 function run(){cancelAnimationFrame(id);if(visible&&!document.hidden&&!reduced.matches)id=requestAnimationFrame(draw);else ctx.clearRect(-500,-500,1000,1000)}
 box.addEventListener('pointermove',e=>{const r=box.getBoundingClientRect();x=(e.clientX-r.left)/r.width-.5;y=(e.clientY-r.top)/r.height-.5},{passive:true});
 new ResizeObserver(resize).observe(box);resize();
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;run()}).observe(box);
 document.addEventListener('visibilitychange',run);reduced.addEventListener('change',run);run()
})();
/* Limit pointer feedback to the current card and one update per frame. */
(()=>{
 const canTilt=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
 let active,frame;
 document.addEventListener('pointermove',event=>{
  if(!canTilt.matches)return;
  const card=event.target.closest('.offer,.plan,.ft-tool-card,.cl-product,.config-card,.rate-card,#softwareGrid article,.profile-list li');
  if(active!==card){cancelAnimationFrame(frame);active=card}
  if(!card)return;
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   const r=card.getBoundingClientRect();
   card.style.setProperty('--pitch',(0.5-(event.clientY-r.top)/r.height)*5+'deg');
   card.style.setProperty('--yaw',((event.clientX-r.left)/r.width-.5)*6+'deg');
  })
 },{passive:true});
})();
