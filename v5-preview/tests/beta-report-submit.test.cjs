'use strict';
const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-context-feedback.js'),R=require('../beta-report-submit.cjs'),{createServer}=require('../beta-server.cjs');
const token='synthetic-test-only-not-a-real-token',origin='https://beta.example.test',config={token,origin};
const row=A.create({id:'report-fixture',build:'test-build',category:'Layout or controls',description:'Wrong spacing\n@someone <img src=x> \n```',target:{module:'Adventure',page:'Route library',kind:'control',path:[1,2]},confirmed:true},[],1700000000000)[0];
const input={confirmedPublic:true,report:A.exportReport(row)};
test('only reviewed public reports and allowlisted fields enter issue body',()=>{
 a.equal(R.configuration({}),null);a.throws(()=>R.configuration({BETA_REPORT_GITHUB_TOKEN:token,BETA_REPORT_ORIGIN:'http://bad.test'}));
 a.deepEqual(R.configuration({BETA_REPORT_GITHUB_TOKEN:token,BETA_REPORT_ORIGIN:origin}),config);
 a.throws(()=>R.payload({...input,confirmedPublic:false}));
 const issue=R.payload({...input,report:{...input.report,report:{...row,privateInventory:'DO NOT SEND'}}});
 a.match(issue.title,/^\[Beta report\]/);a.match(issue.body,/    @someone/);a.doesNotMatch(issue.body,/privateInventory|DO NOT SEND|synthetic-test-only/);
});
test('authenticated configured endpoint rejects cross-origin and invalid reports and returns verified receipt',async()=>{
 let calls=0;
 const server=createServer({password:'synthetic-beta-password-only',reportConfig:config,reportFetch:async(url,opts)=>{
  calls++;a.equal(url,'https://api.github.com/repos/Aalund21/pokemmo-companion/issues');a.equal(opts.headers.Authorization,'Bearer '+token);
  return {status:201,json:async()=>({number:999,html_url:'https://github.com/Aalund21/pokemmo-companion/issues/999'})};
 }});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 try{
  const base='http://127.0.0.1:'+server.address().port,auth='Basic '+Buffer.from('beta:synthetic-beta-password-only').toString('base64');
  const send=(body,headers={})=>fetch(base+'/api/beta-report',{method:'POST',headers:{Authorization:auth,Origin:origin,'Sec-Fetch-Site':'same-origin','Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  a.equal((await send(input,{Authorization:''})).status,401);
  a.equal((await send(input,{Origin:'https://evil.example'})).status,403);
  a.equal((await send({...input,confirmedPublic:false})).status,400);
  a.equal(calls,0);
  const response=await send(input);a.equal(response.status,201);a.deepEqual(await response.json(),{status:201,number:999,url:'https://github.com/Aalund21/pokemmo-companion/issues/999'});a.equal(calls,1);
  a.equal((await fetch(base+'/beta-report-submit.cjs',{headers:{Authorization:auth}})).status,404);
 }finally{await new Promise(r=>server.close(r))}
});
