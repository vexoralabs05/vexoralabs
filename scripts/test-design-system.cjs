const fs=require('node:fs'),assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const read=p=>fs.readFileSync(p,'utf8'),base='https://vexoralabs.com.lk';
const routes=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
const htmlPath=u=>new URL(u).pathname==='/'?'index.html':new URL(u).pathname.slice(1)+'.html';
for(const u of routes){
 const f=htmlPath(u), d=new JSDOM(read(f),{url:u}).window.document;
 assert(!d.querySelector('link[href*="editorial.css"],link[href*="home-studio.css"],link[href*="design-system.css"]'),f);
 assert(d.querySelector('link[href*="cinematic-footer.css"]'),f);
 assert(!read(f).includes('cdnjs.cloudflare.com/ajax/libs/font-awesome'),f);
 assert(d.querySelector('link[rel=canonical]').href===u,f);
 assert(d.querySelectorAll('h1').length===1,f);
 const css=d.querySelector('link[href*="assets/vendor/fontawesome"]');
 if(css)assert(fs.existsSync(new URL(css.href).pathname.slice(1)),f);
}
const contact=new JSDOM(read('contact.html'),{url:base+'/contact'}).window.document;
assert(contact.querySelector('#contact-form button[type=submit]').disabled);
assert(!contact.querySelector('#contact-name').name&&!contact.querySelector('#contact-notes').name);
assert(!contact.querySelector('#contact-form').hasAttribute('onsubmit'));
const sw=read('software.html');assert(sw.includes('14 October 2025')&&!sw.includes('Unlocks Windows Defender Advanced Threat Protection'));
assert(!read('assets/js/data.js').includes('Unlocks Windows Defender Advanced Threat Protection'));
const status=new JSDOM(read('status.html')).window.document;
assert(status.querySelector('header.site-header .mobile-nav-toggle'));
assert(status.querySelector('header.site-header #vpn-dropdown'));
for(const p of ['usage.html','usage/index.html']){
 const dom=new JSDOM(read(p),{url:base+'/usage',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window,d=w.document;
 w.matchMedia=()=>({matches:true,addEventListener(){}});
 w.eval([...d.scripts].find(s=>s.textContent.includes('function displayUsage')).textContent);
 const fake=(usage)=>({customer:{name:'Synthetic',packageName:'Test'},usage:{usedGB:20,uploadGB:4,downloadGB:16,status:'Active',expiry:'2027-01-01T00:00:00Z',...usage},updatedAt:'2026-12-29T00:00:00Z'});
 w.displayUsage(fake({unlimited:true}));
 assert.equal(d.getElementById('donut').dataset.quotaState,'uncapped');
 assert.equal(d.getElementById('quotaBar').hidden,true);
 assert.equal(d.getElementById('quotaLegend').hidden,true);
 assert(d.getElementById('usagePercent').textContent.includes('20'));
 assert.equal(d.getElementById('trafficPercent').textContent,'Unlimited');
 w.displayUsage(fake({unlimited:false,totalGB:100,remainingGB:80}));
 assert.equal(d.getElementById('donut').dataset.quotaState,'capped');
 assert(!d.getElementById('quotaBar').hidden);
 assert(d.getElementById('usagePercent').textContent.includes('20.0%'));
 w.displayUsage(fake({unlimited:false,status:'Expired'}));
 assert.equal(d.getElementById('donut').dataset.quotaState,'unknown');
 assert(d.getElementById('quotaBar').hidden);
 assert.equal(d.getElementById('trafficPercent').textContent,'Not available');
 dom.window.close();
}
const ru=new JSDOM(read('ru.html'),{url:base+'/ru',runScripts:'outside-only',pretendToBeVisual:true});
const rw=ru.window,rd=rw.document;
rw.matchMedia=()=>({matches:true,addEventListener(){}});
rw.eval(read('assets/js/ru-locales.js'));
const rs=[...rd.scripts].find(x=>x.textContent.includes('function applyLanguage'));
rw.eval(rs.textContent);
rd.dispatchEvent(new rw.Event('DOMContentLoaded'));
for(const lang of ['ru','si','en','fr']){
 const sel=rd.querySelector('#ru-language-select');sel.value=lang;sel.dispatchEvent(new rw.Event('change',{bubbles:true}));
 assert.equal(rd.documentElement.lang,lang);
}
ru.window.close();
const home=new JSDOM(read('index.html'),{url:base,runScripts:'outside-only',pretendToBeVisual:true});
const hw=home.window,hd=hw.document;
hw.matchMedia=()=>({matches:false,addEventListener(){}});
hw.eval(read('assets/js/home-motion.js'));
const carousel=hd.querySelector('.vx-hot-sale'),pause=carousel.querySelector('[data-sale-pause]');
assert.equal(pause.getAttribute('aria-label'),'Pause automatic sliding');
carousel.querySelector('[data-sale-next]').focus();
assert.equal(pause.getAttribute('aria-label'),'Resume automatic sliding');
pause.click();assert.equal(pause.getAttribute('aria-label'),'Pause automatic sliding');
home.window.close();
console.log('PASS: restored shared styles and canonical/H1 checks for 23 routes; no native personal fields; common Status nav; product claims; capped/unlimited/unknown usage on both routes; four locales; keyboard pause/resume.');
