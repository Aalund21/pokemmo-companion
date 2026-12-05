/* Optional authenticated beta report delivery. No automatic capture or real GitHub calls in tests. */
'use strict';
const crypto=require('node:crypto'),A=require('./v5-context-feedback.js');
const REPO='Aalund21/pokemmo-companion',ENDPOINT='https://api.github.com/repos/'+REPO+'/issues',MAX=8192;
function config(env=process.env){
 const token=env.BETA_GITHUB_ISSUE_TOKEN,origin=env.BETA_REPORT_ORIGIN;
 if(!token&&!origin)return null;
 if(typeof token!=='string'||token.length<20||token.length>512||!/^[-_a-zA-Z0-9]+$/.test(token)||typeof origin!=='string')throw Error('Invalid report configuration');
 const u=new URL(origin);
 if(u.protocol!=='https:'||u.origin!==origin||u.username||u.password)throw Error('Report origin must be the exact HTTPS origin');
 return {token,origin};
}
function exact(obj,keys,optional=[]){return obj&&typeof obj==='object'&&!Array.isArray(obj)&&keys.every(k=>Object.hasOwn(obj,k))&&Object.keys(obj).every(k=>keys.includes(k)||optional.includes(k))}
function validate(x){
 if(!exact(x,['format','report'])||x.format!=='pokemmo-v5-context-feedback-v1'||!exact(x.report,['id','build','at','target','component','category','description'])||!exact(x.report.target,['module','page','kind','path'],['feature']))throw Error('Invalid report schema');
 const r=A.exportReport(x.report).report;
 if(!/^[A-Za-z0-9-]{1,120}$/.test(r.id))throw Error('Invalid report ID');
 return r;
}
function issue(r){
 // Indented code blocks render user text literally, avoiding markdown links, HTML or mentions.
 const literal=s=>String(s).split(/\r\n|\r|\n/).map(x=>'    '+x.replace(/@/g,'＠')).join('\n');
 const info=['Build: '+r.build,'Page: '+r.target.module+' / '+r.target.page,'Kind: '+r.target.kind,'Feature: '+(r.target.feature||'none'),'Position: '+(r.target.path.join(' / ')||'Entire page'),'Component: '+r.component,'Report reference: '+r.id].join('\n');
 return {title:'Beta report: '+r.category,body:'Explicitly submitted beta feedback. Review before implementation.\n\n'+literal(info)+'\n\nDescription:\n\n'+literal(r.description)};
}
function readJson(req){return new Promise((resolve,reject)=>{
 let parts=[],bytes=0,done=false;const finish=(err,value)=>{if(done)return;done=true;clearTimeout(timer);req.removeListener('data',data);req.removeListener('end',end);req.removeListener('error',fail);req.removeListener('aborted',fail);if(err){req.resume();reject(err)}else resolve(value)};
 const data=b=>{bytes+=b.length;if(bytes>MAX){finish(Error('Report too large'));return}parts.push(b)};
 const end=()=>{try{finish(null,JSON.parse(Buffer.concat(parts).toString('utf8')))}catch{finish(Error('Invalid JSON'))}};
 const fail=()=>finish(Error('Incomplete request'));
 const timer=setTimeout(fail,10000);req.on('data',data);req.on('end',end);req.on('error',fail);req.on('aborted',fail);
})}
function createReporter(cfg,{fetcher=fetch,now=Date.now}={}){
 if(!cfg)return null;
 const receipts=new Map(),attempts=[];
 return async function submit(req){
  if(req.headers.origin!==cfg.origin||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return {status:403,body:{error:'Report origin rejected'}};
  if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''))return {status:415,body:{error:'JSON required'}};
  if(req.headers['content-length']&&(!/^\d+$/.test(req.headers['content-length'])||Number(req.headers['content-length'])>MAX))return {status:413,body:{error:'Report too large'}};
  let r;try{r=validate(await readJson(req))}catch{return {status:400,body:{error:'Invalid or oversized report'}}}
  const sig=crypto.createHash('sha256').update(JSON.stringify(r)).digest('hex'),previous=receipts.get(r.id);
  if(previous){if(previous.sig!==sig)return {status:409,body:{error:'Report ID conflict'}};if(previous.receipt)return {status:200,body:previous.receipt};return {status:409,body:{error:'Previous submission pending or uncertain. Check the development queue before retrying.'}}}
  const t=now();while(attempts.length&&attempts[0]<=t-86400000)attempts.shift();
  if(attempts.length>=15||attempts.filter(x=>x>t-3600000).length>=5||receipts.size>=500)return {status:429,body:{error:'Report submission budget reached'}};
  attempts.push(t);receipts.set(r.id,{sig});
  try{
   const response=await fetcher(ENDPOINT,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+cfg.token,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},body:JSON.stringify(issue(r)),signal:AbortSignal.timeout(15000)});
   if(response.status!==201){if([400,401,403,404,422,429].includes(response.status))receipts.delete(r.id);return {status:502,body:{error:'GitHub did not accept the report. Local report retained.'}}}
   const x=await response.json(),number=x.number,url='https://github.com/'+REPO+'/issues/'+number;
   if(!Number.isSafeInteger(number)||number<=0||x.html_url!==url)throw Error('Unexpected receipt');
   const receipt={number,url};receipts.set(r.id,{sig,receipt});return {status:201,body:receipt};
  }catch{return {status:502,body:{error:'Submission outcome uncertain. Check GitHub before retrying; local report retained.'}}}
 };
}
module.exports={config,createReporter,validate,issue,REPO,MAX};
