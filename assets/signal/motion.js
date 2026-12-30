(() => {
  'use strict';
  // Keep the static HTML interactive even if the optional module is unavailable.
  const main = document.querySelector('main');
  if (!main || !('IntersectionObserver' in window)) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [
    '.home-service-card','.vx-sale-track','.offer','.plan','.config-card','.rate-card',
    '#softwareGrid article','.ft-tool-card','.cl-product','.sg-app','.sg-info-card',
    '.about-division','.about-value-grid > li','.about-steps > li','.about-reasons li',
    '.iptv-panel','.iptv-card','.status-card','.metric','.desk-channel','.web-studio article',
    '.va-card','.tool-panel','.desk-form','.profile-list li','.glass-card'
  ].join(',');
  const headers = 'h2,.store-head,.home-services-heading,.about-heading,.profile-heading';
  const hero = main.querySelector('.vx-cinematic-stage,section#home,.vx-error-card');
  const seen = new WeakSet();
  const registered = new WeakSet();
  const active = new Map();
  const ease = [.22, 1, .36, 1];
  let animate;
  const ready = !preference.matches && import('https://esm.sh/framer-motion@12.23.24/dom/mini?bundle')
      .then(module => { animate = module.animate; })
      .catch(() => {}); // CSS handles first paint, offline visits and blocked imports.
  const excluded = el => el.closest('dialog,[role="dialog"],[hidden],.mobile-nav-panel,.vx-hot-sale .vx-sale-card') || el.matches('.vx-home-stats');
  function run(el, delay, kind) {
    el.removeAttribute('data-vx-pending');
    if (preference.matches || el.matches(':focus-within,:target') || document.hidden) return;
    // Use Framer Motion's DOM API without hydrating or replacing existing nodes.
    if (animate && el.animate && getComputedStyle(el).transform === 'none') {
      const heroEntry = kind === 'vx-saas-hero-enter';
      const original = [el.style.opacity, el.style.transform];
      try {
        const playback = animate(el, {
          opacity: [0, 1],
          transform: [heroEntry ? 'translateY(24px)' : 'translateY(16px)', 'translateY(0px)']
        }, { duration: heroEntry ? .83 : .76, ease, delay: delay / 1000 });
        const finish = () => {
          if (!active.delete(el)) return;
          playback.cancel();
          [el.style.opacity, el.style.transform] = original;
        };
        active.set(el, finish);
        playback.finished.then(finish, finish);
        return;
      } catch {
        [el.style.opacity, el.style.transform] = original;
      }
    }
    el.style.setProperty('--vx-saas-delay', delay + 'ms');
    el.classList.add(kind);

    const finish = e => {
      if (e && (e.target !== el || !e.animationName.startsWith('vxSaas'))) return;
      el.classList.remove(kind);
      active.delete(el);
      el.removeEventListener('animationend', finish);
      el.removeEventListener('animationcancel', finish);
    };
    active.set(el,finish);
    el.addEventListener('animationend', finish);
    el.addEventListener('animationcancel', finish);
  }
  // DOM equivalent of whileInView, viewport={{ once: true, amount: 0.15 }}.
  // Group by actual grid parent so unrelated headings never delay a row.
  const reveal = new IntersectionObserver(entries => {
    const groups = new Map();
    for (const entry of entries) {
      const el = entry.target;
      if (seen.has(el)) continue;
      if (!entry.isIntersecting) {
        if (!preference.matches && entry.boundingClientRect.top >= innerHeight && entry.boundingClientRect.width)
          el.setAttribute('data-vx-pending','');
        continue;
      }
      if (entry.intersectionRatio < .15 && entry.boundingClientRect.height * .15 <= innerHeight) continue;
      seen.add(el);
      reveal.unobserve(el);
      const parent = el.parentElement;
      const index = groups.get(parent) || 0;
      groups.set(parent, index + 1);
      run(el, Math.min(index, 5) * 85, 'vx-saas-enter');
    }
  }, {threshold: [0,.15]});
  function register(el) {
    if (registered.has(el) || !el.isConnected || excluded(el) ||
      (hero && hero.contains(el)) || (el.closest(cards) && !el.matches(cards))) return;
    registered.add(el);
    el.setAttribute('data-vx-saas-reveal','');
    if (el.matches(cards) && !el.matches('.tool-panel,.desk-form,.metric,.vx-sale-track') && !el.querySelector('input,select,textarea')) {
      el.setAttribute('data-vx-saas-card','');
      if(getComputedStyle(el).position==='static')el.setAttribute('data-vx-saas-position','');
      const rim=document.createElement('span');rim.className='vx-saas-rim absolute inset-0 pointer-events-none';rim.setAttribute('aria-hidden','true');el.append(rim);
    }
    if (preference.matches) { seen.add(el); return; }
    reveal.observe(el);
  }
  function scan() {
    for (const el of main.querySelectorAll(cards)) {
      if (!el.parentElement.closest(cards)) register(el);
    }
    for (const el of main.querySelectorAll(headers)) {
      if (!el.closest(cards) && !el.parentElement.closest(headers)) register(el);
    }
    for (const el of main.querySelectorAll('section,article')) {
      if (!el.matches(cards) && !el.closest(cards) && !el.querySelector(cards+','+headers+',section,article')) register(el);
    }
    const footer = document.querySelector('.vx-footer-grid');
    if (footer) register(footer);
  }
  if (hero) {
    const h1 = hero.querySelector('h1');
    const selection = [];
    const add = el => { if (el && !selection.some(x=>x===el||x.contains(el)||el.contains(x))) selection.push(el); };
    // Explicit order: headline, subheading, action group, major artwork.
    add(h1);
    add(hero.querySelector('.intro-body > p,.profile-copy > p:not(.profile-location),.studio-copy > p:not(.text-red-400),.cl-runway-copy > p,.sg-hero-copy > p,.iptv-hero-grid > div > p,.desk-intro > p:not(.desk-label),p:not([aria-hidden]):not([class*="kicker"]):not([class*="eyebrow"]):not(.profile-location):not(.desk-label):not(.store-kicker):not(.text-red-400)'));
    const actionGroup=hero.querySelector('.intro-actions,.cl-actions,.sg-actions,.sg-hero-actions,.profile-actions,.studio-actions,.iptv-actions,.desk-actions,.hero-actions');
    if(actionGroup) add(actionGroup);
    else for(const el of hero.querySelectorAll('a[href],button')) {
      if(!el.closest('form') && selection.length<5) add(el);
    }
    const artwork=hero.querySelector('.home-cyber-art img,.profile-portrait,.studio-visual,.iptv-panel-visual,.cl-runway-art,.cl-runway-visual,.sg-progress,.sg-hero-art,.sg-hero-visual,.hero-visual,.about-stats');
    add(artwork);
    const eyebrow=hero.querySelector('.home-eyebrow,.profile-location,.cl-kicker,.sg-eyebrow,.iptv-eyebrow,.desk-label,.rate-kicker,.store-kicker');
    if(eyebrow&&!selection.includes(eyebrow))selection.unshift(eyebrow);
    for (const el of selection) {
      el.setAttribute('data-vx-saas-hero','');
      if (ready) el.setAttribute('data-vx-pending','');
    }
    // Never wait on the network for the hero. Allow cached modules one frame.
    const start = () => selection.forEach((el,i) => run(el,i*85,'vx-saas-hero-enter'));
    if (ready) Promise.race([ready,new Promise(resolve=>requestAnimationFrame(resolve))]).then(start);
    else start();
    hero.classList.add('vx-saas-stage');
    const orb=document.createElement('span');orb.className='vx-saas-orb absolute rounded-full pointer-events-none';orb.setAttribute('aria-hidden','true');hero.append(orb);
  }
  scan();
  let batch=0;
  const mutations=new MutationObserver(records=>{
    if(records.some(r=>[...r.addedNodes].some(n=>n instanceof Element && (n.matches(cards)||n.querySelector(cards))))&&!batch){
      batch=requestAnimationFrame(()=>{batch=0;scan()});
    }
  });
  mutations.observe(main,{childList:true,subtree:true});
  // Focus is never hidden by a delayed entrance.
  document.addEventListener('focusin',e=>{
    e.target.closest('[data-vx-pending]')?.removeAttribute('data-vx-pending');
    for (const [el, finish] of active) if (el.contains(e.target)) finish();
  });
  preference.addEventListener?.('change',()=>{
    if(preference.matches){
      for(const finish of active.values()) finish();
      document.querySelectorAll('[data-vx-pending]').forEach(el=>el.removeAttribute('data-vx-pending'));
    }
  });
  // Pause decorative motion off-screen, on hover/focus, and in background tabs.
  const ribbon=main.querySelector('.home-service-ribbon');
  const stages=[...main.querySelectorAll('.vx-cinematic-stage,section#home,.home-service-card')];
  if(ribbon)stages.push(ribbon);
  const stageObserver=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries)target.classList.toggle('vx-onstage',isIntersecting);
  },{threshold:0});
  stages.forEach(el=>stageObserver.observe(el));
  if(ribbon){
    // Change speed, never the track position. Only run frames during a short ramp.
    if (ribbon.firstElementChild?.getAnimations) {
      const track = ribbon.firstElementChild;
      let frame;
      function ramp(stop) {
        cancelAnimationFrame(frame);
        const ticker = track.getAnimations().find(a => a.animationName === 'vxSaasTicker');
        if (!ticker || preference.matches) return;
        const start = performance.now(), from = ticker.playbackRate, to = stop ? 0 : 1;
        function step(now) {
          const t = Math.max(0, Math.min(1, (now - start) / 300));
          // Solve x(t) for cubic-bezier(.22,1,.36,1).
          let a=0, b=1;
          for(let i=0;i<12;i++){
            const u=(a+b)/2;
            if (((.58*u-.24)*u+.66)*u < t) a=u;
            else b=u;
          }
          ticker.updatePlaybackRate(t === 1 ? to : from + (to-from)*(1-(1-b)**3));
          if(t<1) frame=requestAnimationFrame(step);
        }
        frame=requestAnimationFrame(step);
      }
      if (typeof Animation !== 'undefined' && Animation.prototype.updatePlaybackRate) {
        ribbon.classList.add('vx-ramp');
        ribbon.addEventListener('pointerenter', e => { if(e.pointerType==='mouse') ramp(true); });
        ribbon.addEventListener('pointerleave', () => ramp(false));
      }
    }
    const button=ribbon.querySelector('.vx-marquee-toggle');
    if(button){
      button.hidden=false;
      button.addEventListener('click',()=>{
        const paused=ribbon.classList.toggle('vx-marquee-paused');
        button.setAttribute('aria-pressed',String(paused));
        button.setAttribute('aria-label',paused?'Resume service ticker':'Pause service ticker');
        button.textContent=paused?'▶':'Ⅱ';
      });
    }
  }
  const visibility=()=>document.documentElement.classList.toggle('vx-motion-background',document.hidden);
  document.addEventListener('visibilitychange',visibility);visibility();
})();