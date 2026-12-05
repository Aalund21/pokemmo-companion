/* Run with Playwright available via NODE_PATH. No real provider calls or data. */
const a=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const code=fs.readFileSync(path.join(__dirname,'../v5-private-callout-history.js'));
const server=http.createServer((req,res)=>{
 if(req.url==='/history.js'){res.setHeader('Content-Type','text/javascript');res.end(code);return}
 if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><script src="/history.js"></script><p>Private test fixture</p>');return}
 res.writeHead(404);res.end();
});
async function run(p,origin){
 const outside=[];await p.context().route('**/*',r=>{
  if(r.request().url().startsWith(origin+'/'))return r.continue();
  outside.push(r.request().url());return r.abort();
 });
 await p.goto(origin);
 const initial=await p.evaluate(async()=>{
  const H=V5PrivateCalloutHistory,db=indexedDB,key='local_profile_alphaA',other='local_profile_alphaB';
  const testRows=Array.from({length:4651},(_,i)=>({reportedAt:new Date(Date.UTC(2025,0,1,0,i)).toISOString(),species:'Synthetic Mon',region:'Unova',area:'Route 8'}));
  const pkt={format:H.FORMAT,kind:'alpha',source:H.SOURCES.alpha,basis:'provider-approved-export',rows:[...testRows,testRows[0]]};
  const bad={...pkt,rows:[testRows[0],{...testRows[1],reporter:'must not persist'}]};
  const refused=await H.importPacket(db,key,bad,{approved:true}).then(()=>false,()=>true);
  const empty=await H.statistics(db,key);
  const [p1,p2]=await Promise.all([H.importPacket(db,key,pkt,{approved:true}),H.importPacket(db,key,pkt,{approved:true})]);
  const raised=await H.importPacket(db,key,{...pkt,rows:[testRows[0],testRows[0],testRows[0]]},{approved:true});
  const alt={...pkt,kind:'swarm',source:H.SOURCES.swarm,rows:[{...testRows[0],subzone:'Unknown Cave'}]};
  await H.importPacket(db,key,alt,{approved:true});
  return {refused,empty:empty.counts,raised:[raised.added,raised.duplicateCopiesAdded],parallel:[p1.added,p2.added].sort((x,y)=>x-y),other:(await H.statistics(db,other)).counts};
 });
 a.deepEqual(initial,{refused:true,empty:{alpha:0,swarm:0},raised:[0,1],parallel:[0,4651],other:{alpha:0,swarm:0}});
 await p.reload();
 const after=await p.evaluate(async()=>{
  const H=V5PrivateCalloutHistory,db=indexedDB,k='local_profile_alphaA',other='local_profile_alphaB';
  const stats=await H.statistics(db,k,[{id:'unova:route-8',region:'Unova',name:'Route 8'}]);
  const clear=await H.clear(db,k,{confirmed:true});
  return {counts:stats.counts,areas:stats.groups.map(g=>[g.mapReferenceAreaId,g.routingEligible,g.reportCount,g.duplicateCopies]),removed:clear.removed,remaining:(await H.statistics(db,k)).counts,other:(await H.statistics(db,other)).counts};
 });
 a.deepEqual(after,{counts:{alpha:4651,swarm:1},areas:[['unova:route-8',false,4651,2],[null,false,1,0]],removed:4652,remaining:{alpha:0,swarm:0},other:{alpha:0,swarm:0}});
 a.deepEqual(outside,[]);
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{browser=await chromium.launch();const page=await browser.newPage();await run(page,'http://127.0.0.1:'+server.address().port);console.log('IndexedDB atomic rejection, 4,651-row dedupe, reload, isolation, exact-area and clear passed (synthetic only).')}
 finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
