'use strict';
// Read only explicitly configured channel/webhook pairs. No general channel or user data retained.
const SOURCE='https://alpha.pokemmotools.org/',KINDS=['alpha','swarm','pheno','rotation'],REGIONS=['Kanto','Johto','Hoenn','Sinnoh','Unova'],id=v=>typeof v==='string'&&/^\d{17,20}$/.test(v);
// Only an exact Discord webhook URL is recognized. Its secret suffix is discarded,
// never returned, logged, or used in a request. Prefer storing the numeric ID alone.
function webhookId(value){
 const s=typeof value==='string'?value.trim():'';
 if(id(s))return {id:s,fromUrl:false};
 const m=s.match(/^https:\/\/(?:discord\.com|discordapp\.com)\/api\/(?:v\d+\/)?webhooks\/(\d{17,20})\/[A-Za-z0-9_-]{10,200}\/?$/);
 return m?{id:m[1],fromUrl:true}:{id:'',fromUrl:false};
}
// Static error descriptions contain variable names only, never credential values.
function config(env=process.env){
 if(env.BETA_DISCORD_FEED!=='1')return null;
 const problems=[],warnings=[];
 const token=typeof env.DISCORD_BOT_TOKEN==='string'?env.DISCORD_BOT_TOKEN.trim():'';
 if(!token||/\s/.test(token)||/^["']|["']$/.test(token)||/^Bot\s/i.test(token))problems.push('Missing Discord bot credential or invalid format: DISCORD_BOT_TOKEN');
 const guild=typeof env.DISCORD_GUILD_ID==='string'?env.DISCORD_GUILD_ID.trim():'';
 if(!id(guild))problems.push('Invalid Discord guild ID: DISCORD_GUILD_ID');
 const pairs=KINDS.flatMap(kind=>{
  const key='DISCORD_'+kind.toUpperCase(),channel=String(env[key+'_CHANNEL_ID']||'').trim(),rawWebhook=String(env[key+'_WEBHOOK_ID']||'').trim(),resolved=webhookId(rawWebhook),webhook=resolved.id;
  if(resolved.fromUrl)warnings.push(key+'_WEBHOOK_ID: full Discord webhook URL supplied; replace with numeric ID only');
  if(!channel&&!rawWebhook)return [];
  if(!id(channel))problems.push('Missing trusted '+kind+' channel/webhook IDs: '+key+'_CHANNEL_ID');
  if(!id(webhook))problems.push('Missing trusted '+kind+' channel/webhook IDs: '+key+'_WEBHOOK_ID');
  return id(channel)&&id(webhook)?[{kind,channel,webhook}]:[];
 });
 for(const field of ['channel','webhook']){
  const groups=new Map();
  for(const p of pairs){const same=groups.get(p[field])||[];same.push('DISCORD_'+p.kind.toUpperCase()+'_'+field.toUpperCase()+'_ID');groups.set(p[field],same)}
  for(const same of groups.values())if(same.length>1)problems.push('Feed IDs must be unique: '+same.join(', '));
 }
 if(!pairs.length)problems.push('Configure at least one Discord feed pair');
 if(problems.length){const err=Error(problems.join('; '));err.code='DISCORD_CONFIGURATION_INVALID';err.safeProblems=problems;throw err}
 return {token,guild,pairs,warnings,shareMessageLinks:env.BETA_DISCORD_MESSAGE_LINKS==='1'};
}
const clean=(s,max=300)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'';
const fieldLabel=s=>clean(s,200).replace(/\*\*/g,'').trim().replace(/:\s*$/,'').trim().toLowerCase();
function trustedMessage(message,pair){return !!(message&&message.channel_id===pair.channel&&message.webhook_id===pair.webhook&&id(message.id))}
function parse(message,pair,now=Date.now()){
 if(!trustedMessage(message,pair)||!Array.isArray(message.embeds)||message.embeds.length>10)return null;
 const matches=message.embeds.map(e=>parseEmbed(message,e,pair,now)).filter(Boolean);
 return matches.length===1?matches[0]:null;
}
function parseEmbed(message,e,pair,now){
 if(!e||typeof e!=='object')return null;const title=clean(e.title),observedAt=Date.parse(message.timestamp);
 if(!title||!/^[\w\s.'’♀♂:-]+$/u.test(title)||/\btest\b/i.test(title+' '+String(e.description||''))||!Number.isFinite(observedAt)||observedAt>now+60000)return null;
 const fields=Array.isArray(e.fields)?e.fields.slice(0,25).filter(f=>f&&typeof f.name==='string'&&typeof f.value==='string'):[];
 const chunks=[String(e.description||'').slice(0,4000),...fields.map(f=>fieldLabel(f.name)+': '+f.value.slice(0,1000)),String(e.footer?.text||'').slice(0,1000)];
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
   const f=fields.find(f=>fieldLabel(f.name)===fieldLabel(name));
   const lines=raw.split('\n');const start=lines.findIndex(l=>fieldLabel(l.trim().replace(/^#+\s*/,''))===fieldLabel(name));
   let body=f?.value;
   if(!body&&start>=0){const following=lines.slice(start+1);const end=following.findIndex(l=>names.some(n=>fieldLabel(n)===fieldLabel(l.trim().replace(/^#+\s*/,'')))||/^Next rotation/i.test(l.trim()));body=following.slice(0,end<0?following.length:end).filter(l=>!/^[-─]{2,}$/.test(l.trim())).join(' ')}
   const v=clean(String(body||'').replace(/[*_]/g,''),500);
   if(v)sections.push({name,value:v,undiscovered:/^undiscovered$/i.test(v)});
  }
  if(!sections.length)return null;
  return {...base,title,sections};
 }
 if(pair.kind==='pheno')return null; // actual payload not yet verified.
 // Provider screenshots show "Alpha Ariados" but "Lucario Swarm".
 const match=pair.kind==='alpha'?(title.match(/^Alpha (.{1,80})$/i)||title.match(/^(.{1,80}) Alpha$/i)):title.match(/^(.{1,80}) Swarm$/i);
 if(!match)return null;
 const region=get('Region'),location=get('Location');
 if(!REGIONS.includes(region)||!location)return null;
 // Only split an explicit approach qualifier, not arbitrary parentheses in area names.
 const approachMatch=location.match(/^(.+?)\s+\((From\s+[^()]+)\)$/i);
 const area=approachMatch?approachMatch[1].trim():location,approach=approachMatch?approachMatch[2]:'';
 const tier=get('Shiny Tier').match(/^(\d{1,2})(?:\s*\||$)/);
 const ratio=get('Male Ratio').match(/^(\d{1,3}(?:\.\d+)?)%$/);
 const maleRatio=ratio&&Number(ratio[1])<=100?Number(ratio[1]):null;
 // Rendered Discord timestamps are not raw payloads: only accept explicit Unix tags.
 const next=raw.match(/\bNext Alpha\s*:?\s*<t:(\d{9,12})(?::[A-Za-z])?>\s*[-–—]\s*<t:(\d{9,12})(?::[A-Za-z])?>/i);
 const from=next?Number(next[1])*1000:null,to=next?Number(next[2])*1000:null;
 const nextAlphaWindow=pair.kind==='alpha'&&Number.isSafeInteger(from)&&Number.isSafeInteger(to)&&from>=observedAt&&to>from&&to<=observedAt+48*3600000?{from,to}:null;
 // Section may be its own embed field or a Markdown heading in the description.
 const movesField=fields.find(f=>fieldLabel(f.name)==='moveset');
 const movesSection=raw.match(/(?:^|\n)\s*(?:#{1,6}\s*)?Moveset:?\s*\n((?:\s*[-*•]\s+[^\n]+\n?){1,8})/i);
 const moves=(movesField?.value||movesSection?.[1]||'').split(/\n/).map(s=>clean(s.replace(/^\s*[-*•]\s+/,'').replace(/\*\*/g,''),100)).filter(Boolean).slice(0,8);
 return {...base,title,species:clean(match[1],80),region,area,approach,location,hm:get('HMs Required'),notes:get('Notes'),shinyTier:tier?tier[1]:'',maleRatio,eggGroup:get('Egg Group'),ability:get('Ability'),moves,nextAlphaWindow,hasRouteIllustration:typeof e.image?.url==='string'&&/^https:\/\//i.test(e.image.url)};
}
function createReader(cfg,{fetcher=fetch,now=Date.now,interval=120000,onStatus=()=>{}}={}){
 let pending=null,lastAttempt=-Infinity,rows=[],status={};
 // Report changes in result code only, not message text, IDs, URLs or credentials.
 function setStatus(kind,next){const previous=status[kind];status[kind]=next;if(previous?.code!==next.code||previous?.trusted!==next.trusted||previous?.embeds!==next.embeds)try{onStatus({kind,code:next.code,received:next.received??null,accepted:next.accepted??null,trusted:next.trusted??null,embeds:next.embeds??null})}catch{/* Diagnostics must not interrupt the reader. */}}
 async function refresh(){
  lastAttempt=now();
  for(const pair of cfg.pairs){
   try{
    const response=await fetcher('https://discord.com/api/v10/channels/'+pair.channel+'/messages?limit=20',{headers:{Authorization:'Bot '+cfg.token},redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!response.ok){const code=({401:'bot-credential-rejected',403:'channel-permission-denied',404:'channel-not-found',429:'rate-limited'})[response.status]||'provider-unavailable';setStatus(pair.kind,{error:true,code,attemptedAt:now(),last:status[pair.kind]?.last||0});if(response.status===429)break;continue}
    let bytes=0;const parts=[];for await(const chunk of response.body){bytes+=chunk.length;if(bytes>1024*1024)throw Error('Oversized response');parts.push(Buffer.from(chunk))}const body=Buffer.concat(parts).toString('utf8');
    const messages=JSON.parse(body);if(!Array.isArray(messages)||messages.length>20)throw Error('Invalid response');
    const trusted=messages.filter(m=>m?.channel_id===pair.channel&&m?.webhook_id===pair.webhook&&id(m.id));
    const diagnostics={trusted:trusted.length,embeds:trusted.filter(m=>Array.isArray(m.embeds)&&m.embeds.length>0).length};
    const fresh=messages.map(m=>parse(m,pair,now())).filter(Boolean).map(r=>cfg.shareMessageLinks===true&&id(cfg.guild)&&id(pair.channel)?{...r,messageUrl:'https://discord.com/channels/'+cfg.guild+'/'+pair.channel+'/'+r.id}:r);
    // Replace channel snapshot, so deleted/corrected messages don't remain falsely current.
    rows=[...rows.filter(r=>r.kind!==pair.kind),...fresh];setStatus(pair.kind,{last:now(),error:false,attemptedAt:now(),code:pair.kind==='pheno'&&diagnostics.trusted?'phenomena-format-pending':fresh.length?'reports-received':messages.length?'no-matching-reports':'channel-empty',received:messages.length,accepted:fresh.length,...diagnostics});
   }catch{setStatus(pair.kind,{last:status[pair.kind]?.last||0,error:true,code:'provider-unavailable',attemptedAt:now()})}
  }
 }
 return async()=>{if(pending)await pending;else if(now()-lastAttempt>=interval){pending=refresh().finally(()=>{pending=null});await pending}
 return {enabled:true,source:'Alphapedia',sourceUrl:SOURCE,reports:rows.filter(r=>now()-r.observedAt<=48*3600000).sort((a,b)=>b.observedAt-a.observedAt),status:Object.fromEntries(KINDS.map(kind=>{const supported=kind!=='pheno',configured=cfg.pairs.some(p=>p.kind===kind),s=status[kind];return [kind,{supported,configured,last:configured?(s?.last||0):0,stale:!configured||!s?.last||!!s?.error||now()-s.last>interval*2,code:!configured?'not-configured':s?.code||'not-fetched',attemptedAt:s?.attemptedAt||0,received:s?.received??null,accepted:s?.accepted??null,trusted:s?.trusted??null,embeds:s?.embeds??null}]}))}};
}
module.exports={config,parse,createReader};
