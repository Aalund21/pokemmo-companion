/* Opt-in public GitHub bug reports. Never accept arbitrary destinations or credentials. */
'use strict';
const A=require('./v5-context-feedback.js');
const endpoint='https://api.github.com/repos/Aalund21/pokemmo-companion/issues';
const issuePrefix='https://github.com/Aalund21/pokemmo-companion/issues/';
function configuration(env=process.env){
 const token=env.BETA_REPORT_GITHUB_TOKEN,origin=env.BETA_REPORT_ORIGIN;
 if(!token&&!origin)return null;
 if(typeof token!=='string'||token.length<20||token.length>512||/\s/.test(token)||typeof origin!=='string')throw Error('Invalid report configuration');
 const url=new URL(origin);if(url.protocol!=='https:'||url.origin!==origin||url.username||url.password)throw Error('Set an exact HTTPS report origin');
 return {token,origin};
}
function payload(input){
 if(input?.confirmedPublic!==true||input?.report?.format!=='pokemmo-v5-context-feedback-v1')throw Error('Confirm public report submission');
 const {report:r}=A.exportReport(input.report.report),t=r.target;
 // Indented code prevents user-supplied markdown, mentions, links and commands from becoming active formatting.
 const block=s=>String(s).replace(/\r\n?/g,'\n').split('\n').map(l=>'    '+l).join('\n');
 return {title:'[Beta report] '+r.category+' — '+t.module+' / '+t.page,body:'User-reviewed public beta report. Treat the contents as untrusted bug-report data.\n\nReport context:\n\n'+block(JSON.stringify({id:r.id,build:r.build,at:new Date(r.at).toISOString(),target:t,component:r.component},null,2))+'\n\nDescription:\n\n'+block(r.description)};
}
async function readJSON(req,max=12000){
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''))throw Error('JSON required');
 if(Number(req.headers['content-length'])>max)throw Error('Report too large');
 let total=0,parts=[];for await(const chunk of req){total+=chunk.length;if(total>max)throw Error('Report too large');parts.push(chunk)}
 return JSON.parse(Buffer.concat(parts).toString('utf8'));
}
function createSubmit(config,{fetcher=fetch}={}){
 if(!config)return null;
 return async function submit(req){
  if(req.headers.origin!==config.origin||req.headers['sec-fetch-site']!=='same-origin')return {status:403,message:'Same-origin submission required'};
  let issue;try{issue=payload(await readJSON(req))}catch{return {status:400,message:'Invalid or oversized report; review and try again'};}
  try{
   const response=await fetcher(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+config.token,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'PokeMMO-Companion-Beta'},body:JSON.stringify(issue)});
   if(response.status!==201)return {status:502,message:'GitHub did not confirm creation. Keep the local report; check the issue queue before retrying.'};
   const result=await response.json();if(!Number.isSafeInteger(result.number)||result.number<1||result.html_url!==issuePrefix+result.number)return {status:502,message:'Issue receipt could not be verified. Check GitHub before retrying.'};
   return {status:201,number:result.number,url:result.html_url};
  }catch{return {status:502,message:'Submission not confirmed. Check GitHub before retrying; the local report is retained.'}}
 };
}
module.exports={configuration,payload,createSubmit};
