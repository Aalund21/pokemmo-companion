'use strict';
// Read only explicitly configured channel/webhook pairs. No general channel or user data retained.
const SOURCE='https://alpha.pokemmotools.org/',KINDS=['alpha','swarm','pheno','rotation'],REGIONS=['Kanto','Johto','Hoenn','Sinnoh','Unova'],id=v=>typeof v==='string'&&/^\d{17,20}$/.test(v);
function config(env=process.env){
 if(env.BETA_DISCORD_FEED!=='1')return null;
 const token=env.DISCORD_BOT_TOKEN;if(typeof token!=='string'||!token||/\s/.test(token))throw Error('Missing Discord bot credential');
 const guild=env.DISCORD_GUILD_ID;if(!id(guild))throw Error('Invalid Discord guild ID');
 // Permit staged setup. A half-configured or duplicated pair is an error, not a fallback.
 const pairs=KINDS.flatMap(kind=>{const key='DISCORD_'+kind.toUpperCase(),channel=env[key+'_CHANNEL_ID'],webhook=env[key+'_WEBHOOK_ID'];if(!channel&&!webhook)return [];if(!id(channel)||!id(webhook))throw Error('Missing trusted '+kind+' channel/webhook IDs');return [{kind,channel,webhook}]});
 if(new Set(pairs.map(p=>p.channel)).size!==pairs.length||new Set(pairs.map(p=>p.webhook)).size!==pairs.length)throw Error('Feed IDs must be unique');
 const supported=pairs.filter(p=>p.kind!=='pheno');
 if(!supported.length)throw Error('Configure at least one supported Discord feed pair');
 return {token,guild,pairs:supported};
}
const clean=(s,max=300)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'';
function parse(message,pair,now=Date.now()){
 if(!message||message.channel_id!==pair.channel||message.webhook_id!==pair.webhook||!id(message.id)||!Array.isArray(message.embeds)||message.embeds.length!==1)return null;
 const e=message.embeds[0],title=clean(e.title),observedAt=Date.parse(message.timestamp);
 if(!title||!/^[\w\s.'’♀♂:-]+$/u.test(title)||/\btest\b/i.test(title+' '+String(e.description||''))||!Number.isFinite(observedAt)||observedAt>now+60000)return null;
 const fields=Array.isArray(e.fields)?e.fields.slice(0,25).filter(f=>f&&typeof f.name==='string'&&typeof f.value==='string'):[];
 const chunks=[String(e.description||'').slice(0,4000),...fields.map(f=>f.name.slice(0,200)+': '+f.value.slice(0,1000)),String(e.footer?.text||'').slice(0,1000)];
 const raw=chunks.join('\n').replace(/\*\*/g,'').replace(/\r/g,'');
 const get=key=>clean(raw.match(new RegExp('(?:^|\\n)'+key+':\\s*([^\\n]+)','i'))?.[1]);
 const expires=raw.match(/(?:Des[pP]awns approximately|Next rotation)[^\n]*?<t:(\d{9,12})(?::[A-Za-z])?>/i);
 const time=expires?Number(expires[1])*1000:null;
 const expiry=Number.isSafeInteger(time)&&time>=observedAt&&time<=observedAt+48*3600000?time:null;
 const base={id:message.id,kind:pair.kind,observedAt,expiresAt:expiry,source:'Alphapedia',sourceUrl:SOURCE};
 if(pair.kind==='rotation'){
  if(!/^Pok[eé]mon Rotations$/i.test(title))return null;
  const names=['Altering Cave','Johto Safari','Sinnoh Safari','Trophy Garden','Legendary Roamers'];
  const sections=[];
  for(const name of names){
   const f=fields.find(f=>clean(f.name).replace(/\*\*/g,'')===name);
   const lines=raw.split('\n');const start=lines.findIndex(l=>l.trim().replace(/^#+\s*/,'').replace(/:$/,'')===name);
   let body=f?.value;
   if(!body&&start>=0){const following=lines.slice(start+1);const end=following.findIndex(l=>names.includes(l.trim().replace(/^#+\s*/,'').replace(/:$/,''))||/^Next rotation/i.test(l.trim()));body=following.slice(0,end<0?following.length:end).filter(l=>!/^[-─]{2,}$/.test(l.trim())).join(' ')}
   const v=clean(String(body||'').replace(/[*_]/g,''),500);
   if(v)sections.push({name,value:v,undiscovered:/^undiscovered$/i.test(v)});
  }
  if(!sections.length)return null;
  return {...base,title,sections};
 }
 if(pair.kind==='pheno')return null; // actual payload not yet verified.
 const suffix=pair.kind==='alpha'?'Alpha':'Swarm',match=title.match(new RegExp('^(.{1,80}) '+suffix+'$','i'));
 if(!match)return null;
 const region=get('Region'),area=get('Location');
 if(!REGIONS.includes(region)||!area)return null;
 return {...base,title,species:clean(match[1],80),region,area,hm:get('HMs Required'),notes:get('Notes'),shinyTier:get('Shiny Tier')};
}
function createReader(cfg,{fetcher=fetch,now=Date.now,interval=120000}={}){
 let pending=null,lastAttempt=-Infinity,rows=[],status={};
 async function refresh(){
  lastAttempt=now();
  for(const pair of cfg.pairs.filter(p=>p.kind!=='pheno')){
   try{
    const response=await fetcher('https://discord.com/api/v10/channels/'+pair.channel+'/messages?limit=20',{headers:{Authorization:'Bot '+cfg.token},redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!response.ok){if(response.status===429){for(const p of cfg.pairs)status[p.kind]={last:status[p.kind]?.last||0,error:true};break}throw Error('Discord read failed')}
    let bytes=0;const parts=[];for await(const chunk of response.body){bytes+=chunk.length;if(bytes>1024*1024)throw Error('Oversized response');parts.push(Buffer.from(chunk))}const body=Buffer.concat(parts).toString('utf8');
    const messages=JSON.parse(body);if(!Array.isArray(messages)||messages.length>20)throw Error('Invalid response');
    const fresh=messages.map(m=>parse(m,pair,now())).filter(Boolean);
    // Replace channel snapshot, so deleted/corrected messages don't remain falsely current.
    rows=[...rows.filter(r=>r.kind!==pair.kind),...fresh];status[pair.kind]={last:now(),error:false};
   }catch{status[pair.kind]={last:status[pair.kind]?.last||0,error:true}}
  }
 }
 return async()=>{if(pending)await pending;else if(now()-lastAttempt>=interval){pending=refresh().finally(()=>{pending=null});await pending}
 return {source:'Alphapedia',sourceUrl:SOURCE,reports:rows.filter(r=>now()-r.observedAt<=48*3600000).sort((a,b)=>b.observedAt-a.observedAt),status:Object.fromEntries(KINDS.map(kind=>{const supported=kind!=='pheno',configured=supported&&cfg.pairs.some(p=>p.kind===kind),s=status[kind];return [kind,{supported,configured,last:configured?(s?.last||0):0,stale:!configured||!s?.last||!!s?.error||now()-s.last>interval*2}]}))}};
}
module.exports={config,parse,createReader};
