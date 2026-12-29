(function(){'use strict';if(document.getElementById('vx-site-mobile-nav'))return;
const icons={"home":"<path d=\"M3 11.5 12 3l9 8.5V21h-6v-7H9v7H3z\"/>","vpn":"<path d=\"M12 3 20 6v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z\"/><path d=\"m8.5 12 2.5 2.5 4.5-5\"/>","services":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.2\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1.2\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.2\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1.2\"/>","tools":"<path d=\"M13 4a5 5 0 0 0-6 6L3 14a2 2 0 0 0 0 3l4 4 2-2 5-5a5 5 0 0 0 6-6l-3 3-3-1-1-3z\"/>","about":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6m0-10h.01\"/>","contact":"<path d=\"M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-5l-5 4v-4a3 3 0 0 1-3-3z\"/><path d=\"M8 10h8m-8 3h5\"/>","search":"<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"m15.5 15.5 5 5\"/>"};
function svg(key){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg>';}
const groups={VPN:[['VPN Config','Browse VPN configurations','/vpn'],['Pricing','Compare plans and bundles','/pricing'],['Setup Guide','Installation instructions','/setup-guide'],['Usage','Check VPN usage','/usage'],['Free VPN','Christmas offer ended','/free-vpn'],['VPN for Russia','VPN plans for Russia · RU / EN / FR','/ru']],Services:[['Software Store','Software and digital products','/software'],['Web Development','Website services','/web-development'],['IPTV','Streaming and entertainment','/iptv'],['Clothing','Collection preview','/clothing']]};
const pages=[['Home','Vexora Labs homepage','/'],...groups.VPN,...groups.Services,['Free Tools','Online tools','/free-tools'],["Images to PDF","Combine photos into one PDF, arrange the pages and download it on your device.","/image-to-pdf"],["Image compressor","Reduce a photo to fit a file size limit. Choose 100, 200, 500 KB or your own target.","/image-compressor"],["Background remover","Turn a plain product photo background transparent and save the result as a PNG.","/background-remover"],["VPN plan finder","Compare the data allowances and prices for your network and server location.","/free-tools#plan-finder"],['Password Generator','Generate secure passwords','/password-generator'],['Word Counter','Word and character counter','/word-counter'],['Text Case Converter','Convert text case','/text-case-converter'],['URL Encoder / Decoder','Convert URLs','/url-encoder-decoder'],['Website Audit','Local website security and UI audit','/website-audit'],['Status','Network status','/status'],['About','About Vexora Labs','/about'],['Contact','Support and inquiries','/contact'],['Christmas Tree','Share Christmas wishes','/Christmas/']];
function route(p){return p.toLowerCase().replace(/\/index\.html$/,'').replace(/\.html$/,'').replace(/\/$/,'')||'/';}
const current=route(location.pathname);
const nav=document.createElement('nav');nav.id='vx-site-mobile-nav';nav.setAttribute('aria-label','Mobile navigation');
function item(label,key,href,group,active){const a=document.createElement(group?'button':'a');if(group){a.type='button';a.dataset.vxGroup=group;a.setAttribute('aria-haspopup','dialog');a.setAttribute('aria-controls','vx-site-nav-sheet');if(active)a.classList.add('vx-dock-active');}else{a.href=href;if(active)a.setAttribute('aria-current',current===href?'page':'location');}a.innerHTML=svg(key)+'<span></span>';a.querySelector('span').textContent=label;nav.appendChild(a);}
item('Home','home','/',null,current==='/');item('VPN','vpn',null,'VPN',['/vpn','/pricing','/setup-guide','/usage','/free-vpn','/status','/ru'].includes(current));item('Services','services',null,'Services',['/software','/web-development','/iptv','/clothing'].includes(current));item('Free Tools','tools','/free-tools',null,['/free-tools','/image-to-pdf','/image-compressor','/background-remover','/password-generator','/word-counter','/text-case-converter','/url-encoder-decoder','/website-audit'].includes(current));item('About','about','/about',null,current==='/about');item('Contact','contact','/contact',null,current==='/contact');// Keep shortcuts in the document flow so they never cover a form or product.
const main = document.querySelector('main');
if (main) main.after(nav);
else document.body.appendChild(nav);
document.body.classList.add('vx-site-dock-active');
const sheet=document.createElement('dialog');sheet.id='vx-site-nav-sheet';sheet.setAttribute('aria-labelledby','vx-sheet-title');sheet.innerHTML='<div class="vx-dialog-top"><h2 id="vx-sheet-title">Navigation</h2><button class="vx-dialog-close" type="button" aria-label="Close navigation">×</button></div><div id="vx-site-nav-list"></div>';document.body.appendChild(sheet);
const search=document.createElement('dialog');search.id='vx-site-search-dialog';search.setAttribute('aria-labelledby','vx-site-search-title');search.innerHTML='<div class="vx-dialog-top"><div><h2 id="vx-site-search-title">Search Vexora</h2><p class="vx-dialog-caption">Pages, VPN plans and software</p></div><button class="vx-dialog-close" type="button" aria-label="Close search">×</button></div><label for="vx-site-search-input">Search</label><input id="vx-site-search-input" type="search" placeholder="Try Canva, Dialog or Clothing" autocomplete="off"><p id="vx-site-search-count" role="status" aria-live="polite"></p><div id="vx-site-search-results"></div>';document.body.appendChild(search);
const trigger=document.createElement('button');trigger.type='button';trigger.className='vx-top-search-trigger';trigger.setAttribute('aria-label','Search Vexora');trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',search.id);trigger.innerHTML=svg('search')+'<span class="vx-search-label">Search</span>';
const actions=document.querySelector('.site-header-actions');if(actions){actions.insertBefore(trigger,actions.firstChild);}else{const menu=document.querySelector('#status-menu-btn,#mobile-menu-btn');if(menu&&menu.parentElement)menu.parentElement.insertBefore(trigger,menu);}
let lastTrigger=null;function show(d,source){lastTrigger=source||null;if(!d.open){if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');}}
function dismiss(d,restore=true){if(!d.open)return;if(typeof d.close==='function')d.close();else d.removeAttribute('open');if(restore&&lastTrigger&&lastTrigger.isConnected)lastTrigger.focus();}
[sheet,search].forEach(d=>{d.querySelector('.vx-dialog-close').addEventListener('click',()=>dismiss(d));d.addEventListener('click',e=>{if (e.target !== d) return;
  const box = d.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dismiss(d);
});d.addEventListener('close',()=>{if(!sheet.open&&!search.open&&lastTrigger&&lastTrigger.isConnected)lastTrigger.focus();});});
function link(row){const a=document.createElement('a'),t=document.createElement('strong'),desc=document.createElement('small');a.href=row[2];t.textContent=row[0];desc.textContent=row[1];a.append(t,desc);return a;}
nav.querySelectorAll('[data-vx-group]').forEach(b=>b.addEventListener('click',()=>{const name=b.dataset.vxGroup,list=sheet.querySelector('#vx-site-nav-list');sheet.querySelector('#vx-sheet-title').textContent=name;list.replaceChildren(...groups[name].map(link));show(sheet,b);list.querySelector('a')?.focus();}));
const input=search.querySelector('#vx-site-search-input'),results=search.querySelector('#vx-site-search-results'),count=search.querySelector('#vx-site-search-count');
function entries() {
  const data = window.VEXORA_DATA || {};
  const rows = [...pages];
  for (const config of data.vpnConfigs || []) {
    const params = new URLSearchParams({carrier:config.network, config:config.id});
    rows.push([config.name, config.network + ' VPN · ' + config.ipType, '/vpn?' + params + '#vpn-config-section']);
    if (config.ipType === 'Singapore Direct' && !config.hasSLIP) {
      params.set('region','india');
      rows.push([config.name, config.network + ' VPN · India Direct', '/vpn?' + params + '#vpn-config-section']);
    }
  }
  for (const product of data.softwares || []) {
    const id = encodeURIComponent(product.id);
    rows.push([product.name, product.inStock === false ? 'Software · Out of stock' : 'Software · View product', '/software?product=' + id + '#' + id]);
  }
  return rows;
}
function render() {
  const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = terms.length ? entries().filter(([title, detail]) => {
    const label = (title + ' ' + detail).toLowerCase();
    return terms.every(term => label.includes(term));
  }) : pages.filter(row => ['/', '/vpn', '/software', '/web-development', '/free-tools', '/contact'].includes(row[2]));
  results.replaceChildren(...matches.map(link));
  results.scrollTop = 0;
  count.textContent = !terms.length ? 'Popular destinations' : matches.length
    ? matches.length + (matches.length === 1 ? ' result' : ' results')
    : 'No matches. Try a service name or network.';
}
function openSearch(){if(document.body.classList.contains("modal-open")||document.querySelector("dialog[open]:not(#vx-site-nav-sheet)"))return;if(sheet.open)dismiss(sheet,false);input.value='';render();show(search,trigger.isConnected?trigger:document.activeElement);input.focus();}
trigger.addEventListener('click',openSearch);input.addEventListener('input',render);document.addEventListener('keydown',e=>{if(!e.defaultPrevented&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&trigger.isConnected){e.preventDefault();openSearch();}else if(e.key==='Escape'){if(search.open&&typeof search.close!=='function')dismiss(search);if(sheet.open&&typeof sheet.close!=='function')dismiss(sheet);}});const media=window.matchMedia&&window.matchMedia('(max-width:767px)');if(media&&media.addEventListener)media.addEventListener('change',e=>{if(!e.matches&&sheet.open)dismiss(sheet);});
})();