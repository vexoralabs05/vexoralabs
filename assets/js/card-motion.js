(function(){'use strict';
const mq=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)');if(mq&&mq.matches)return;
if(!('IntersectionObserver' in window)||!window.CSS||!CSS.supports('translate','0 10px'))return;
const selector='main article, main .vx-card, main .glass-card, main .isp-card, main .about-glass, main .contact-way, main .contact-info-block, main .tool-card, main .status-stat, .audience-card, .story-card, .letter-card';
const excluded='footer,header,nav,dialog,[role="dialog"],.modal-wrap,#qr-modal,#vpn-order-modal,.tree-card,#vx-site-mobile-nav';
const observed=new WeakSet();
const done=new WeakSet();
let observer=new IntersectionObserver(entries=>{let seq=0;entries.forEach(entry=>{if(!entry.isIntersecting)return;const el=entry.target;observer.unobserve(el);if(done.has(el))return;done.add(el);if((mq&&mq.matches)||el.closest(excluded)||el.closest('#vpn-grid.vpn-filter-animate'))return;
el.style.setProperty('--vx-card-delay',Math.min(seq++,3)*30+'ms');el.classList.add('vx-visible-card-lift');
el.addEventListener('animationend',function finish(e){if(e.animationName!=='vxVisibleCardLift')return;el.classList.remove('vx-visible-card-lift');el.style.removeProperty('--vx-card-delay');el.removeEventListener('animationend',finish);});
});},{threshold:.07,rootMargin:'0px 0px -2% 0px'});
function consider(el){if(!el||el.nodeType!==1||observed.has(el)||el.closest(excluded))return;const parent=el.parentElement&&el.parentElement.closest(selector);if(parent&&!parent.closest(excluded))return;observed.add(el);observer.observe(el);}
function scan(root){if(root.nodeType===1&&root.matches(selector))consider(root);if(root.querySelectorAll)root.querySelectorAll(selector).forEach(consider);}
scan(document);
if('MutationObserver' in window){new MutationObserver(records=>{records.forEach(rec=>rec.addedNodes.forEach(scan));}).observe(document.body,{childList:true,subtree:true});}
if(mq&&mq.addEventListener)mq.addEventListener('change',e=>{if(e.matches){observer.disconnect();document.querySelectorAll('.vx-visible-card-lift').forEach(el=>{el.classList.remove('vx-visible-card-lift');el.style.removeProperty('--vx-card-delay');});}});
})();