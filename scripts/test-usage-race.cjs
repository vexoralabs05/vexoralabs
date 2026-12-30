const fs=require('fs'),assert=require('assert/strict'),{JSDOM}=require('jsdom');
(async ()=>{
for (const path of ['usage.html','usage/index.html']){
 const dom=new JSDOM(fs.readFileSync(path,'utf8'),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://vexoralabs.com.lk/usage'}),w=dom.window,d=w.document;
 w.matchMedia=()=>({matches:true,addEventListener(){}});
 w.eval([...d.scripts].find(x=>x.textContent.includes('async function checkUsage')).textContent);
 const input=d.querySelector('#portalId'),dash=d.querySelector('#dashboard'); let pending=[];
 w.fetch=()=>new Promise(resolve=>pending.push(resolve));
 function set(code){input.value=code;input.dispatchEvent(new w.Event('input',{bubbles:true}));}
 function finish(code){pending.shift()({ok:true,json:async()=>({success:true,customer:{name:code},usage:{totalGB:100,usedGB:20,remainingGB:80}})});}
 set('SYNTHETIC-A');let a=w.checkUsage();finish('SYNTHETIC-A');await a;assert.equal(dash.style.display,'block');
 set('SYNTHETIC-B');assert.equal(dash.style.display,'none');let b=w.checkUsage();set('SYNTHETIC-C');finish('SYNTHETIC-B');await b;assert.equal(dash.style.display,'none');
 let c=w.checkUsage();finish('SYNTHETIC-C');await c;assert.equal(dash.style.display,'block');assert.equal(d.querySelector('#customerName').textContent,'SYNTHETIC-C');
 let refresh=w.checkUsage();assert.equal(dash.style.display,'none');finish('SYNTHETIC-C');await refresh;assert.equal(dash.style.display,'block');
 dom.window.close();console.log('PASS stale response and refresh',path);
}})().catch(e=>{console.error(e);process.exit(1)});
