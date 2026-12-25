import assert from 'node:assert/strict';
import {audit,targetURL} from '../assets/tools/vexora-local-audit.mjs';
const token='vexora-audit-'+'a'.repeat(32);
let calls=0;
const result=await audit('https://sample.org/',token,async u=>{calls++;return u.pathname.includes('.well-known')?{status:200,body:token}:{status:200,headers:{'content-type':'text/html','strict-transport-security':'max-age=86400','set-cookie':'PRIVATE'},body:'<title>Title</title><h1>One</h1>',elapsedMs:10,certificateValidTo:'2030-01-01'}});
assert.equal(calls,2);assert.equal(result.ownershipProofVerified,true);assert.equal(result.htmlSummary.h1Count,1);assert(!JSON.stringify(result).includes('PRIVATE'));
calls=0;await assert.rejects(audit('https://sample.org/',token,async()=>{calls++;return {status:200,body:'wrong'}}));assert.equal(calls,1);
for(const url of ['https://localhost/','https://127.0.0.1/','https://192.168.1.1','http://sample.org','https://x:secret@sample.org','https://sample.org:8000','https://sample.org/?token=x'])assert.throws(()=>targetURL(url));
console.log('PASS website audit: local runner ownership gate, sanitized evidence, and target restrictions');
