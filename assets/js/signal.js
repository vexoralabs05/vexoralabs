/* Progressive presentation layer. The original controls own all state and orders. */
(()=>{
'use strict';
const one=(s,el=document)=>el.querySelector(s), all=(s,el=document)=>[...el.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const create=(tag,c,parent)=>{const el=document.createElement(tag);el.className=c;parent.append(el);return el};
const layout=one('.intro-layout');
if(layout && one('.mascot',layout)){
 const mascot=one('.mascot',layout),stats=one('.vx-home-stats');
 const stage=create('div','signal-stage',layout);
 one('.support-block').prepend(mascot);
 if(stats)layout.append(stats);
 for(let i=0;i<3;i++)create('div','orbit o'+i,stage).append(document.createElement('i'));
 const rotator=create('button','rotator',stage);
 rotator.type='button';rotator.setAttribute('aria-label','Rotate network core');
 const pivot=create('span','pivot',rotator);
 for(let n=0;n<3;n++){
  const shell=create('span','shell s'+n,pivot);
  for(let i=0;i<6;i++)create('i','face',shell);
 }
 let rotation=0;
 function rotate(){rotation+=90;pivot.style.setProperty('--angle',rotation+'deg')}
 rotator.onclick=rotate;
 stage.onpointermove=e=>{
  if(e.pointerType!=='mouse'||reduce.matches)return;
  const r=stage.getBoundingClientRect();
  pivot.style.setProperty('--yaw',((e.clientX-r.left)/r.width-.5)*68+'deg');
  pivot.style.setProperty('--pitch',(.5-(e.clientY-r.top)/r.height)*42+'deg')
 };
 stage.onpointerleave=()=>{pivot.style.removeProperty('--yaw');pivot.style.removeProperty('--pitch')};
 const paths=['vpn','free-tools','iptv','web-development','clothing','software'];
 paths.forEach((path,i)=>{
  const source=one('.desktop-nav a[href="/'+path+'"]');
  if(!source)return;
  const a=create('a','portal p'+i,stage);
  a.href=source.getAttribute('href');
  a.textContent=(one('b',source)||source).textContent.trim();
  a.style.setProperty('--i',i);
 });
 if(window.IntersectionObserver){
  new IntersectionObserver(([e])=>stage.classList.toggle('idle',!e.isIntersecting)).observe(stage);
 }
}
const quota=one('#vpn-quota');
if(quota && quota.options.length>1){
 const bar=create('div','signal-selector',one('.config-filters')||quota.parentNode.parentNode);
 const range=create('input','signal-range',bar), label=create('output','signal-value',bar);
 range.type='range';range.min=0;range.max=quota.options.length-1;range.step=1;
 range.setAttribute('aria-label',quota.labels[0]?.firstChild.textContent.trim()||'Data plan');
 const refresh=()=>{
  range.value=quota.selectedIndex;
  range.style.setProperty('--fill',100*range.value/range.max+'%');
  label.textContent=quota.selectedOptions[0]?.textContent||'';
  range.setAttribute('aria-valuetext',label.textContent);
  if(!reduce.matches)label.animate?.([{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],400)
 };
 range.oninput=()=>{quota.selectedIndex=+range.value;quota.dispatchEvent(new Event('change',{bubbles:true}))};
 quota.addEventListener('change',refresh);refresh();
 one('#vpn-clear-filters')?.addEventListener('click',refresh);
}
all(".rate-table").forEach(t=>{const heads=all("thead th",t);all("tbody tr",t).forEach(row=>all("td",row).forEach((cell,i)=>cell.dataset.field=heads[i]?.textContent.trim()||""))});
document.addEventListener("DOMContentLoaded",()=>{
const dock=one('#vx-site-mobile-nav');
if(dock){
 const center=one('[data-vx-group="Services"]',dock);
 if(center)center.classList.add('signal-hub')
}
});
})();
