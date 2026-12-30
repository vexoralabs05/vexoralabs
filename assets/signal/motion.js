(() => {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  if (!('IntersectionObserver' in window)) return;

  // Never hide content while waiting for JS, navigation or a restored scroll position.
  const hero = document.querySelector('.reactor');
  if (hero) {
    new IntersectionObserver(([entry]) => {
      hero.classList.toggle('in-view', entry.isIntersecting);
    }).observe(hero);
  }
  // One visibility observer and one frame per scroll update. Only visible card lighting is recalculated.
  // Content is always visible by default, including with scripts disabled.
  const cards = [
    '.home-service-card','.offer','.plan','.config-card','.rate-card',
    '#softwareGrid article','.ft-tool-card','.cl-product','.sg-app','.sg-info-card',
    '.about-division','.about-value-grid > li','.about-steps > li','.about-reasons li',
    '.iptv-panel','.iptv-card','.status-card','.metric','.desk-channel',
    '.web-studio article','.va-card','.tool-panel','.desk-form','.profile-list li'
  ].join(',');
  const headings = 'main h2, main .store-head, main .home-services-heading, main .about-heading, main .profile-heading';
  const elements = new Set(document.querySelectorAll(cards));
  for (const el of document.querySelectorAll(headings)) {
    if (!el.closest(cards) && !el.parentElement.closest('main .store-head, main .home-services-heading, main .about-heading, main .profile-heading')) {
      elements.add(el);
    }
  }
  for (const el of document.querySelectorAll('main section, .vx-footer-grid')) {
    // Generic pages still get a section reveal, but never double-animate nested content.
    if (!el.matches('.vx-cinematic-stage,.vx-hot-sale') && !el.querySelector(cards+', h2')) elements.add(el);
  }
  const states = new WeakMap();
  const litCards = new Set();
  let lightingFrame = 0;
  const clamp = n => Math.max(0, Math.min(1,n));
  function paintLighting() {
    lightingFrame = 0;
    if (!motion.matches) return;
    const vh = innerHeight;
    // Read all visible card rectangles before writing CSS variables.
    const updates = [...litCards].map(el => {
      const r = el.getBoundingClientRect();
      const p = clamp((vh-r.top)/(vh+r.height));
      return [el, p, Math.pow(Math.sin(Math.PI*p),1.25)];
    });
    for (const [el,p,glow] of updates) {
      el.style.setProperty('--vx-light-position', ((p*200)-100).toFixed(1)+'%');
      el.style.setProperty('--vx-light-intensity', glow.toFixed(3));
    }
  }
  function queueLighting() {
    if (motion.matches && !lightingFrame) lightingFrame=requestAnimationFrame(paintLighting);
  }
  window.addEventListener('scroll',queueLighting,{passive:true});
  window.addEventListener('resize',queueLighting,{passive:true});
  const reveal = new IntersectionObserver(entries => {
    const entering = entries.filter(entry => entry.isIntersecting)
      .sort((a,b) => a.boundingClientRect.top-b.boundingClientRect.top || a.boundingClientRect.left-b.boundingClientRect.left);
    for (const entry of entries) {
      if (entry.isIntersecting) continue;
      const el = entry.target;
      states.set(el, true);
      if (el.hasAttribute('data-vx-scroll-card')) {
        litCards.delete(el);
        el.style.setProperty('--vx-light-intensity','0');
        continue;
      }
      if (el.classList.contains('vx-scroll-in')) el.classList.add('vx-scroll-settled');
      el.classList.remove('vx-scroll-in');
    }
    entering.forEach(({target, boundingClientRect}, index) => {
      if (target.hasAttribute('data-vx-scroll-card')) {
        litCards.add(target);
        queueLighting();
        return;
      }
      if (!states.get(target) || !motion.matches || target.matches(':focus-within, :target')) return;
      target.style.setProperty('--vx-reveal-delay', Math.min(index % 4 * 65,195)+'ms');
      target.style.setProperty('--vx-reveal-y', boundingClientRect.top < 0 ? '-15px' : '23px');
      target.classList.remove('vx-scroll-settled');
      target.classList.add('vx-scroll-in');
    });
  }, {rootMargin:'0px 0px -7% 0px',threshold:0.08});
  for (const el of elements) {
    if (el.closest('dialog,[role="dialog"],[hidden],.vx-sale-track,.site-header,.mobile-nav-panel') || el.querySelector('dialog[open]')) continue;
    const rect = el.getBoundingClientRect();
    if (!rect.height || rect.height > innerHeight * 1.6) continue;
    el.setAttribute('data-vx-scroll','');
    el.addEventListener('animationend', event => {
      if (event.target === el && event.animationName === 'vxScrollArrival') {
        el.classList.add('vx-scroll-settled');
        el.classList.remove('vx-scroll-in');
      }
    });
    // The first viewport is already readable; only animate content entering later.
    states.set(el, rect.top >= innerHeight || rect.bottom <= 0);
    // Illuminate decorative surfaces, never inputs or entire form panels.
    if (el.matches(cards) && !el.matches('.tool-panel,.desk-form,.metric') && !el.querySelector('input,select,textarea')) {
      el.setAttribute('data-vx-scroll-card','');
      if (getComputedStyle(el).position === 'static') el.setAttribute('data-vx-scroll-position','');
      const light = document.createElement('span');
      light.className = 'vx-scroll-light';
      light.setAttribute('aria-hidden','true');
      el.append(light);
    }
    reveal.observe(el);
  }
  // Honor an OS preference change immediately, including if a reveal is underway.
  motion.addEventListener?.('change', () => {
    for (const el of elements) {
      el.classList.remove('vx-scroll-in');
      if (!motion.matches) el.style.setProperty('--vx-light-intensity','0');
    }
    queueLighting();
  });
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

/* Pause purely decorative art motion as soon as it is off-screen. */
(() => {
  if (!('IntersectionObserver' in window)) return;
  const stages = document.querySelectorAll('.vx-cinematic-stage, body[data-view=ru] main > section#home');
  if (!stages.length) return;
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      target.classList.toggle('vx-onstage', isIntersecting);
    }
  }, {rootMargin:'0px', threshold:0.08});
  for (const stage of stages) observer.observe(stage);
})();
