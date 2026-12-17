/* NPC cards: hosted references only; no client access or progress mutation. */
(function(root){
'use strict';
// Per-view bounded cache: static references, including known absent areas.
// Aborted, malformed and transient responses never enter the cache.
function createReferenceLoader(fetchReference,readJson,limit=32,region='Unova'){
 if(!['Unova','Kanto','Johto','Hoenn','Sinnoh'].includes(region))throw Error('Invalid NPC region');
 const cache=new Map();
 return async function load(name,signal){
  signal?.throwIfAborted();
  if(cache.has(name)){const ref=cache.get(name);cache.delete(name);cache.set(name,ref);return ref}
  const response=await fetchReference(name,signal);
  signal?.throwIfAborted();
  let ref=null;
  if(response.status!==404){
   if(!response.ok)throw Error('NPC references unavailable');
   ref=await readJson(response);
   if(!ref||!['trainers','npcs','gifts','shops','trades','randomRewards'].every(k=>Array.isArray(ref[k])))throw Error('Invalid NPC references');
   // Current hosted responses echo the exact requested map identity; the canonical area may be an alias.
   if(ref.requestedArea!==name||ref.region!==region||(region!=='Unova'&&ref.area!==name)||typeof ref.area!=='string'||!ref.area.trim())throw Error('Mismatched NPC reference identity');
  }
  signal?.throwIfAborted();
  cache.delete(name);cache.set(name,ref);
  if(cache.size>limit)cache.delete(cache.keys().next().value);
  return ref;
 };
}
// A regional native name can suggest a roster, never prove the identity
// of an MMO actor. Require the full class and name, in the exact area.
function regionalCandidate(nativeName,ref){
 if(typeof nativeName!=='string'||nativeName.trim().split(/\s+/).length<2)return null;
 const key=n=>n.trim().toLowerCase().replace(/\s+/g,' ');
 const matches=ref?.trainers?.filter(t=>typeof t?.name==='string'&&key(t.name)===key(nativeName));
 return matches?.length===1?matches[0]:null;
}
function mount(parent,readJson,imageUrl=id=>'/api/unova-map/v122/image/'+id,onImageError=()=>{},region='Unova'){
 const el=(tag,t,p)=>{const n=document.createElement(tag);if(t)n.textContent=t;if(p)p.append(n);return n};
 const dialog=el('dialog','',parent);dialog.id='hostedNpcCard';dialog.setAttribute('aria-label','NPC card');dialog.style.cssText='width:min(460px,calc(100% - 24px));max-height:78dvh;border:1px solid #486473;border-radius:14px;padding:12px;background:#101f2a;color:#edf5f8;overflow:auto;overscroll-behavior:contain';
 const head=el('div','',dialog);head.style.cssText='display:flex;align-items:center;gap:10px;position:sticky;top:0;background:#101f2a;z-index:1;padding:5px 0';
 const portrait=el('img','',head);portrait.alt='';portrait.style.cssText='width:44px;height:44px;object-fit:contain;image-rendering:pixelated';
 const title=el('h2','NPC',head);title.style.cssText='font-size:19px;flex:1;margin:0';
 const close=el('button','×',head);close.setAttribute('aria-label','Close NPC card');close.onclick=()=>dialog.close();
 const body=el('div','',dialog);let seq=0,controller=null;
 // A queued close event from a previous opening must not cancel a reopened card.
 dialog.addEventListener('close',()=>{if(!dialog.open){seq++;controller?.abort();controller=null}});
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
 const referenceUrl=name=>region==='Unova'?'/api/unova-map/v122/npc-references?area='+encodeURIComponent(name):'/api/map-npc-references?'+new URLSearchParams({region,area:name});
 const loadReference=createReferenceLoader((name,signal)=>fetch(referenceUrl(name),{credentials:'same-origin',redirect:'error',signal}),readJson,32,region);
 function val(v){if(v==null)return 'Unknown';if(Array.isArray(v))return v.map(val).join(' · ');if(typeof v==='object')return Object.entries(v).map(([k,x])=>k+': '+val(x)).join(' · ');return String(v)}
 function note(p,t){if(t){const n=el('p',val(t),p);n.className='muted';return n}}
 function fact(p,k,v){if(v==null||v===''||Array.isArray(v)&&!v.length)return;const n=el('p','',p);el('strong',k+': ',n);n.append(val(v))}
 function source(p,s){const url=typeof s==='string'?s:s?.url;if(typeof url!=='string'||!/^https:\/\/[^\s]+$/i.test(url))return;const a=el('a','Source reference',p);a.href=url;a.target='_blank';a.rel='noopener noreferrer'}
 function roster(p,team){if(!Array.isArray(team)||!team.length){note(p,'Roster not established.');return}const grid=el('div','',p);grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px';for(const mon of team){const b=el('div','',grid);b.style.cssText='border:1px solid #334b59;border-radius:7px;padding:7px;min-width:0;overflow-wrap:anywhere';el('strong',mon.species||'Unknown Pokémon',b);note(b,mon.level!=null?'Lv '+mon.level:mon.levelRange?'Lv '+mon.levelRange.min+'–'+mon.levelRange.max:'Level unknown');fact(b,'Moves',mon.moves);fact(b,'Ability',mon.ability);fact(b,'Held item',mon.heldItem);fact(b,'Hidden Power',mon.hiddenPowerType)}}
 function reward(n){return Number.isInteger(n)?'¥'+n.toLocaleString('en-US'):'Unknown'}
 function trainer(p,t,ref){
  el('h3','Battle',p);fact(p,'Location',t.location||t.floor);fact(p,'Requirements',t.requires);fact(p,'Listed reward',reward(t.listedReward));fact(p,'Rematch',t.rematchListed===true?'Listed':t.rematchListed===false?'Not listed':'Unknown');note(p,t.teamStatus);note(p,t.rewardStatus);note(p,t.note||t.notes);
  const stages=[{...t,stage:'Initial / listed battle'},...(t.teamVariants||[]).map(v=>({...v,stage:'Starter: '+(v.starter||'unknown')+(v.opponent?' · '+v.opponent:'')})),...(t.conditionalStoryRosters||[]).map(v=>({...v,stage:v.stage||v.condition||v.label||'Conditional story roster'})),...(t.rematchStages||[])];
  const select=el('select','',p);select.setAttribute('aria-label','NPC battle stage');select.style.cssText='font:inherit;width:100%;max-width:100%;padding:7px;margin:4px 0';stages.forEach((st,i)=>{const o=el('option',val(st.stage||'Listed battle '+(i+1)),select);o.value=String(i)});select.hidden=stages.length===1;
  const stageBody=el('div','',p);const render=()=>{const st=stages[Number(select.value)||0];stageBody.replaceChildren();fact(stageBody,'Format',st.format);fact(stageBody,'Scaling',st.scaling||'Exact scaling not established');fact(stageBody,'Condition',st.condition||st.requirements||st.requires);if(st!==stages[0])fact(stageBody,'Listed reward',reward(st.listedReward));fact(stageBody,'Trainer items',st.trainerItems);note(stageBody,st.rotation);roster(stageBody,st.team);source(stageBody,st.source||t.source||ref.source)};select.onchange=render;render();
  if(t.historicalRosterReference){const d=el('details','',p);el('summary','Historical roster evidence',d);fact(d,'Listed species',t.historicalRosterReference.species);note(d,t.historicalRosterReference.verification);source(d,t.historicalRosterReference.source)}
 }
 function gift(p,g,ref){el('h3',(g.name||'Gift')+(g.quantity!=null?' × '+g.quantity:''),p);fact(p,'How to receive',g.location);fact(p,'Requirements',g.requires?.length?g.requires:g.requirementsUnknown?'Not established':null);fact(p,'Repeat',g.repeat);note(p,g.note);source(p,g.source||ref.source)}
 function interaction(p,n,ref){el('h3',n.name||'Interaction',p);fact(p,'Type',n.kind);fact(p,'Location',n.location);note(p,n.role);for(const g of ref.gifts.filter(g=>(n.itemIds||[]).includes(g.id)))gift(p,g,ref);note(p,n.verification);source(p,n.source||ref.source)}
 function shop(p,s){el('h3',s.name||'Shop',p);fact(p,'Floor',s.floor);note(p,s.note);const grid=el('div','',p);grid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;font-size:14px';for(const i of s.items||[]){const row=el('div',val(i),grid);row.style.cssText='padding:5px;border-bottom:1px solid #334b59'}note(p,'Prices are shown only when present in reviewed data.')}
 function trade(p,t){el('h3',t.name||'Trade',p);fact(p,'NPC',t.npc);fact(p,'Give',t.input);fact(p,'Receive',(t.name||'Unknown')+(Number.isInteger(t.outputMinimumSourceListed)?' × '+t.outputMinimumSourceListed:''));fact(p,'Location',t.location);note(p,t.note);note(p,t.verifiedInGame?'Reviewed in game':'Current availability not independently verified.')}
 function others(p,ref,exclude,back){
  const groups=[['Battles',ref.trainers.filter(t=>t.id!==exclude),t=>t.name,(p,t)=>trainer(p,t,ref)],['Talk / show / receive',ref.npcs,n=>n.name,(p,n)=>interaction(p,n,ref)],['Gifts',ref.gifts.filter(g=>!ref.npcs.some(n=>(n.itemIds||[]).includes(g.id))),g=>g.name,(p,g)=>gift(p,g,ref)],['Shops',ref.shops,s=>s.name+(s.floor?' · '+s.floor:''),shop],['Trades / exchanges',ref.trades,t=>t.name,trade],['Random rewards',ref.randomRewards,t=>t.name||t.id||'Reward pool',(p,t)=>fact(p,'Reference',t)]];
  const active=groups.filter(g=>g[1].length);if(!active.length){note(p,'No reviewed interaction references for this area.');return}
  const d=el('details','',p);el('summary','Other area references · not linked to this sprite',d);note(d,'These references are not the identity or inventory of the selected NPC.');
  for(const [label,rows,name,render] of active){const group=el('details','',d);el('summary',label+' ('+rows.length+')',group);for(const row of rows){const b=el('button',name(row)||'Reference',group);b.style.cssText='display:block;width:100%;text-align:left;margin:4px 0';b.onclick=()=>{body.replaceChildren();note(body,'Area reference only — exact NPC placement not established.');const btn=el('button','Back to NPC',body);btn.onclick=back;render(body,row)}}}
 }
 function paint(name,m,ref){
  body.replaceChildren();
  if(region!=='Unova'){
   const match=regionalCandidate(m.nativeTrainerName,ref);
   title.textContent=m.label||'Interaction';
   note(body,region+' · '+(m.section||name)+' · tile '+m.x+', '+m.z);
   if(m.section&&m.section!==name)note(body,'References cover all of '+name+'. Floor and placement are unverified.');
   if(match){
    note(body,'One trainer matches the full name in this area. Current placement and roster are unverified.');
    trainer(body,match,ref);
   }else note(body,'Native map marker. Its current interaction is unverified.');
   if(ref){
    others(body,ref,match?.id,()=>paint(name,m,ref));
    const group=body.querySelector(':scope > details');
    if(!match&&group)group.open=true;
   }else note(body,'No linked area references available.');
   return;
  }
  const link=m.type==='actor'&&Number.isInteger(m.script)?ref?.scriptLinks?.[String(m.script)]:null,t=link&&ref?.trainers?.find(t=>t.id===link);
  const candidate=m.type==='actor'?ref?.roleLinks?.[m.key]:null,role=candidate&&candidate.script===m.script?candidate:null;
  title.textContent=t?.name||role?.name||(m.type==='actor'?'NPC · identity unverified':m.label);note(body,name+' · '+(m.conditional?'Conditional native actor':'Original map record'));
  if(t){note(body,'Native trainer script and unique area/class/name match. Current PokeMMO placement and roster still require verification.');trainer(body,t,ref)}
  else if(role){note(body,role.evidence);note(body,'Source-linked reference; current PokeMMO placement and behavior still require verification.');
   if(role.kind==='gift'){const g=ref.gifts.find(g=>g.id===role.id);if(g)gift(body,g,ref)}
   if(role.kind==='trade'){const tr=ref.trades.find(t=>t.id===role.id);if(tr)trade(body,tr)}
   if(role.kind==='shop'){const shops=ref.shops.filter(s=>s.floor===role.floor&&(!role.shopName||s.name===role.shopName));if(!role.shopName)note(body,'Floor inventory references — which counter sells each category is not established.');for(const s of shops)shop(body,s)}
  }else{note(body,'No exact reviewed interaction is linked to this sprite yet.');fact(body,'Native record',m.key);fact(body,'Script',m.script)}
  if(ref)others(body,ref,t?.id,()=>paint(name,m,ref));
 }
 async function open(name,m){
  controller?.abort();const request=new AbortController();controller=request;
  const current=++seq;title.textContent=m.type==='actor'?'NPC':m.label;body.replaceChildren();note(body,'Loading interaction reference…');
  const src=region==='Unova'?(Number.isInteger(m.sprite)&&m.sprite>=0&&m.sprite<3000?imageUrl(m.sprite):null):
   (typeof m.portrait==='string'&&/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(m.portrait)?m.portrait:null);
  portrait.onerror=onImageError;portrait.hidden=!src;if(src)portrait.src=src;else portrait.removeAttribute('src');
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
  try{const ref=await loadReference(name,request.signal);
   if(current===seq&&dialog.open)paint(name,m,ref);
  }catch(e){if(!request.signal.aborted&&current===seq&&dialog.open){paint(name,m,null);note(body,'Reference data unavailable. Close and tap again to retry.')}}
  finally{if(controller===request)controller=null}
 }
 return {open,close:()=>{seq++;controller?.abort();controller=null;if(dialog.open)dialog.close()}};
}
if(typeof module==='object'&&module.exports)module.exports={createReferenceLoader,regionalCandidate};
else root.V5MapNpcCard={mount};
})(globalThis);
