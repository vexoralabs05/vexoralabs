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

