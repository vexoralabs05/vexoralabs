(() => {
  const section=document.querySelector('.vx-home-stats');
  if(!section||!('IntersectionObserver' in window))return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)'),nodes=[...section.querySelectorAll('[data-count-to]')],fmt=new Intl.NumberFormat('en-US');
  let frame=0,inside=false;
  function value(n,t){n.textContent=fmt.format(Math.round(Number(n.dataset.countTo)*t))+(n.dataset.countSuffix||'');}
  function cancel(){if(frame)cancelAnimationFrame(frame);frame=0;}
  function start(){
    cancel();
    if(reduced.matches){nodes.forEach(n=>value(n,1));return;}
    const begin=performance.now();
    function tick(now){
      const ms=now-begin;
      nodes.forEach(n=>{
        const total=Number(n.dataset.countTo);
        // Reserve the final twelve units for a legible, decelerating finish.
        const count=ms<3200
          ? Math.floor((total-12)*(1-(1-ms/3200)**2.6))
          : total-12+Math.floor(12*(Math.sqrt(1+3*Math.min(1,(ms-3200)/2100))-1));
        const label=fmt.format(count)+(n.dataset.countSuffix||'');
        if(n.textContent!==label)n.textContent=label;
      });
      frame=ms<5300?requestAnimationFrame(tick):0;
    }
    tick(begin);
  }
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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 2000;
  const pause = sale.querySelector('[data-sale-pause]');
  let paused = false;
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? '▶' : 'Ⅱ';
    pause.setAttribute('aria-label', paused ? 'Resume offers' : 'Pause offers');
    pause.setAttribute('aria-pressed', String(paused));
    schedule();
  });
  let index = 0;
  let visible = !('IntersectionObserver' in window);
  let keyboardFocused = false;
  let hovered = false;
  let pointerIntent = false;
  let timer;
  let touch;
  let suppressClick = false;

  function schedule() {
    clearTimeout(timer);
    track.dataset.running='false';
    if (paused || keyboardFocused || hovered || reduced.matches || !visible || document.hidden || touch) return;
    track.dataset.running='true';
    timer = setTimeout(() => move(index + 1), interval);
  }

  function render() {
    cards.forEach((card, i) => {
      const current = i === index;
      const delta = (i - index + cards.length) % cards.length;
      card.dataset.slot = ['center','right','far-right','far-left','left'][delta];
      card.classList.toggle('is-current', current);
      card.inert = !current;
      card.setAttribute('aria-hidden', String(!current));
    });
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
    schedule();
  }

  function move(target) {
    const next = (target + cards.length) % cards.length;
    if (next === index) return schedule();
    const previous = cards[index];
    const transferFocus = previous.contains(document.activeElement);
    index = next;
    render();
    if (transferFocus) cards[index].focus({preventScroll: true});
  }

  sale.querySelector('[data-sale-prev]').addEventListener('click', () => move(index - 1));
  sale.querySelector('[data-sale-next]').addEventListener('click', () => move(index + 1, 1));
  dots.forEach((dot, i) => dot.addEventListener('click', () => move(i)));
  sale.addEventListener('pointerenter', event => {if(event.pointerType==='mouse'){hovered=true;schedule();}});
  sale.addEventListener('pointerleave', event => {if(event.pointerType==='mouse'){hovered=false;schedule();}});
  sale.addEventListener('pointerdown',()=>{pointerIntent=true;},true);
  window.addEventListener('pointerup',()=>{pointerIntent=false;});
  window.addEventListener('pointercancel',()=>{pointerIntent=false;});
  sale.addEventListener('focusin', () => {
    keyboardFocused = !pointerIntent;
    schedule();
  });
  sale.addEventListener('focusout', event => {
    if (!sale.contains(event.relatedTarget)) { keyboardFocused = false; schedule(); }
  });
  sale.addEventListener('keydown', event => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    move(index + direction);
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
      move(index + direction);
    } else schedule();
  }
  window.addEventListener('pointerup', finishTouch);
  window.addEventListener('pointercancel', finishTouch);
  track.addEventListener('click', event => {
    if (suppressClick && event.detail) event.preventDefault();
    else if (event.target === track && event.detail) {
      const rect=track.getBoundingClientRect();
      const d=event.clientX < rect.left + rect.width/2 ? -1 : 1;
      move(index+d);
    }
    suppressClick = false;
  }, true);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener?.('change', () => {
    paused = false;
    pause.textContent = 'Ⅱ';
    pause.setAttribute('aria-pressed', 'false');
    pause.setAttribute('aria-label', 'Pause offers');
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
