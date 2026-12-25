#!/usr/bin/env node
// Vexora Labs: local, read-only website audit. No telemetry or dependency installation.
import https from 'node:https';
import dns from 'node:dns';
import net from 'node:net';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const MAX_BODY=1024*1024, TIMEOUT=10000;
const headersToCheck=['strict-transport-security','content-security-policy','x-content-type-options','x-frame-options','referrer-policy','permissions-policy'];
const blocked=new net.BlockList();
for(const [ip,bits] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]]) blocked.addSubnet(ip,bits);
const publicIPv4=ip=>net.isIP(ip)===4&&!blocked.check(ip);
export function targetURL(value){
 const u=new URL(value);
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||u.search||net.isIP(u.hostname)||!u.hostname.includes('.')||/\.(?:local|localhost|internal|lan|home|test|invalid|example)$/i.test(u.hostname)||u.hostname.endsWith('.'))throw new Error('Enter an authorized public HTTPS website without credentials, query strings or custom ports.');
 return u;
}
const lookup=(host,o,cb)=>dns.lookup(host,{family:4,all:true},(error,addresses)=>{
 if(error||!addresses?.length||addresses.some(x=>!publicIPv4(x.address)))return cb(new Error('Public IPv4 address required'));
 const chosen=addresses[0];if(o?.all)cb(null,[chosen]);else cb(null,chosen.address,4);
});
function request(url,max=MAX_BODY,lookupFn=lookup){
 return new Promise((resolve,reject)=>{
  const started=Date.now();
  const req=https.request(url,{method:'GET',lookup:lookupFn,family:4,headers:{'User-Agent':'Vexora-Local-Audit/1.0','Accept':'text/html,text/plain','Accept-Encoding':'identity'},agent:false},res=>{
   const cert=res.socket.getPeerCertificate();let size=0;const chunks=[];
   res.on('data',b=>{size+=b.length;if(size>max){res.destroy();reject(new Error('Response exceeds safe audit size limit'));}else chunks.push(b)});
   res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString('utf8'),elapsedMs:Date.now()-started,certificateValidTo:cert?.valid_to||null}));
   res.on('error',reject);
  });
  const t=setTimeout(()=>req.destroy(new Error('Request timed out')),TIMEOUT);req.on('close',()=>clearTimeout(t));req.on('error',reject);req.end();
 });
}
export function summarizeHTML(html){
 return {titlePresent:/<title\b[^>]*>\s*[^<\s]/i.test(html),viewportPresent:/<meta\b[^>]*name\s*=\s*["']?viewport\b/i.test(html),descriptionPresent:/<meta\b[^>]*name\s*=\s*["']?description\b/i.test(html),h1Count:(html.match(/<h1\b/gi)||[]).length,approxMissingAlt:(html.match(/<img\b[^>]*>/gi)||[]).filter(x=>!/\balt\s*=/i.test(x)).length};
}
export async function audit(target,token,requestFn=request){
 const u=targetURL(target);
 if(!/^vexora-audit-[0-9a-f]{32}$/.test(token))throw new Error('Invalid ownership challenge. Run prepare first.');
 const proof=await requestFn(new URL('/.well-known/vexora-audit.txt',u),4096);
 if(proof.status!==200||proof.body.trim()!==token)throw new Error('Ownership could not be verified. No audit performed.');
 const r=await requestFn(u,MAX_BODY);
 const contentType=String(r.headers['content-type']||'');
 const headers={};for(const name of headersToCheck)if(r.headers[name])headers[name]=String(r.headers[name]).slice(0,2048);
 return {schema:'vexora-local-audit-v1',target:u.href,generatedAt:new Date().toISOString(),scope:'Single authorized HTTPS URL; no redirects, port scans, exploit attempts or authenticated testing',ownershipProofVerified:true,httpStatus:r.status,responseTimeMs:r.elapsedMs,certificateValidTo:r.certificateValidTo,headers,headersComplete:true,htmlSummary:/text\/html|application\/xhtml\+xml/i.test(contentType)?summarizeHTML(r.body):null,limitations:['Single page only; source checks are heuristic, not a rendered UI test.','No vulnerability exploitation, open-port scan, authentication or infrastructure test.','Report is client-generated and is not an independent security certification.']};
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 try{
  const [action,url,token]=process.argv.slice(2);const target=targetURL(url);
  console.log('VEXORA LABS | Local Website Audit');
  if(action==='prepare'){const challenge='vexora-audit-'+crypto.randomBytes(16).toString('hex');console.log('For the authorized site only, publish this exact text at '+new URL('/.well-known/vexora-audit.txt',target).href);console.log(challenge);console.log('After publishing, run: node vexora-local-audit.mjs run "'+target.href+'" '+challenge);console.log('Remove the challenge file after the audit.');}
  else if(action==='run'){const output=await audit(target.href,token);const name='vexora-audit-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';await fs.writeFile(name,JSON.stringify(output,null,2),{flag:'wx',mode:0o600});console.log('Report saved: '+name);console.log('Audit process complete. No background service is running. You may delete the downloaded runner and ownership challenge yourself.');}
  else throw new Error('Usage: node vexora-local-audit.mjs prepare https://your-domain.com/');
 }catch(e){console.error('Audit stopped: '+e.message);process.exitCode=1}
}
