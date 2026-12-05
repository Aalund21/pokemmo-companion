'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),R=require('../beta-report-delivery.cjs');
const password='synthetic-report-password-123',origin='https://beta.example.test',auth='Basic '+Buffer.from('beta:'+password).toString('base64');
const report=(id='r-1')=>({format:'pokemmo-v5-context-feedback-v1',report:{id,build:'test',at:123,target:{module:'Dashboard',page:'Overview',kind:'page',path:[]},component:'',category:'Layout or controls',description:'Synthetic @user <script> \n\`\`\`'}});
test('validated fixed destination and inert report text',()=>{
 const r=R.validate(report());a.equal(R.issue(r).title,'Beta report: Layout or controls');a.match(R.issue(r).body,/    Synthetic ＠user/);a.throws(()=>R.validate({...report(),extra:'secret'}));a.throws(()=>R.validate({...report(),report:{...report().report,token:'secret'}}));a.throws(()=>R.config({BETA_GITHUB_ISSUE_TOKEN:'a'.repeat(30),BETA_REPORT_ORIGIN:'http://beta.example.test'}));
});
test('optional report endpoint rejects unauthenticated, cross-site, malformed and over-quota submissions; exact replay returns receipt',async()=>{
 let calls=0;const s=createServer({password,reportConfig:{token:'synthetic-only-token',origin},reportFetch:async(url,opts)=>{calls++;a.equal(url,'https://api.github.com/repos/Aalund21/pokemmo-companion/issues');a.equal(opts.headers.Authorization,'Bearer synthetic-only-token');a.equal(opts.redirect,'error');a.match(JSON.parse(opts.body).body,/Synthetic/);return new Response(JSON.stringify({number:calls,html_url:'https://github.com/Aalund21/pokemmo-companion/issues/'+calls}),{status:201})}});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));try{const url='http://127.0.0.1:'+s.address().port+'/api/problem-reports',headers={Authorization:auth,Origin:origin,'Content-Type':'application/json','Sec-Fetch-Site':'same-origin'},post=(body,h=headers)=>fetch(url,{method:'POST',headers:h,body:JSON.stringify(body)});
 a.equal((await post(report(),{...headers,Authorization:'bad'})).status,401);
 a.equal((await post(report(),{...headers,Origin:'https://other.example'})).status,403);
 a.equal((await post(report(),{...headers,'Sec-Fetch-Site':'cross-site'})).status,403);
 a.equal((await post(report(),{...headers,'Content-Type':'text/plain'})).status,415);
 a.equal((await post({...report(),extra:true})).status,400);a.equal((await post({huge:'x'.repeat(9000)})).status,413);a.equal(calls,0);
 let first=await post(report());a.equal(first.status,201);a.deepEqual(await first.json(),{number:1,url:'https://github.com/Aalund21/pokemmo-companion/issues/1'});
 a.equal((await post(report())).status,200);a.equal(calls,1);
 a.equal((await post({...report(),report:{...report().report,description:'changed'}})).status,409);
 for(let i=2;i<=5;i++)a.equal((await post(report('r-'+i))).status,201);
 a.equal((await post(report('r-6'))).status,429);a.equal(calls,5);
 }finally{await new Promise(r=>s.close(r))}
});
test('unconfigured endpoint is safe and local report stays available',async()=>{
 const s=createServer({password});await new Promise(r=>s.listen(0,'127.0.0.1',r));try{const url='http://127.0.0.1:'+s.address().port+'/api/problem-reports';a.equal((await fetch(url,{method:'POST',headers:{Authorization:auth}})).status,503)}finally{await new Promise(r=>s.close(r))}
});
