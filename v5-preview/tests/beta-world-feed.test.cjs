'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{createFeed,parse}=require('../beta-world-feed.cjs'),{createServer}=require('../beta-server.cjs');
const now0=1800000000000,msg=(id,message='Synthetic sighting',extra={})=>JSON.stringify({event:'message',topic:'alphapings',time:now0/1000,id,title:'Test',message,...extra});
test('only validated public messages, bounded fields, no attachment or publisher details',()=>{
 const rows=parse([msg('a','old'),msg('a','corrected',{attachment:{url:'https://example.test/'},sender:'private'}),msg('b','x',{topic:'wrong'}),msg('c','x',{time:1}),msg('d','x',{event:'open'})].join('\n'),now0);
 a.deepEqual(rows,[{id:'a',time:now0,title:'Test',message:'corrected'}]);
});
test('cache shares upstream requests, uses incremental cursor and preserves stale reports on failure',async()=>{
 let now=now0,calls=0,urls=[],fail=false;
 const feed=createFeed({now:()=>now,fetcher:async url=>{calls++;urls.push(url);if(fail)throw Error('private upstream error');return new Response(msg('a',calls===1?'first':'corrected'))}});
 const results=await Promise.all([feed(),feed(),feed()]);a.equal(calls,1);a.equal(results[0].messages[0].message,'first');a.equal(results[0].stale,false);
 await feed();a.equal(calls,1);
 now+=120001;const updated=await feed();a.equal(calls,2);a.match(urls[1],/since=a/);a.equal(updated.messages[0].message,'corrected');
 fail=true;now+=120001;const stale=await feed();a.equal(stale.stale,true);a.equal(stale.messages[0].message,'corrected');a.doesNotMatch(stale.error,/private upstream error/);
});
test('feed endpoint is optional and only available after beta authentication',async()=>{
 for(const enabled of [false,true]){
  let calls=0;const server=createServer({password:'synthetic-beta-password-only',worldFeedEnabled:enabled,worldFetch:async()=>{calls++;return new Response(msg('a'))},now:()=>now0});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  try{const base='http://127.0.0.1:'+server.address().port,auth={Authorization:'Basic '+Buffer.from('beta:synthetic-beta-password-only').toString('base64')};
   a.equal((await fetch(base+'/api/world-feed')).status,401);a.equal(calls,0);
   const res=await fetch(base+'/api/world-feed',{headers:auth});a.equal(res.status,enabled?200:404);
   if(enabled){a.equal((await res.json()).messages.length,1);a.equal(calls,1);a.match(res.headers.get('content-security-policy'),/connect-src 'self'/)}
   else a.match(res.headers.get('content-security-policy'),/connect-src 'none'/);
   a.equal((await fetch(base+'/beta-world-feed.cjs',{headers:auth})).status,404);
  }finally{await new Promise(r=>server.close(r))}
 }
});
