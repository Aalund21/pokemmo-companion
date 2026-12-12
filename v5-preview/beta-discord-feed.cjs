'use strict';
const {phenoMapId}=require('./v5-latest-world-reports.js');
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
 return {token,guild,pairs,warnings,publicPhenomena:env.BETA_PUBLIC_PHENOMENA!=='0',shareMessageLinks:env.BETA_DISCORD_MESSAGE_LINKS==='1'};
}
const clean=(s,max=300)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,max):'';
function trustedMessage(message,pair){return !!message&&message.channel_id===pair.channel&&message.webhook_id===pair.webhook&&id(message.id)}
function parse(message,pair,now=Date.now()){return parseReport(message,pair,now,()=>{})}
// Discord Components V2 (IS_COMPONENTS_V2 = 1 << 15).
// https://discord.com/developers/docs/components/reference
// Only Text Display content in documented layout containers is eligible; do not read
// button labels, media descriptions, accessory data, URLs or arbitrary nested keys.
// Require one recognizable first-line title; never concatenate multiple reports.
function componentEmbed(message,pair){
 if(!Number.isSafeInteger(message.flags)||(message.flags&32768)===0||!Array.isArray(message.components)||message.components.length>40)return null;
 const texts=[];let nodes=0,length=0,reportMedia=false;
 function walk(list,depth){
  if(!Array.isArray(list)||depth>3)return false;
  for(const c of list){
   if(++nodes>40||!c||typeof c!=='object')return false;
   if(c.type===10){
    if(typeof c.content!=='string'||c.content.length>4000)return false;
    length+=c.content.length;if(length>12000)return false;
    texts.push(c.content);
   }else if(c.type===9||c.type===17){
    if(!walk(c.components,depth+1))return false;
   }else if(c.type===12){
    // Retain only presence of a media gallery, not its URLs, captions or type of artwork.
    if(Array.isArray(c.items)&&c.items.length>0&&c.items.length<=10)reportMedia=true;
   }else if(![1,11,13,14].includes(c.type))return false;
  }
  return true;
 }
 if(!walk(message.components,0))return null;
 const lines=texts.join('\n').replace(/\r/g,'').split('\n').map(l=>l.trim());
 const titleLine=l=>l.replace(/^#{1,6}\s+/,'').replace(/^\*\*(.+)\*\*$/,'$1').trim();
 const isTitle=l=>/^(?:Alpha [\w .’'♀♂-]+|[\w .’'♀♂-]+ (?:Alpha|Swarm)|Pok[eé]mon Rotations)$/iu.test(titleLine(l));
 const first=lines.findIndex(Boolean);
 if(first<0||!isTitle(lines[first])||lines.slice(first+1).some(isTitle))return null;
 const title=titleLine(lines[first]),description=lines.slice(first+1).join('\n');
 if(description.length>4000)return null;
 const normalized=description.replace(/\*\*/g,'');
 // Reject conflicting repeated location metadata, not just the first match.
 for(const key of ['Region','Location'])if((normalized.match(new RegExp('(?:^|\\n)'+key+':','gi'))||[]).length>1)return null;
 return {title,description,reportMedia};
}
function parseReport(message,pair,now,reject){
 const fail=stage=>{reject(stage);return null};
 if(!trustedMessage(message,pair))return fail('trust');
 let e;
 if(Number.isSafeInteger(message.flags)&&(message.flags&32768)!==0){
  if(Array.isArray(message.embeds)&&message.embeds.length)return fail('invalidEmbed');
  e=componentEmbed(message,pair);if(!e)return fail('invalidEmbed');
 }else{
  if(!Array.isArray(message.embeds)||message.embeds.length===0)return fail('noEmbed');
  if(message.embeds.length!==1)return fail('multipleEmbeds');
  e=message.embeds[0];if(!e||typeof e!=='object')return fail('invalidEmbed');
 }const title=clean(e.title),observedAt=Date.parse(message.timestamp);
 if(!title||(!/^[\w\s.'’♀♂:-]+$/u.test(title)&&!(pair.kind==='rotation'&&/^Pokémon Rotations$/i.test(title))))return fail('invalidTitle');
 if(/\btest\b/i.test(title+' '+String(e.description||'')))return fail('testMarker');
 if(!Number.isFinite(observedAt)||observedAt>now+60000)return fail('invalidTimestamp');
 const fields=Array.isArray(e.fields)?e.fields.slice(0,25).filter(f=>f&&typeof f.name==='string'&&typeof f.value==='string'):[];
 const fieldLabel=value=>clean(value.slice(0,200)).replace(/\*\*/g,'').trim().replace(/:\s*$/,'').trim();
 const chunks=[String(e.description||'').slice(0,4000),...fields.map(f=>fieldLabel(f.name)+': '+f.value.slice(0,1000)),String(e.footer?.text||'').slice(0,1000)];
 const raw=chunks.join('\n').replace(/\*\*/g,'').replace(/\r/g,'');
 // Blank fields must never consume the next line as their value.
 const get=key=>clean(raw.match(new RegExp('(?:^|\\n)'+key+':[ \\t]*([^\\n]+)','i'))?.[1]);
 const expires=raw.match(/(?:Des[pP]awns approximately|Next rotation)[^\n]*?<t:(\d{9,12})(?::[A-Za-z])?>/i);
 const time=expires?Number(expires[1])*1000:null;
 const expiry=Number.isSafeInteger(time)&&time>=observedAt&&time<=observedAt+48*3600000?time:null;
 const base={id:message.id,kind:pair.kind,observedAt,expiresAt:expiry,source:'Alphapedia',sourceUrl:SOURCE};
 if(pair.kind==='rotation'){
  if(!/^Pok[eé]mon Rotations$/i.test(title))return fail('kindTitle');
  const names=['Altering Cave','Johto Safari','Sinnoh Safari','Trophy Garden','Legendary Roamers'];
  const sections=[];
  for(const name of names){
   const f=fields.find(f=>fieldLabel(f.name)===name);
   const lines=raw.split('\n');const start=lines.findIndex(l=>l.trim().replace(/^#+\s*/,'').replace(/:$/,'')===name);
   let body=f?.value;
   if(!body&&start>=0){const following=lines.slice(start+1);const end=following.findIndex(l=>names.includes(l.trim().replace(/^#+\s*/,'').replace(/:$/,''))||/^Next rotation/i.test(l.trim()));body=following.slice(0,end<0?following.length:end).filter(l=>!/^[-─]{2,}$/.test(l.trim())).join(' ')}
   const v=clean(String(body||'').replace(/[*_]/g,''),500);
   if(v)sections.push({name,value:v,undiscovered:/^undiscovered$/i.test(v)});
  }
  if(!sections.length)return fail('rotationSections');
  return {...base,title,sections};
 }
 if(pair.kind==='pheno')return fail('unsupportedFormat'); // actual payload not yet verified.
 // Provider screenshots show "Alpha Ariados" but "Lucario Swarm".
 const match=pair.kind==='alpha'?(title.match(/^Alpha (.{1,80})$/i)||title.match(/^(.{1,80}) Alpha$/i)):title.match(/^(.{1,80}) Swarm$/i);
 if(!match)return fail('kindTitle');
 const region=get('Region'),location=get('Location');
 if(!region)return fail('missingRegion');
 if(!REGIONS.includes(region))return fail('unrecognizedRegion');
 if(!location)return fail('missingLocation');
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
 const movesField=fields.find(f=>/^\s*(?:\*\*)?Moveset(?:\*\*)?\s*$/i.test(f.name));
 const movesSection=raw.match(/(?:^|\n)\s*(?:#{1,6}\s*)?Moveset:?\s*\n((?:\s*[-*•]\s+[^\n]+\n?){1,8})/i);
 const moves=(movesField?.value||movesSection?.[1]||'').split(/\n/).map(s=>clean(s.replace(/^\s*[-*•]\s+/,'').replace(/\*\*/g,''),100)).filter(Boolean).slice(0,8);
 return {...base,title,species:clean(match[1],80),region,area,approach,location,hm:get('HMs Required'),notes:get('Notes'),shinyTier:tier?tier[1]:'',maleRatio,eggGroup:get('Egg Group'),ability:get('Ability'),moves,nextAlphaWindow,...(e.reportMedia===true?{hasReportMedia:true}:{}),hasRouteIllustration:typeof e.image?.url==='string'&&/^https:\/\//i.test(e.image.url)};
}
// Public homepage only. The Discord Phenomena shape remains unverified and is
// not inferred from the website. No account, media URL, callout author or HTML
// is persisted. https://alpha.pokemmotools.org/ · section #pheno-section.
const PHENOMENA=['Dust','Grass','Shadow','Water'];
function parsePublicPhenomena(markup,receivedAt,now=receivedAt){
 if(typeof markup!=='string'||markup.length>300000||!Number.isSafeInteger(receivedAt)||!Number.isSafeInteger(now)||Math.abs(now-receivedAt)>600000)return null;
 const start=markup.match(/<article\b[^>]*\bid="pheno-section"[^>]*>/i);
 if(!start)return null;
 const body=markup.slice(start.index+start[0].length,start.index+24000);
 const grid=body.match(/<div\b[^>]*\bclass="pheno-grid"[^>]*>([\s\S]*?)<\/div>/i);
 if(!grid)return null;
 const cards=[...grid[1].matchAll(/<article\b[^>]*\bclass="pheno-card(?: [a-z-]+)*"[^>]*>([\s\S]*?)<\/article>/gi)];
 if(cards.length>4||(!cards.length&&grid[1].trim()))return null;
 const rows=new Map();
 const value=(html,name)=>{const m=[...html.matchAll(new RegExp('\\b'+name+'="([^"]{1,150})"','g'))];return m.length===1?m[0][1]:''};
 const decode=s=>s.replace(/&(?:amp|apos|quot|#39|#x27|#8217);/gi,m=>({'&amp;':'&','&apos;':"'",'&quot;':'"','&#39;':"'",'&#x27;':"'",'&#8217;':'’'}[m.toLowerCase()]));
 for(const [,html] of cards){
  const links=[...html.matchAll(/\bhref="(\/pheno-list\?[^"]{1,400})"/g)];
  if(links.length!==1)return null;
  const route=new URL(decode(links[0][1]),SOURCE),type=route.searchParams.get('type'),index=PHENOMENA.indexOf(type);
  const location=decode(value(html,'data-location')),species=decode(value(html,'data-pokemon')),age=value(html,'data-timedelta');
  const label=html.match(/<p\b[^>]*\bclass="swarm-card-region"[^>]*>\s*(Dust|Grass|Shadow|Water) Pheno\s*<\/p>/i)?.[1];
  const plain=s=>/^[\p{L}\p{N}][\p{L}\p{N} .’'♀♂&()\-]{0,99}$/u.test(s);
  if(index<0||label!==type||rows.has(type)||route.searchParams.getAll('location').length!==1||route.searchParams.getAll('type').length!==1||
   route.searchParams.get('location')!==location||!plain(location)||!plain(species)||!/^\d{1,6}$/.test(age))return null;
  const observedAt=receivedAt-Number(age)*1000;
  if(observedAt<=0||observedAt>now||now-observedAt>48*3600000)continue;
  // Site reports an age, not an exact timestamp or a confirmed despawn time.
  const id=String(observedAt).padStart(13,'0')+String(index)+'00000';
  // The public list's bounded map selector is not a media URL or a location coordinate.
  const map=route.searchParams.getAll('map');
  const mapId=map.length===1?phenoMapId(map[0]):'';
  rows.set(type,{id,kind:'pheno',phenomenonType:type,title:species,species,region:'Unova',area:location,observedAt,expiresAt:null,source:'Alphapedia',sourceUrl:SOURCE,publicReport:true,...(mapId?{phenoMapId:mapId}:{})});
 }
 return [...rows.values()];
}
function retryDelay(value,now,interval){
 const raw=typeof value==='string'?value.trim():'';
 const delay=/^\d+(?:\.\d+)?$/.test(raw)?Math.ceil(Number(raw)*1000):/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} [A-Za-z]{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(raw)?Date.parse(raw)-now:NaN;
 return Number.isSafeInteger(delay)&&delay>=0&&Number.isSafeInteger(now+Math.max(interval,delay))?Math.max(interval,delay):interval;
}
async function readPublicPhenomena(fetcher,now,onRateLimit){
 const response=await fetcher(SOURCE,{redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000),headers:{Accept:'text/html'}});
 if(response.status===429||response.status===503)onRateLimit(response.headers.get('retry-after'));
 if(!response.ok||!/^text\/html\b/i.test(response.headers.get('content-type')||''))throw Error('Public report page unavailable');
 let bytes=0;const parts=[];
 for await(const chunk of response.body){bytes+=chunk.length;if(bytes>300000)throw Error('Oversized public report page');parts.push(Buffer.from(chunk))}
 const checked=now(),pageTime=Date.parse(response.headers.get('date')||''),retrieved=Number.isSafeInteger(pageTime)?Math.min(checked,pageTime):checked;
 const rows=parsePublicPhenomena(Buffer.concat(parts).toString('utf8'),retrieved,checked);
 if(!rows)throw Error('Public report format unavailable');
 return rows;
}
// Count shapes of trusted messages only; never retain or log message values.
function payloadShape(messages){
 const counts={content:0,embeds:0,attachments:0,components:0,componentsV2:0,empty:0};
 for(const m of messages){
  const content=typeof m.content==='string'&&m.content.trim().length>0;
  const embeds=Array.isArray(m.embeds)&&m.embeds.length>0;
  const attachments=Array.isArray(m.attachments)&&m.attachments.length>0;
  const components=Array.isArray(m.components)&&m.components.length>0;
  if(content)counts.content++;if(embeds)counts.embeds++;if(attachments)counts.attachments++;if(components)counts.components++;
  if(Number.isSafeInteger(m.flags)&&(m.flags&32768)!==0)counts.componentsV2++;
  if(!content&&!embeds&&!attachments&&!components)counts.empty++;
 }
 return counts;
}
function createReader(cfg,{fetcher=fetch,now=Date.now,interval=120000,onStatus=()=>{}}={}){
 let pending=null,lastAttempt=-Infinity,rows=[],status={},publicStatus=null,discordRetryAt=-Infinity,publicRetryAt=-Infinity;
 // Server log only: fixed stage names and aggregate counts, never message values.
 const lastDiagnostic={};
 function setStatus(kind,next){
  status[kind]=next;
  const event={kind,code:next.code,received:next.received??null,accepted:next.accepted??null,trusted:next.trusted??null,rejections:next.rejections??null,payloadShape:next.payloadShape??null};
  const signature=JSON.stringify(event);
  if(lastDiagnostic[kind]===signature)return;
  lastDiagnostic[kind]=signature;
  try{onStatus(event)}catch{/* Diagnostics must not interrupt the reader. */}
 }
 async function refresh(){
  lastAttempt=now();
  const publicCheck=cfg.publicPhenomena&&now()>=publicRetryAt?readPublicPhenomena(fetcher,now,value=>{const t=now();publicRetryAt=t+retryDelay(value,t,interval)}).then(fresh=>{
   rows=[...rows.filter(r=>r.kind!=='pheno'),...fresh];
   publicStatus={last:now(),attemptedAt:now(),error:false,received:fresh.length,accepted:fresh.length,code:fresh.length?'public-reports-received':'public-no-reports'};
  }).catch(()=>{publicStatus={last:publicStatus?.last||0,attemptedAt:now(),error:true,code:'public-feed-unavailable'}}):null;
  for(const pair of cfg.pairs){
   if(now()<discordRetryAt)break;
   if(pair.kind==='pheno'&&cfg.publicPhenomena)continue; // do not read an unused Discord channel
   try{
    const response=await fetcher('https://discord.com/api/v10/channels/'+pair.channel+'/messages?limit=20',{headers:{Authorization:'Bot '+cfg.token},redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!response.ok){const code=({401:'bot-credential-rejected',403:'channel-permission-denied',404:'channel-not-found',429:'rate-limited'})[response.status]||'provider-unavailable';setStatus(pair.kind,{error:true,code,attemptedAt:now(),last:status[pair.kind]?.last||0});if(response.status===429){const t=now();discordRetryAt=t+retryDelay(response.headers.get('retry-after'),t,interval);break}continue}
    let bytes=0;const parts=[];for await(const chunk of response.body){bytes+=chunk.length;if(bytes>1024*1024)throw Error('Oversized response');parts.push(Buffer.from(chunk))}const body=Buffer.concat(parts).toString('utf8');
    const messages=JSON.parse(body);if(!Array.isArray(messages)||messages.length>20)throw Error('Invalid response');
    const trusted=messages.filter(m=>trustedMessage(m,pair));
    const phenoDiagnostics=pair.kind==='pheno'?{embeds:trusted.filter(m=>Array.isArray(m.embeds)&&m.embeds.length>0).length}:null;
    const rejections={trust:0,noEmbed:0,multipleEmbeds:0,invalidEmbed:0,invalidTitle:0,testMarker:0,invalidTimestamp:0,kindTitle:0,rotationSections:0,unsupportedFormat:0,missingRegion:0,unrecognizedRegion:0,missingLocation:0};
    const fresh=messages.map(m=>parseReport(m,pair,now(),stage=>{rejections[stage]++})).filter(Boolean).map(r=>cfg.shareMessageLinks===true&&id(cfg.guild)&&id(pair.channel)?{...r,messageUrl:'https://discord.com/channels/'+cfg.guild+'/'+pair.channel+'/'+r.id}:r);
    // Replace channel snapshot, so deleted/corrected messages don't remain falsely current.
    rows=[...rows.filter(r=>r.kind!==pair.kind),...fresh];setStatus(pair.kind,{last:now(),error:false,attemptedAt:now(),code:phenoDiagnostics&&trusted.length?'phenomena-format-pending':fresh.length?'reports-received':trusted.length>0&&trusted.every(m=>Number.isSafeInteger(m.flags)&&(m.flags&32768)!==0)?'components-format-unrecognized':trusted.length>0&&rejections.noEmbed===trusted.length?'trusted-no-embeds':messages.length?'no-matching-reports':'channel-empty',received:messages.length,accepted:fresh.length,trusted:trusted.length,rejections,payloadShape:payloadShape(trusted),...(phenoDiagnostics||{})});
   }catch{setStatus(pair.kind,{last:status[pair.kind]?.last||0,error:true,code:'provider-unavailable',attemptedAt:now()})}
  }
  await publicCheck;
 }
 return async()=>{if(pending)await pending;else if(now()-lastAttempt>=interval){pending=refresh().finally(()=>{pending=null});await pending}
 return {enabled:true,source:'Alphapedia',sourceUrl:SOURCE,reports:rows.filter(r=>now()-r.observedAt<=48*3600000).sort((a,b)=>b.observedAt-a.observedAt),status:Object.fromEntries(KINDS.map(kind=>{const publicPheno=kind==='pheno'&&cfg.publicPhenomena,supported=kind!=='pheno'||!!publicPheno,configured=!!publicPheno||cfg.pairs.some(p=>p.kind===kind),s=publicPheno?publicStatus:status[kind];return [kind,{supported,configured,last:configured?(s?.last||0):0,stale:!configured||!s?.last||!!s?.error||now()-s.last>interval*2,code:!configured?'not-configured':s?.code||'not-fetched',attemptedAt:s?.attemptedAt||0,received:s?.received??null,accepted:s?.accepted??null,...(kind==='pheno'?{trusted:s?.trusted??null,embeds:s?.embeds??null}:{})}]}))}};
}
module.exports={config,parse,parsePublicPhenomena,createReader};
