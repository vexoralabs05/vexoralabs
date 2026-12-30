(() => {
  'use strict';
  // Native, dependency-free motion; no scroll handlers or per-frame layout reads.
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
  const active = new Set();
  const excluded = el => el.closest('dialog,[role="dialog"],[hidden],.mobile-nav-panel,.vx-hot-sale .vx-sale-card') || el.matches('.vx-home-stats');
  function run(el, delay, kind) {
    if (preference.matches || el.matches(':focus-within,:target') || document.hidden) return;
    el.style.setProperty('--vx-saas-delay', delay + 'ms');
    el.classList.add(kind);
    active.add(el);
    const finish = e => {
      if (e && (e.target !== el || !e.animationName.startsWith('vxSaas'))) return;
      el.classList.remove(kind);
      active.delete(el);
      el.removeEventListener('animationend', finish);
      el.removeEventListener('animationcancel', finish);
    };
    el.addEventListener('animationend', finish);
    el.addEventListener('animationcancel', finish);
  }
  // Once only, with an earlier 10% threshold and short stagger to avoid sudden appearances.
  const reveal = new IntersectionObserver(entries => {
    const entering = entries.filter(e => e.isIntersecting &&
      (e.intersectionRatio >= .10 || e.boundingClientRect.height > innerHeight / .10))
      .sort((a,b) => a.boundingClientRect.top-b.boundingClientRect.top || a.boundingClientRect.left-b.boundingClientRect.left);
    entering.forEach(({target}, index) => {
      if (seen.has(target)) return;
      seen.add(target);
      reveal.unobserve(target);
      run(target, Math.min(index * 65, 195), 'vx-saas-enter');
    });
  }, {threshold:[0,.10],rootMargin:'0px 0px 32px 0px'});
  function register(el) {
    if (registered.has(el) || !el.isConnected || excluded(el) ||
      (hero && hero.contains(el)) || (el.closest(cards) && !el.matches(cards))) return;
    registered.add(el);
    el.setAttribute('data-vx-saas-reveal','');
    if (el.matches(cards) && !el.matches('.tool-panel,.desk-form,.metric,.vx-sale-track') && !el.querySelector('input,select,textarea')) {
      el.setAttribute('data-vx-saas-card','');
      if(getComputedStyle(el).position==='static')el.setAttribute('data-vx-saas-position','');
      const rim=document.createElement('span');rim.className='vx-saas-rim';rim.setAttribute('aria-hidden','true');el.append(rim);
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
    selection.forEach((el,i)=>{el.setAttribute('data-vx-saas-hero','');run(el,i*85,'vx-saas-hero-enter');});
    hero.classList.add('vx-saas-stage');
    const orb=document.createElement('span');orb.className='vx-saas-orb';orb.setAttribute('aria-hidden','true');hero.append(orb);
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
    const target=e.target.closest('.vx-saas-enter,.vx-saas-hero-enter');
    if(target)target.classList.remove('vx-saas-enter','vx-saas-hero-enter');
  });
  preference.addEventListener?.('change',()=>{
    if(preference.matches){
      for(const el of active)el.classList.remove('vx-saas-enter','vx-saas-hero-enter');
      active.clear();
    }
  });
  // Pause decorative motion off-screen, on hover/focus, and in background tabs.
  const ribbon=main.querySelector('.home-service-ribbon');
  const stages=[...main.querySelectorAll('.vx-cinematic-stage,section#home')];
  if(ribbon)stages.push(ribbon);
  const stageObserver=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries)target.classList.toggle('vx-onstage',isIntersecting);
  },{threshold:0});
  stages.forEach(el=>stageObserver.observe(el));
  if(ribbon){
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