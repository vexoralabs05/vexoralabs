/* Home mascot pointer tilt: no camera, motion sensors, network, storage or text interaction. */
(() => {
  'use strict';
  const mascot = document.querySelector('body[data-scene="home"] .mascot');
  if (!mascot || !window.matchMedia || !window.requestAnimationFrame) return;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const props = ['--mascot-x','--mascot-y','--mascot-rx','--mascot-ry','--orbit-x','--orbit-y'];
  let frame = 0, point = null, tracking = false;
  const clamp = v => Math.max(-1, Math.min(1,v));
  const enabled = () => fine.matches && !reduced.matches && !document.hidden;
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; point = null;
    if (!tracking) return;
    tracking = false;
    mascot.classList.remove('is-pointer-tracking');
    props.forEach(p => mascot.style.removeProperty(p));
  }
  function update() {
    frame = 0;
    if (!point || !enabled()) {reset();return;}
    const {left,top,width,height} = mascot.getBoundingClientRect();
    if (width <= 0 || height <= 0 || top > innerHeight || top+height < 0) {reset();return;}
    const reach = Math.min(100, width*.21);
    const x = (point.x-left-width/2)/(width/2+reach);
    const y = (point.y-top-height/2)/(height/2+reach);
    // The response fades toward neutral at the edge of a rounded nearby area.
    const distance = Math.hypot(x,y);
    if (distance > 1.22) {reset();return;}
    const weight = Math.max(0,Math.min(1,(1.22-distance)/.24));
    const dx = clamp(x)*weight, dy = clamp(y)*weight;
    const values = [dx*10+'px',dy*8+'px',-dy*7+'deg',dx*10+'deg',-dx*5+'px',-dy*4+'px'];
    mascot.classList.add('is-pointer-tracking');
    tracking = true;
    props.forEach((p,i)=>mascot.style.setProperty(p,values[i]));
  }
  function move(event) {
    if (event.pointerType !== 'mouse' || !enabled()) {reset();return;}
    point = {x:event.clientX,y:event.clientY};
    if (!frame) frame = requestAnimationFrame(update);
  }
  // Only observe motion when eligible. Never intercept clicks, touch scrolling or selection.
  function refresh() {
    window.removeEventListener('pointermove',move);
    reset();
    if (enabled()) window.addEventListener('pointermove',move,{passive:true});
  }
  fine.addEventListener?.('change',refresh);
  reduced.addEventListener?.('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  document.documentElement.addEventListener('pointerleave',reset,{passive:true});
  window.addEventListener('pointercancel',reset,{passive:true});
  window.addEventListener('blur',reset);
  window.addEventListener('pagehide',reset);
  window.addEventListener('scroll',() => {if (point && !frame) frame=requestAnimationFrame(update);},{passive:true});
  window.addEventListener('resize',reset,{passive:true});
  refresh();
})();



/* Re-entering this open statistics strip triggers another count-up. */
(function(){
  'use strict';
  const section=document.querySelector('.vx-home-stats');
  if(!section||!('IntersectionObserver' in window))return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),nodes=[...section.querySelectorAll('[data-count-to]')],fmt=new Intl.NumberFormat('en-US');
  let frame=0,inside=false;
  function value(n,t){n.textContent=fmt.format(Math.round(Number(n.dataset.countTo)*t))+(n.dataset.countSuffix||'');}
  function cancel(){if(frame)cancelAnimationFrame(frame);frame=0;}
  function start(){cancel();if(reduced.matches){nodes.forEach(n=>value(n,1));return;}const begin=performance.now();nodes.forEach(n=>value(n,0));function tick(now){const t=Math.min(1,(now-begin)/1200);nodes.forEach(n=>value(n,1-Math.pow(1-t,3)));if(t<1)frame=requestAnimationFrame(tick);else frame=0;}frame=requestAnimationFrame(tick);}
  new IntersectionObserver(entries=>{const e=entries[0];if(e.isIntersecting&&e.intersectionRatio>=.22&&!inside){inside=true;start();}else if(!e.isIntersecting){inside=false;cancel();nodes.forEach(n=>value(n,1));}},{threshold:[0,.22]}).observe(section);
  reduced.addEventListener?.('change',()=>{cancel();nodes.forEach(n=>value(n,1));});
})();

/* One full-width offer at a time, windmill rotation on desktop and mobile.
   Native scroll without JS; explicit pause, arrows, dots, touch and keyboard. */
(function(){
  'use strict';
  const sale=document.querySelector('.vx-hot-sale');if(!sale)return;
  const track=sale.querySelector('.vx-sale-track'),cards=[...sale.querySelectorAll('[data-sale-card]')],dots=[...sale.querySelectorAll('[data-sale-dot]')],pause=sale.querySelector('[data-sale-pause]'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  sale.querySelector('.vx-sale-controls').hidden=false;sale.querySelector('.vx-sale-indicators').hidden=false;
  track.dataset.enhanced='true';
  let index=0,visible=false,paused=false,focusInside=false,hover=false,timer=0,cleanup=0,turning=false;
  function show(){cards.forEach((card,i)=>{const current=i===index;card.classList.toggle('is-current',current);card.inert=!current;card.setAttribute('aria-hidden',String(!current));});dots.forEach((d,i)=>d.setAttribute('aria-current',String(i===index)));pause.setAttribute('aria-label',paused?'Resume automatic sliding':'Pause automatic sliding');pause.querySelector('span').textContent=paused?'▶':'Ⅱ';}
  function settle(){clearTimeout(cleanup);track.classList.remove('is-turning','is-reverse');cards.forEach(c=>c.classList.remove('is-outgoing'));turning=false;show();}
  function go(n,dir=1){const next=(n+cards.length)%cards.length;if(next===index)return;settle();const prev=index;index=next;show();
    if(!reduced.matches){cards[prev].classList.add('is-outgoing');track.classList.toggle('is-reverse',dir<0);track.classList.add('is-turning');turning=true;cleanup=setTimeout(settle,760);}
  }
  function stop(){clearInterval(timer);timer=0;}
  function schedule(){stop();if(!reduced.matches&&!paused&&visible&&!focusInside&&!hover&&!document.hidden)timer=setInterval(()=>go(index+1,1),5100);}
  function manual(i,d){paused=true;go(i,d);show();schedule();}
  sale.querySelector('[data-sale-prev]').addEventListener('click',()=>manual(index-1,-1));
  sale.querySelector('[data-sale-next]').addEventListener('click',()=>manual(index+1,1));
  dots.forEach((dot,i)=>dot.addEventListener('click',()=>manual(i,i>=index?1:-1)));
  pause.addEventListener('click',()=>{paused=!paused;show();schedule();});
  sale.addEventListener('focusin',()=>{focusInside=true;schedule();});
  sale.addEventListener('focusout',e=>{if(!sale.contains(e.relatedTarget)){focusInside=false;schedule();}});
  sale.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=true;schedule();}});
  sale.addEventListener('pointerleave',()=>{hover=false;schedule();});
  let touch=null,suppressClick=false;
  track.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||e.pointerType==='pen')touch={x:e.clientX,y:e.clientY};},{passive:true});
  track.addEventListener('pointerup',e=>{if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4){suppressClick=true;manual(index+(dx<0?1:-1),dx<0?1:-1);setTimeout(()=>{suppressClick=false;},350);}});
  track.addEventListener('pointercancel',()=>{touch=null;});
  track.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false;}},true);
  track.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();manual(index+(e.key==='ArrowRight'?1:-1),e.key==='ArrowRight'?1:-1);}});
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener?.('change',()=>{settle();pause.hidden=reduced.matches;schedule();});
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.3);schedule();},{threshold:.3}).observe(sale);
  pause.hidden=reduced.matches;show();schedule();
})();
