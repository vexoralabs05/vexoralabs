'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const inspect = require('../assets/js/config-format-check.js');
const id = '00000000-0000-4000-8000-000000000000';
const v = (host='example.invalid',port='443',query='type=ws&security=tls') => 'vless://'+id+'@'+host+':'+port+'?'+query;
const json = obj => 'vmess://'+Buffer.from(JSON.stringify(obj)).toString('base64');
test('VLESS local syntax and summary, no sensitive content exposed', () => {
  const x = inspect(v()+'#private%20remark');
  assert.equal(x.ok,true); assert.equal(x.port,443); assert.equal(x.protocol,'VLESS');
  assert.equal(x.transport,'WebSocket'); assert.equal(x.security,'TLS');
  for (const secret of [id,'example.invalid','private']) assert.equal(JSON.stringify(x).includes(secret),false);
});
test('VMess base64 JSON accepts plain and URL-safe base64, rejects malformed input', () => {
  const cfg = {add:'example.invalid',port:'443',net:'ws',tls:'tls',id};
  const a = json(cfg);
  assert.equal(inspect(a).ok,true);
  assert.equal(inspect('vmess://'+a.slice(8).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')).ok,true);
  for (const val of ['vmess://bad!','vmess://====',json(null),json({add:'example.invalid',port:9,id:'invalid'}),json({add:'https://example.invalid',port:9,id})]) assert.equal(inspect(val).ok,false);
});
test('Trojan local format accepts percent-encoded credential, avoids reflection', () => {
  const x = inspect('trojan://secret%40example@example.invalid:443?security=tls');
  assert.equal(x.protocol,'Trojan');
  assert.equal(x.ok,true); assert.equal(JSON.stringify(x).includes('secret'),false);
});
test('reject malformed endpoint, port, authority, unsupported URLs and multiline', () => {
  for (const val of ['https://example.invalid/private',v('example.invalid',0),v('example.invalid',65536),
   v('example.invalid','abcd'),v('example.invalid','443','type=ws&type=grpc'),v('256.0.0.1'),
   v('abc'),v('example.invalid@other.invalid'),v('example.invalid/path'),v()+'\n'+v(),
   'vless://%ZZ@example.invalid:443','vless://@example.invalid:443','x'.repeat(8193)]) {
    assert.equal(inspect(val).ok,false,val.slice(0,90));
  }
});
test('IPv6 and unknown transport report bounded summaries', () => {
  assert.equal(inspect(v('[2001:db8::1]')).ok,true);
  assert.equal(inspect(v('[2001::not-an-ip]')).ok,false);
  assert.equal(inspect(v('example.invalid','443','type=weird%3Cimg%3E')).transport,'Other');
  assert.equal(inspect(v('example.invalid','443','type=weird%3Cimg%3E')).warning.includes('<img>'),false);
  assert.equal(inspect('vless://custom-id@example.invalid:443').warning.includes('Non-UUID'),true);
});
test('entrypoint clears pasted credentials on submit, reset and pagehide; never calls network/storage', () => {
  const code=fs.readFileSync(path.join(__dirname,'../assets/js/config-format-check.js'),'utf8');
  const elements={};
  const eventHandlers={};
  for (const id of ['config-value','config-check','config-clear','config-result','config-details','config-warning','config-protocol','config-port','config-transport','config-security']) {
    elements[id]={textContent:'',value:'',hidden:false,dataset:{},addEventListener(name,callback){this[name]=callback},focus(){}};
  }
  const forbidden=()=>{throw Error('Network/storage unexpectedly used')};
  const sandbox={URL,URLSearchParams,Uint8Array,TextDecoder,atob,document:{getElementById:key=>elements[key]},
    window:{addEventListener:(name,fn)=>eventHandlers[name]=fn},fetch:forbidden,XMLHttpRequest:forbidden,
    WebSocket:forbidden,localStorage:{setItem:forbidden},sessionStorage:{setItem:forbidden}};
  vm.runInNewContext(code,sandbox);
  elements['config-value'].value=v();
  elements['config-check'].click();
  assert.equal(elements['config-value'].value,'');
  assert.equal(elements['config-result'].dataset.state,'pass');
  assert.equal(elements['config-details'].hidden,false);
  assert.equal(elements['config-protocol'].textContent,'VLESS');
  elements['config-clear'].click();
  assert.equal(elements['config-details'].hidden,true);
  elements['config-value'].value=v();
  eventHandlers.pagehide(); assert.equal(elements['config-value'].value,'');
  elements['config-value'].value=v();
  eventHandlers.pageshow(); assert.equal(elements['config-value'].value,'');
});
test('integration retains existing speed test and separates tunnel claims', () => {
  const html=fs.readFileSync(path.join(__dirname,'../connection-check.html'),'utf8');
  assert.match(html,/id="check-speed"/); assert.match(html,/id="download-speed"/);
  assert.match(html,/id="config-value" type="password"/);
  assert.match(html,/config-format-check\.js(?:\?[^"]+)?" defer/);
  assert.match(html,/Actual tunnel: not tested/);
  const speed=fs.readFileSync(path.join(__dirname,'../assets/js/connection-check.js'),'utf8');
  assert.match(speed,/fetch\('\/assets\/images\/vex\.jpg\?sample=/);
});