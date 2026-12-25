const assert = require('node:assert/strict');
const fs = require('node:fs');
const {JSDOM} = require('jsdom');
const read=p=>fs.readFileSync(p,'utf8');
const base='https://vexoralabs.com.lk';
const urls=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.equal(urls.length,20);assert.equal(new Set(urls).size,20);
for(const route of ['/usage','/status','/ru','/free-vpn','/website-audit']) assert(urls.includes(base+route));
assert(!urls.some(u=>u.includes('testing')));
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
assert.equal(d.querySelectorAll('#vpn-grid article').length,24);
assert(!d.querySelector('#rate-sheet-body'));
assert(!read('vpn.html').includes('cdn.tailwindcss.com'));
assert.equal(d.querySelectorAll('#vpn-grid article img').length,24);
for(const n of ['data','main','vpn'])w.eval(read('assets/js/'+n+'.js'));
assert.equal(d.querySelectorAll('#vpn-grid article').length,w.VEXORA_DATA.vpnConfigs.length);
d.querySelector('[data-carrier=SLT]').click();
assert.equal(d.querySelectorAll('#vpn-grid article').length,6);
d.querySelector('[data-server=singapore]').click();
assert.equal(d.querySelectorAll('#vpn-grid article').length,3);
d.querySelector('#vpn-clear-filters').click();
assert.equal(d.querySelectorAll('#vpn-grid article').length,24);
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

console.log('PASS: 20 sitemap URLs, public canonicals, noindex controls, both nav menus, static product listings, 24 single-logo VPN cards, filters, modal, rate-sheet removal.');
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
