(() => {
  const section=document.querySelector('.vx-home-stats,.about-stats');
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

