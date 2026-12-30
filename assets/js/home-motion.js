/* Use native scroll snapping until carousel controls are available. */
(function () {
  'use strict';
  const sale = document.querySelector('.vx-hot-sale');
  if (!sale) return;
  const track = sale.querySelector('.vx-sale-track');
  const cards = [...sale.querySelectorAll('[data-sale-card]')];
  const dots = [...sale.querySelectorAll('[data-sale-dot]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const data=window.VEXORA_DATA;
  const canva=data?.softwares?.find(item=>item.id==='soft-canva');
  const plan=data?.vpnPlans?.find(item=>item.id==='vpn-100');
  for(const [key,item] of [['canva',canva],['vpn',plan]]){
    const amount=sale.querySelector('[data-offer="'+key+'"] .deal-price b');
    if(amount && Number.isFinite(item?.price)) amount.textContent='LKR '+item.price.toLocaleString('en-US');
  }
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
      const previousSlot = card.dataset.slot;
      card.dataset.slot = ['center','right','left'][delta];
      // Route the rear card behind the main offer when it changes sides.
      if (previousSlot && previousSlot !== 'center' && !current && previousSlot !== card.dataset.slot && !reduced.matches) {
        card.animate?.([{opacity:.64},{opacity:0,offset:.28},{opacity:0,offset:.62},{opacity:.64}],{duration:650});
      }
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
