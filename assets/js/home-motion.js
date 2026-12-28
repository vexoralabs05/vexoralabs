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


/* Animate owner-provided totals once, while keeping the final text available
   for reduced motion, no JavaScript and assistive technology. */
(function(){
  'use strict';
  const section=document.querySelector('.vx-home-stats');
  if(!section||!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const counters=[...section.querySelectorAll('[data-count-to]')],format=new Intl.NumberFormat('en-US');
  const observer=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return;
    observer.disconnect();
    const start=performance.now(),duration=1100;
    function frame(now){
      const t=Math.min(1,(now-start)/duration),ease=1-Math.pow(1-t,3);
      counters.forEach(node=>{const target=Number(node.dataset.countTo);node.textContent=format.format(Math.round(target*ease))+(node.dataset.countSuffix||'');});
      if(t<1)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  },{threshold:.2});
  observer.observe(section);
})();

/* Hot Sale: manual controls on all sizes, optional slow automatic movement only
   on phones. No autoplay offscreen or while the visitor is interacting. */
(function(){
  'use strict';
  const sale=document.querySelector('.vx-hot-sale');
  if(!sale)return;
  const track=sale.querySelector('.vx-sale-track'),cards=[...sale.querySelectorAll('[data-sale-card]')],dots=[...sale.querySelectorAll('[data-sale-dot]')],pause=sale.querySelector('[data-sale-pause]'),phone=matchMedia('(max-width:767px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  sale.querySelector('.vx-sale-controls').hidden=false;sale.querySelector('.vx-sale-indicators').hidden=false;
  let index=0,visible=false,paused=false,focusInside=false,userDragging=false,timer=0;
  const position=i=>Math.min(track.scrollWidth-track.clientWidth,cards[i].offsetLeft-cards[0].offsetLeft);
  function render(){dots.forEach((d,i)=>d.setAttribute('aria-current',i===index?'true':'false'));pause.setAttribute('aria-label',paused?'Resume automatic sliding':'Pause automatic sliding');pause.querySelector('span').textContent=paused?'▶':'Ⅱ';}
  function go(i){index=(i+cards.length)%cards.length;track.scrollTo({left:position(index),behavior:reduced.matches?'instant':'smooth'});render();}
  function stop(){clearInterval(timer);timer=0;}
  function schedule(){stop();if(phone.matches&&!reduced.matches&&!paused&&visible&&!focusInside&&!userDragging&&!document.hidden)timer=setInterval(()=>go(index+1),5200);}
  function pauseForUser(){paused=true;render();schedule();}
  sale.querySelector('[data-sale-prev]').addEventListener('click',()=>{pauseForUser();go(index-1);});
  sale.querySelector('[data-sale-next]').addEventListener('click',()=>{pauseForUser();go(index+1);});
  dots.forEach((d,i)=>d.addEventListener('click',()=>{pauseForUser();go(i);}));
  pause.addEventListener('click',()=>{paused=!paused;render();schedule();});
  track.addEventListener('pointerdown',()=>{userDragging=true;pauseForUser();},{passive:true});
  window.addEventListener('pointerup',()=>{userDragging=false;schedule();},{passive:true});
  window.addEventListener('pointercancel',()=>{userDragging=false;schedule();},{passive:true});
  sale.addEventListener('focusin',()=>{focusInside=true;schedule();});sale.addEventListener('focusout',e=>{if(!sale.contains(e.relatedTarget)){focusInside=false;schedule();}});
  let scrollTimer=0;track.addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{if(track.scrollLeft>=track.scrollWidth-track.clientWidth-3)index=cards.length-1;else index=cards.reduce((best,_,i)=>Math.abs(position(i)-track.scrollLeft)<Math.abs(position(best)-track.scrollLeft)?i:best,0);render();},110);},{passive:true});
  function mode(){pause.hidden=!phone.matches||reduced.matches;render();schedule();}
  phone.addEventListener?.('change',mode);reduced.addEventListener?.('change',mode);document.addEventListener('visibilitychange',schedule);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.3);schedule();},{threshold:.3}).observe(sale);
  mode();
})();
