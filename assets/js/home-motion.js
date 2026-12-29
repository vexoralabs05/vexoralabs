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

/* Use native scroll snapping until carousel controls are available. */
(function () {
  'use strict';
  const sale = document.querySelector('.vx-hot-sale');
  if (!sale) return;
  const track = sale.querySelector('.vx-sale-track');
  const cards = [...sale.querySelectorAll('[data-sale-card]')];
  const dots = [...sale.querySelectorAll('[data-sale-dot]')];
  const pause = sale.querySelector('[data-sale-pause]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 3000;
  let index = 0;
  let visible = !('IntersectionObserver' in window);
  let paused = false;
  let hovered = false;
  let pointerIntent = false;
  let timer;
  let touch;
  let suppressClick = false;

  function schedule() {
    clearTimeout(timer);
    if (paused || hovered || reduced.matches || !visible || document.hidden || touch) return;
    timer = setTimeout(() => move(index + 1, 1), interval);
  }

  function render() {
    cards.forEach((card, i) => {
      const current = i === index;
      card.classList.toggle('is-current', current);
      card.inert = !current;
      card.setAttribute('aria-hidden', String(!current));
    });
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
    pause.hidden = reduced.matches;
    pause.setAttribute('aria-label', paused ? 'Resume automatic sliding' : 'Pause automatic sliding');
    pause.querySelector('span').textContent = paused ? '▶' : 'Ⅱ';
    schedule();
  }

  function move(target, direction) {
    const next = (target + cards.length) % cards.length;
    if (next === index) return schedule();
    const previous = cards[index];
    const transferFocus = previous.contains(document.activeElement);
    cards.forEach(card => card.classList.remove('is-outgoing'));
    track.classList.toggle('is-reverse', direction < 0);
    index = next;
    if (!reduced.matches) previous.classList.add('is-outgoing');
    render();
    if (transferFocus) cards[index].focus({preventScroll: true});
  }

  track.addEventListener('animationend', event => {
    if (event.animationName === 'vxOfferExit') event.target.classList.remove('is-outgoing');
  });
  sale.querySelector('[data-sale-prev]').addEventListener('click', () => move(index - 1, -1));
  sale.querySelector('[data-sale-next]').addEventListener('click', () => move(index + 1, 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => move(i, i >= index ? 1 : -1)));
  pause.addEventListener('click', () => {
    paused = !paused;
    render();
  });
  sale.addEventListener('pointerenter', event => {if(event.pointerType==='mouse'){hovered=true;schedule();}});
  sale.addEventListener('pointerleave', event => {if(event.pointerType==='mouse'){hovered=false;schedule();}});
  sale.addEventListener('pointerdown',()=>{pointerIntent=true;},true);
  window.addEventListener('pointerup',()=>{pointerIntent=false;});
  window.addEventListener('pointercancel',()=>{pointerIntent=false;});
  sale.addEventListener('focusin', () => {
    // Keyboard focus stops auto rotation until explicit resume; pointer clicks do not.
    if(!pointerIntent){paused=true;render();}
    else schedule();
  });
  sale.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    move(index + direction, direction);
  });
  track.addEventListener('pointerdown', event => {
    if (!event.isPrimary) return;
    suppressClick = false;
    touch = {x: event.clientX, y: event.clientY, id: event.pointerId};
    clearTimeout(timer);
  });
  function finishTouch(event) {
    if (!touch || event.pointerId !== touch.id) return;
    const dx = event.clientX - touch.x;
    const dy = event.clientY - touch.y;
    touch = null;
    if (event.type === 'pointerup' && event.pointerType !== 'mouse' &&
        Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      suppressClick = true;
      const direction = dx < 0 ? 1 : -1;
      move(index + direction, direction);
    } else schedule();
  }
  window.addEventListener('pointerup', finishTouch);
  window.addEventListener('pointercancel', finishTouch);
  track.addEventListener('click', event => {
    if (suppressClick && event.detail) event.preventDefault();
    suppressClick = false;
  }, true);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener?.('change', () => {
    cards.forEach(card => card.classList.remove('is-outgoing'));
    render();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .25;
      schedule();
    }, {threshold: .25}).observe(track);
  }
  sale.querySelector('.vx-sale-controls').hidden = false;
  sale.querySelector('.vx-sale-indicators').hidden = false;
  track.dataset.enhanced = 'true';
  render();
})();
