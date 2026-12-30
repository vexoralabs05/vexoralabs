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
  const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting, boundingClientRect} of entries) {
      if (!isIntersecting) continue;
      reveal.unobserve(target);
      if (motion.matches && boundingClientRect.top > 80 && !target.matches(':focus-within, :target')) {
        target.classList.add('signal-enter');
        target.addEventListener('animationend', () => target.classList.remove('signal-enter'), {once:true});
      }
    }
  }, {rootMargin:'0px 0px -3%'});

  const blocks = 'main section, main article, main .tool-panel, .ft-tool-card, .profile-directory, .sg-info-card, .vx-footer-grid';
  for (const el of document.querySelectorAll(blocks)) {
    const rect = el.getBoundingClientRect();
    if (rect.top < innerHeight || !rect.height || el.closest('dialog, [role="dialog"], [hidden]')) continue;
    if (rect.height > innerHeight * 1.4 || el.parentElement.closest('[data-vx-reveal]')) continue;
    el.setAttribute('data-vx-reveal','');
    reveal.observe(el);
  }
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
