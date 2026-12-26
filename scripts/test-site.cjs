const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const read=p=>fs.readFileSync(p,'utf8');
const base='https://vexoralabs.com.lk';
const urls=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.equal(urls.length,23);assert.equal(new Set(urls).size,23);
for(const route of ['/image-to-pdf','/image-compressor','/background-remover','/usage','/status','/ru','/free-vpn','/website-audit']) assert(urls.includes(base+route));
assert(!urls.some(u=>u.includes('testing')));
assert(!urls.includes(base+'/connection-check'));
assert(!fs.existsSync('connection-check.html'));
for(const path of ['vpn.html','free-tools.html','setup-guide.html','assets/js/main.js','assets/js/mobile-nav.js']) assert(!read(path).includes('/connection-check'),path);
for(const file of fs.readdirSync('.').filter(n=>n.endsWith('.html'))){
 const doc=new JSDOM(read(file)).window.document;
 if(doc.querySelector('#vpn-dropdown')) {
  for(const href of ['/usage','/free-vpn']){
   assert.equal(doc.querySelectorAll('#vpn-dropdown a[href="'+href+'"]').length,1,file);
   assert.equal(doc.querySelectorAll('.mobile-nav-submenu a[href="'+href+'"]').length,1,file);
  }
 }
}
for(const file of ['usage.html','usage/index.html','status.html','ru.html']){
 const c=new JSDOM(read(file)).window.document.querySelector('link[rel=canonical]');
 assert(c?.href.startsWith(base),file);
}
for(const f of ['free-vpntesting.html','working_on_it.html']) assert(new JSDOM(read(f)).window.document.querySelector('meta[name=robots]').content.includes('noindex'));
const vpn=new JSDOM(read('vpn.html'),{url:base+'/vpn',runScripts:'outside-only',pretendToBeVisual:true});
const w=vpn.window,d=w.document;
w.matchMedia=()=>({matches:true,addListener(){},removeListener(){}});
assert.equal(d.querySelectorAll('#vpn-grid article').length,36);
assert(!d.querySelector('#rate-sheet-body'));
assert(!read('vpn.html').includes('cdn.tailwindcss.com'));
assert.equal(d.querySelectorAll('#vpn-grid article img').length,36);
for(const n of ['data','main','vpn'])w.eval(read('assets/js/'+n+'.js'));
assert.equal(d.querySelectorAll('#vpn-grid article').length,w.VEXORA_DATA.vpnConfigs.length+12);
d.querySelector('[data-carrier=SLT]').click();
assert.equal(d.querySelectorAll('#vpn-grid article').length,9);
d.querySelector('[data-server=singapore]').click();
assert.equal(d.querySelectorAll('#vpn-grid article').length,3);
d.querySelector('#vpn-clear-filters').click();
assert.equal(d.querySelectorAll('#vpn-grid article').length,36);
d.querySelector('#vpn-grid [data-config]').click();
assert(!d.querySelector('#vpn-order-modal').classList.contains('hidden'));
assert(d.querySelector('#modal-plans input[name=vpn-plan]'));
w.closeVpnModal();
assert(d.querySelector('#vpn-order-modal').classList.contains('hidden'));
vpn.window.close();
for(const [file,selector] of [['software.html','#softwareGrid article'],['pricing.html','#vpn-plan-grid > div'],['pricing.html','#software-table-body tr']]) {
 const dom=new JSDOM(read(file));assert(dom.window.document.querySelectorAll(selector).length>0);dom.window.close();
}

// Installer must not weaken endpoint protection; inspect only, never execute it.
const setup=new JSDOM(read('setup-guide.html'));
const setupDoc=setup.window.document;
const netchCode=setupDoc.querySelector('#netch-installer-code');
assert(netchCode, 'Netch installation command must remain available');
const netchScript=netchCode.value;
assert(!/\b(?:Add-MpPreference|Set-MpPreference|Remove-MpPreference|DisableRealtimeMonitoring|ExclusionPath|Unblock-File)\b|ExecutionPolicy\s+Bypass/i.test(netchScript), 'Installer must not alter security protections or bypass warnings');
for(const expected of ['api.github.com/repos/netchx/netch/releases','Invoke-WebRequest','Expand-Archive','CreateShortcut','Start-Process']){
 assert(netchScript.includes(expected), 'Existing install step missing: '+expected);
}
assert(setupDoc.querySelector('#copy-netch-command')?.getAttribute('onclick')?.includes('netch-installer-code'));
assert(setupDoc.querySelector('a[href="https://github.com/netchx/netch/releases"]'), 'Official release link must remain available');
assert(setupDoc.querySelector('.sg-security-notice')?.textContent.includes('does not change Microsoft Defender'));
assert(setupDoc.querySelector('.sg-security-notice')?.textContent.includes('stop if Windows Security warns'));
setup.window.close();
console.log('PASS: Netch installer leaves endpoint protection unchanged and retains download, extraction, shortcut and launch instructions.');

console.log('PASS: 23 sitemap URLs, public canonicals, noindex controls, both nav menus, static product listings, 36 single-logo VPN cards, filters, modal, rate-sheet removal.');
(async()=>{
 for(const p of ['usage.html','usage/index.html']){
  const dom=new JSDOM(read(p),{url:base+'/usage',runScripts:'outside-only'}),w=dom.window,d=w.document;
  w.eval([...d.scripts].find(s=>s.textContent.includes('Clipboard unavailable')).textContent);
  const btn=d.getElementById('pasteAccessCode'),field=d.getElementById('portalId'),help=d.getElementById('paste-help');
  assert.equal(btn.type,'button');
  assert.equal(d.body.dispatchEvent(new w.MouseEvent('contextmenu',{bubbles:true,cancelable:true})),false);
  assert.equal(field.dispatchEvent(new w.MouseEvent('contextmenu',{bubbles:true,cancelable:true})),true);
  Object.defineProperty(w.navigator,'clipboard',{value:{readText:async()=>'TEST-ACCESS-CODE'},configurable:true});
  btn.click();await new Promise(r=>setTimeout(r,20));assert.equal(field.value,'TEST-ACCESS-CODE');
  Object.defineProperty(w.navigator,'clipboard',{value:{readText:async()=>{throw Error('denied')}},configurable:true});
  btn.click();await new Promise(r=>setTimeout(r,20));assert(help.textContent.includes('Ctrl+V'));
  dom.window.close();
 }
 console.log('PASS usage dashboard clipboard, context menu and fallback on both URLs');
})().catch(e=>{console.error(e);process.exitCode=1});
// Verify the direct purchase journeys without submitting an order.
function catalogPage(file, path, scripts) {
  const dom = new JSDOM(read(file), {url:base+path, runScripts:'outside-only', pretendToBeVisual:true});
  const w = dom.window;
  w.matchMedia = () => ({matches:true});
  for (const script of ['data','main',...scripts]) w.eval(read('assets/js/'+script+'.js'));
  return w;
}
const home = catalogPage('index.html','/', ['storefront']);
const services = home.document.querySelectorAll('#business-divisions a');
assert.deepEqual([...services].map(a=>a.pathname), ['/vpn','/software','/clothing','/web-development']);
const homePlans = [...home.document.querySelectorAll('#home-plans a')];
assert.deepEqual(homePlans.map(a=>new URL(a.href).searchParams.get('plan')), ['vpn-100','vpn-250','vpn-400','vpn-unl']);
for (const a of home.document.querySelectorAll('#home-offers a')) {
  const product = home.Vexora.data.softwares.find(s=>s.id === new URL(a.href).searchParams.get('product'));
  assert(product && product.inStock !== false);
  assert(a.closest('article').textContent.includes(home.Vexora.money(product.price)));
}
home.Vexora.data.softwares.find(s=>s.id==='soft-canva').inStock=false;
home.eval(read('assets/js/storefront.js'));
assert.equal(home.document.querySelectorAll('#home-offers a').length,3);
assert.equal(home.document.querySelector('#home-offers a[href*="canva"]'),null);
home.close();
const finder = catalogPage('free-tools.html','/free-tools',['plan-finder']);
for (const [key,value] of Object.entries({carrier:'Dialog',ip:'Sri Lankan IP',config:'dialog-8',usage:'vpn-250'})) {
  const select = finder.document.querySelector('#finder-'+key);
  select.value = value;
  select.dispatchEvent(new finder.Event('change'));
}
assert.equal(finder.document.querySelector('#finder-price').textContent,'LKR 450');
const target = finder.document.querySelector('#finder-link').getAttribute('href');
const configPage = catalogPage('vpn.html',target,['vpn']);
const catalog = configPage.document;
assert.equal(catalog.querySelectorAll('#vpn-grid article').length,1);
catalog.querySelector('[data-config="dialog-8"]').click();
assert.equal(catalog.querySelector('#modal-plans input:checked').value,'250 GB - LKR 450');
configPage.closeVpnModal();
catalog.querySelector('#vpn-clear-filters').click();
assert.equal(catalog.querySelectorAll('#vpn-grid article').length,36);
assert.equal(catalog.querySelector('#vpn-quota').value,'vpn-250');
configPage.close();
finder.close();
console.log('PASS: service links, stock substitution, plan deep links and finder through configuration.');

/* The unified type row shows 36 variants, while India uses the confirmed direct base rates.
 * Capture the draft locally instead of opening WhatsApp or contacting anyone. */
const india = catalogPage('vpn.html','/vpn',['vpn']);
const ind = india.document;
assert.equal(ind.querySelectorAll('#vpn-grid article').length,36);
assert.equal(ind.querySelectorAll('.config-status').length,36);
assert.equal(ind.querySelectorAll('#server-filters .server-tab').length,4);
assert.equal(ind.querySelectorAll('#carrier-filters img').length,5);
assert.equal(ind.querySelectorAll('#vpn-grid .config-card-bottom').length,36);
assert.equal(new Set([...ind.querySelectorAll('#vpn-grid [data-config]')].map(b=>b.dataset.config+'|'+b.dataset.region)).size,36);
assert.equal(ind.querySelectorAll('#vpn-grid [data-config][data-region=india]').length,12);
assert.equal(ind.querySelector('#vpn-grid .config-region').textContent,'SG SERVER');
ind.querySelector('[data-server=india]').click();
assert.equal(ind.querySelectorAll('#vpn-grid article').length,12);
assert(!ind.querySelector('[data-server=sri]').hidden && !ind.querySelector('[data-server=sri]').disabled);
assert.equal(ind.querySelector('[data-server=singapore]').textContent,'Singapore Direct');
assert([...ind.querySelectorAll('#vpn-grid article')].every(a=>a.textContent.includes('INDIA SERVER')&&a.textContent.includes('India Direct')&&!a.textContent.includes('Sri Lankan IP')));
ind.querySelector('[data-carrier=Dialog]').click();
assert.equal(ind.querySelectorAll('#vpn-grid article').length,4);
ind.querySelector('#vpn-quota').value='vpn-250';
ind.querySelector('#vpn-quota').dispatchEvent(new india.Event('change'));
assert.equal(ind.querySelector('#vpn-grid .config-rate strong').textContent,'LKR 300');
ind.querySelector('#vpn-grid [data-config]').click();
assert(ind.querySelector('#modal-summary').textContent.includes('250 GB - LKR 300 · 30 days · Indian Server · India Direct'));
let draft='';
india.Vexora.openWhatsApp=text=>{draft=text};
india.vpnCheckout();
assert(draft.includes('Indian Server')&&draft.includes('India Direct')&&draft.includes('250 GB - LKR 300'));
ind.querySelector('[data-server=singapore]').click();
assert.equal(ind.querySelectorAll('#vpn-grid article').length,4);
ind.querySelector('[data-server=sri]').click();
assert.equal(ind.querySelectorAll('#vpn-grid article').length,4);
assert.equal(ind.querySelector('#vpn-grid .config-rate strong').textContent,'LKR 450');
ind.querySelector('#vpn-clear-filters').click();
assert.equal(ind.querySelectorAll('#vpn-grid article').length,36);
assert.equal(ind.querySelector('#vpn-quota').value,'vpn-250');
ind.querySelector('#vpn-grid [data-config="dialog-7"][data-region="india"]').click();
assert(ind.querySelector('#modal-summary').textContent.includes('Indian Server · India Direct'));
india.closeVpnModal();
ind.querySelector('#vpn-grid [data-config="dialog-7"][data-region="singapore"]').click();
assert(ind.querySelector('#modal-summary').textContent.includes('Singapore Server · Singapore Direct'));
india.closeVpnModal();
ind.querySelector('[data-server=sri]').click();
assert.equal(ind.querySelectorAll('#vpn-grid article').length,12);
assert(india.location.search.includes('type=sri'));
india.close();
const badIndia=catalogPage('vpn.html','/vpn?region=india&carrier=Dialog&config=dialog-8&plan=vpn-250',['vpn']);
assert.equal(badIndia.document.querySelectorAll('#vpn-grid article').length,4);
assert(!badIndia.location.search.includes('dialog-8'));badIndia.close();
const badRegion=catalogPage('vpn.html','/vpn?region=invalid&carrier=Dialog&config=dialog-8&plan=vpn-250',['vpn']);
assert.equal(badRegion.document.querySelectorAll('#vpn-grid article').length,1);
assert.equal(badRegion.document.querySelector('#vpn-grid .config-rate strong').textContent,'LKR 450');
assert(!badRegion.location.search.includes('region'));badRegion.close();
const finderIndia=catalogPage('free-tools.html','/free-tools',['plan-finder']);
for(const [id,value] of Object.entries({carrier:'Dialog',region:'india',config:'dialog-7',usage:'vpn-250'})){
 const el=finderIndia.document.querySelector('#finder-'+id);
 el.value=value;el.dispatchEvent(new finderIndia.Event('change'));
}
assert.equal(finderIndia.document.querySelector('#finder-price').textContent,'LKR 300');
assert.equal(finderIndia.document.querySelector('#finder-ip').options.length,1);
assert.equal(finderIndia.document.querySelector('#finder-ip').selectedOptions[0].textContent,'India Direct');
const targetIndia=finderIndia.document.querySelector('#finder-link').getAttribute('href');
assert(targetIndia.includes('region=india')&&targetIndia.includes('config=dialog-7')&&targetIndia.includes('plan=vpn-250'));
const handoffIndia=catalogPage('vpn.html',targetIndia,['vpn']);
assert.equal(handoffIndia.document.querySelectorAll('#vpn-grid article').length,1);
assert.equal(handoffIndia.document.querySelector('#vpn-grid .config-rate strong').textContent,'LKR 300');
handoffIndia.close();finderIndia.close();
console.log('PASS: All Types 36 / each type 12; per-card region, base prices, surcharge, rejected invalid deep links, modal and stubbed order draft, finder and reset.');

const brands = ['soft-canva','soft-capcut','soft-ms2024','soft-win11','soft-adobe','soft-ms2021','soft-ms2019','soft-win10','soft-gemini'];
for(const id of brands) {
 assert(fs.existsSync('assets/images/software-art/'+id+'.webp'),id);
 assert(read('assets/css/software-art.css').includes('/assets/images/software-art/'+id+'.webp'),id);
}
for(const f of fs.readdirSync('.').filter(n=>n.endsWith('.html'))){
 const d=new JSDOM(read(f)).window.document;
 const status=d.querySelector('.vx-footer-status.is-website-active');
 if(status){assert.equal(status.tagName,'SPAN',f);assert.match(status.textContent,/System Active/);assert(!status.hasAttribute('href'),f);}
}
assert(!fs.existsSync('assets/js/footer-status.js'));
console.log('PASS: nine software art assets; website-active footer badge is not linked.');
const siteHeader = read('index.html').match(/<header\b[^>]*>[\s\S]*?<\/header>/)[0].replace(/\s+/g,' ');
const siteFooter = read('index.html').match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)[0].replace(/\s+/g,' ');
for(const file of [...fs.readdirSync('.').filter(n=>n.endsWith('.html')&&!['ru.html','free-vpntesting.html','working_on_it.html'].includes(n)),'usage/index.html']){
  const html=read(file);
  assert.equal(html.match(/<header\b[^>]*>[\s\S]*?<\/header>/)[0].replace(/\s+/g,' '),siteHeader,file);
  assert.equal(html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)[0].replace(/\s+/g,' '),siteFooter,file);
  assert(!html.includes('vx-seasonal-snow'),file);
}
assert(read('status.html').includes('assets/js/main.js?v=ui-audit-20261226'));
assert(read('software.html').includes('windows10-mark.svg'));
assert(read('pricing.html').includes('windows10-mark.svg'));
assert(read('free-vpntesting.html').includes('/free-vpn')&&!read('free-vpntesting.html').includes('DEFAULT_PACKAGES'));
assert(read('free-vpn.html').includes('This free VPN offer has ended.'));
for (const f of ['free-vpn.html','free-vpntesting.html']) { const content=read(f); assert(!/(?:vless|vmess|trojan|ss):\/\//i.test(content),f); assert(!/DEFAULT_PACKAGES|goToIspSelection|triggerDownload|qr-modal/.test(content),f); }
assert(fs.existsSync('assets/vendor/fontawesome/webfonts/fa-solid-900.woff2'));
assert(fs.existsSync('assets/js/ru-locales.js')&&fs.existsSync('assets/js/ru-shared-locale.js'));
console.log('PASS: identical English shared nav/footer, guarded campaign, local icon assets, RU language files');
