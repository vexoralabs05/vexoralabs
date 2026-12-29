/* Motion enhances existing, visible content. No scroll or navigation interception. */
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !window.IntersectionObserver || !Element.prototype.animate) return;
  const targets = [
    '.service-links > a', '.store-head', '.store-section article', '.support-block > div',
    'main article', '.contact-way', '.contact-compose', '.cl-product', '.tool-panel',
    '.profile-list li', '.desk-form', '.about-glass', '.status-stat', '.rate-card', '.sg-step', '.va-card', '.vx-footer-grid > div'
  ].join(',');
  const playing = new Set();
  const enter = new IntersectionObserver(entries => {
    let stagger = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      enter.unobserve(target);
      if (reduced.matches || target.matches(':focus-within, :target')) continue;
      const small = window.innerWidth <= 767;
      const frame = target.animate([
        { opacity: .68, translate: small ? '0 8px' : '0 14px', scale: '.986' },
        { opacity: 1, translate: '0 0', scale: '1' }
      ], {
        easing: 'cubic-bezier(.16,.8,.26,1)',
        duration: small ? 360 : 540,
        fill: 'backwards',
        delay: Math.min(stagger++, 3) * (small ? 32 : 55)
      });
      playing.add(frame);
      frame.onfinish = frame.oncancel = () => playing.delete(frame);
    }
  }, { threshold: 0, rootMargin: '0px 0px -3%' });

  function observe(node) {
    if (node.nodeType !== 1 || node.closest('dialog,[role="dialog"]')) return;
    if (node.matches(targets)) enter.observe(node);
    else node.querySelectorAll(targets).forEach(el => enter.observe(el));
  }
  observe(document.body);
  // Watch only the result lists. Replacing a filter does not reanimate the whole page.
  const updates = new MutationObserver(records => {
    for (const record of records) {
      record.removedNodes.forEach(node => { if (node.nodeType === 1) enter.unobserve(node); });
      record.addedNodes.forEach(observe);
    }
  });
  document.querySelectorAll('#vpn-grid,#softwareGrid,#toolGrid,#status-grid').forEach(grid => {
    updates.observe(grid, {childList:true});
  });
  reduced.addEventListener?.('change', () => {
    if (!reduced.matches) return;
    updates.disconnect();
    enter.disconnect();
    playing.forEach(animation => animation.cancel());
  });
})();
