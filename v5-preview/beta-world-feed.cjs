'use strict';
// Public receive-only topic. Fixed host/path; no player data or credentials forwarded.
const SOURCE='https://ntfy.pokemmotools.org/alphapings/json';
function parse(body,now){
 const out=new Map();
 for(const line of body.split('\n').filter(Boolean)){
  const x=JSON.parse(line);
  if(x.event!=='message'||x.topic!=='alphapings'||typeof x.id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(x.id)||!Number.isSafeInteger(x.time)||x.time*1000>now+60000||x.time*1000<now-12*3600000||typeof x.message!=='string')continue;
  out.set(x.id,{id:x.id,time:x.time*1000,title:typeof x.title==='string'?x.title.slice(0,200):'Community report',message:x.message.slice(0,2000)});
 }
 return [...out.values()].sort((a,b)=>b.time-a.time).slice(0,60);
}
function createFeed({fetcher=fetch,now=Date.now,interval=120000}={}){
 let messages=[],last=0,attempt=-Infinity,pending=null,error='',cursor=null;
 const snapshot=()=>({source:'Alphapedia public notification topic',messages,last,stale:!!error||!last||now()-last>interval*2,error});
 async function refresh(){
  attempt=now();
  try{
   const url=new URL(SOURCE);url.searchParams.set('poll','1');url.searchParams.set('since',cursor||'12h');
   const response=await fetcher(url.href,{redirect:'error',signal:AbortSignal.timeout(8000),headers:{Accept:'application/x-ndjson','User-Agent':'PokeMMO-Companion-Beta'}});
   if(!response.ok)throw Error('Upstream unavailable');
   const parts=[];let size=0;
   for await(const chunk of response.body){size+=chunk.length;if(size>512*1024)throw Error('Response too large');parts.push(Buffer.from(chunk))}
   const fresh=parse(Buffer.concat(parts).toString('utf8'),now());
   const merged=new Map(messages.filter(x=>x.time>=now()-12*3600000).map(x=>[x.id,x]));for(const x of fresh)merged.set(x.id,x);
   messages=[...merged.values()].sort((a,b)=>b.time-a.time).slice(0,60);cursor=fresh[0]?.id||cursor;last=now();error='';
  }catch{error='Community feed unavailable; cached reports may be stale.';cursor=null}
 }
 return async()=>{if(pending)await pending;else if(now()-attempt>=interval){pending=refresh().finally(()=>{pending=null});await pending}return snapshot()};
}
module.exports={createFeed,parse};
