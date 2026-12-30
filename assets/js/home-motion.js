(() => {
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
