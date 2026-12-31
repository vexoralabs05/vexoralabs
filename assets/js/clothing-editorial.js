(()=>{'use strict';
  const root=document.querySelector('#main.clothing');if(!root)return;
  const cards=Array.from(root.querySelectorAll('.cl-product'));
  const products=cards.map(card=>({id:card.dataset.product,name:card.querySelector('h3').textContent.trim(),category:card.dataset.category,desc:card.querySelector('.cl-product-body p').textContent.trim(),src:card.querySelector('img').getAttribute('src'),alt:card.querySelector('img').alt}));
  const ordered=[products.find(x=>x.id==='hoodie'),...products.filter(x=>x.id!=='hoodie')].filter(Boolean);
  let index=0,preference='Not decided',selected=null,last=null;
  const $=id=>document.getElementById(id),reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const photo=$('cl-ed-photo'),preview=$('cl-ed-preview'),heroButton=$('cl-ed-inquire'),showpiece=$('cl-ed-showpiece'),sizeButtons=Array.from(root.querySelectorAll('[data-ed-size]'));
  function render(animate=true,direction=1){
    let item=ordered[index],next=ordered[(index+1)%ordered.length];
    if(!item)return;
    photo.src=item.src;photo.alt=item.alt;$('cl-ed-caption').textContent=item.name;
    $('cl-ed-name').textContent=item.name;$('cl-ed-desc').textContent=item.desc;heroButton.dataset.view=item.id;
    $('cl-ed-position').textContent=String(index+1).padStart(2,'0')+' / '+String(ordered.length).padStart(2,'0');
    $('cl-ed-thumb').src=next.src;$('cl-ed-next-name').textContent=next.name;preview.setAttribute('aria-label','Next featured concept: '+next.name);
    if(animate&&!reduced.matches&&photo.animate){photo.getAnimations().forEach(a=>a.cancel());photo.animate([{opacity:0,transform:'translateX('+direction*16+'px) scale(.97)'},{opacity:1,transform:'translateX(0) scale(1)'}],{duration:440,easing:'cubic-bezier(.22,1,.36,1)'})}
  }
  function cycle(delta){index=(index+delta+ordered.length)%ordered.length;preference='Not decided';sizeButtons.forEach(b=>b.setAttribute('aria-pressed','false'));render(true,delta>0?1:-1)}
  $('cl-ed-prev').addEventListener('click',()=>cycle(-1));$('cl-ed-next').addEventListener('click',()=>cycle(1));preview.addEventListener('click',()=>cycle(1));
  sizeButtons.forEach(b=>b.addEventListener('click',()=>{preference=b.dataset.edSize;sizeButtons.forEach(c=>c.setAttribute('aria-pressed',String(c===b)))}));
  showpiece.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();cycle(e.key==='ArrowLeft'?-1:1)}});
  showpiece.tabIndex=0;let touch=null;
  showpiece.addEventListener('touchstart',e=>{const t=e.changedTouches[0];touch={x:t.clientX,y:t.clientY}},{passive:true});
  showpiece.addEventListener('touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.25)cycle(dx<0?1:-1)},{passive:true});
  render(false);
  const filters=Array.from(root.querySelectorAll('.cl-filters button[data-filter]')),count=root.querySelector('.cl-count');
  filters.forEach(button=>button.addEventListener('click',()=>{const category=button.dataset.filter;filters.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));let n=0;cards.forEach(card=>{card.hidden=category!=='All'&&card.dataset.category!==category;if(!card.hidden)n++});count.textContent=n+' '+(n===1?'concept':'concepts')}));
  const dialog=$('cl-product-dialog');
  function openDetails(button){
    selected=products.find(p=>p.id===button.dataset.view);if(!selected)return;last=button;
    $('cl-dialog-title').textContent=selected.name;$('cl-dialog-desc').textContent=selected.desc;
    $('cl-size').value=button===heroButton?preference:'Not decided';$('cl-qty').value='1';
    if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');$('cl-close').focus();
  }
  root.querySelectorAll('button[data-view]').forEach(button=>button.addEventListener('click',()=>openDetails(button)));
  function close(){if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');if(last)last.focus()}
  $('cl-close').addEventListener('click',close);dialog.addEventListener('click',e=>{if(e.target===dialog)close()});dialog.addEventListener('close',()=>{if(last)last.focus()});
  $('cl-inquiry').addEventListener('submit',e=>{e.preventDefault();if(!selected||!e.currentTarget.reportValidity())return;
    const size=$('cl-size').value,qty=$('cl-qty').value;
    const text='Hi Vexora Clothing! I would like to enquire about '+selected.name+'.\nPreferred size: '+size+'\nQuantity: '+qty+'\nPlease confirm availability, pricing and delivery when available.';
    window.open('https://wa.me/94727397294?text='+encodeURIComponent(text),'_blank','noopener,noreferrer');
  });
})();