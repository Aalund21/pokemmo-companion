/* Source-listed item and move guide. No inferred player access or routing. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.V5WikiAcquisition=api;
})(globalThis,function(){
 'use strict';
 const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '):'';
 const key=(kind,name)=>kind+':'+(kind==='item'?norm(name).replace(/^(tm|hm)\s*[-–]\s*/, '$1 - '):norm(name));
 const shopTM=name=>/^(?:TM|HM)\s*[-–]\s*(.+)$/i.exec(name);
 const forum='https://forums.pokemmo.com/index.php?/topic/';
 const sources={
  spore:forum+'190473-making-a-overworld-team-with-100k-pokeyen-guide-for-new-players/&do=findComment&comment=2184330',
  shroomish:forum+'145374-pokemon-encounter-index-for-pokemmo/',
  orb:forum+'119855-coin-and-battle-point-exchange-rates/&do=findComment&comment=1892607',
  muk:forum+'178122-new-method-farm-toxic-orbs-25x-faster/',
  sweet:forum+'188497-unova-region-locked-bronzeman-the-rise-of-lordgoon/',
  defog:forum+'201822-changelog-november-19th-2026/&do=findComment&comment=2251706'
 };
 const examples=[
  ['move','Spore','hoenn:petalburg-woods','learn','Level Shroomish to 40. Cancel evolution until Spore is learned. The woods are a Shroomish encounter lead, not the place you must level it.',sources.spore,sources.shroomish],
  ['move','Sweet Scent','unova:route-6','learn','Foongus is a Route 6 grass encounter lead; a firsthand report lists Sweet Scent at level 24. Confirm the current learnset and encounter table.',sources.sweet],
  ['item','Toxic Orb','unova:nimbasa-city','buy','Battle Subway BP exchange is source-listed; the guide reports 6,400 BP. Check the current price and access at the counter.',sources.orb],
  ['item','Toxic Orb','kanto:celadon-city','held','Wild Muk at Celadon Pond is a historical held-item lead. Check the current Wild Locations and held-item listing; no roll rate or guaranteed recovery is implied.',sources.muk],
  ...[['kanto:pokemon-tower','1F'],['hoenn:rusturf-tunnel',null],['unova:celestial-tower','Rooftop']].map(([area,floor])=>
   ['item','HM - Defog',area,'find','Officially added as a fixed pickup in the November 19, 2026 update. Check actual access or tile in your current run.',sources.defog,null,floor])
 ];
 const kinds=['move','item','area'];
 const featured=[['move','False Swipe'],['move','Spore'],['move','Substitute'],['move','Sweet Scent'],['item','Toxic Orb'],['item','Exp. Share'],['item','HM - Defog']].map(x=>key(...x));
 const validUrl=x=>{try{return new URL(x).protocol==='https:'}catch{return false}};
 function build(routes){
  const nodes=new Map(),areas=new Map(),relations=new Map();
  // Route tools load later in the browser. Resolve shared helpers at build time.
  const F=typeof module==='object'&&module.exports?require('./v5-canonical-area-records.js'):V5CanonicalAreaRecords;
  const R=typeof module==='object'&&module.exports?require('./v5-route-tools.js'):V5RouteTools;
  // Duplicate canonical IDs are ambiguous; never resolve a jump to either record.
  const counts=new Map();
  for(const r of routes)counts.set(r.id,(counts.get(r.id)||0)+1);
  for(const r of routes){
   if(counts.get(r.id)!==1||typeof r.id!=='string'||!norm(r.name)||!norm(r.region))continue;
   const id=key('area',r.id);
   nodes.set(id,{id,kind:'area',name:r.name,routeId:r.id,region:r.region,source:validUrl(r.source?.url)?r.source.url:null});
   areas.set(r.id,r);
  }
  function entity(kind,label){
   const raw=String(label||'').trim(),machine=kind==='item'&&shopTM(raw);
   const name=machine?raw.split(/\s*[-–]\s*/,1)[0].toUpperCase()+' - '+machine[1].trim():raw;
   const id=key(kind,name);
   if(!nodes.has(id))nodes.set(id,{id,kind,name,related:new Set()});
   if(machine){
    const m=entity('move',machine[1]);
    nodes.get(id).related.add(m.id);m.related.add(id);
   }
   return nodes.get(id);
  }
  function add(node,routeId,e){
   const area=nodes.get(key('area',routeId));
   if(!area||!validUrl(e.source))return;
   // Separate canonical records even if their human-readable directions coincide.
   // Source-only leads with no exact identity remain unlinked.
   const dedup=JSON.stringify([node.id,area.id,e.method,e.floor||'',e.place||'',e.note||'',e.recordKey||null,e.requirement||null,e.availabilityDisputed===true,e.availabilityNote||null,e.availabilitySource||null,e.availabilityCorroboration||null,e.repeat||null,e.choiceGroup||null,e.source]);
   if(relations.has(dedup))return;
   relations.set(dedup,{...e,nodeId:node.id,areaId:area.id,
    access:e.requirement?.startsWith('Listed field access:')?'Listed requirements; verify access':'Access not verified'});
  }
  for(const r of areas.values()){
   const source=nodes.get(key('area',r.id)).source;if(!source)continue;
   const exactItems=new Set(F.areaEntries(r).filter(e=>e.kind==='items').map(e=>e.record));
   for(const x of (r.items||[])){
    if(!norm(x.name)||x.identityUnknown===true||x.reportedUnavailable===true||!['item','hidden','gift','reward'].includes(x.kind))continue;
    const requirement=R.acquisitionRequirementText(x);
    add(entity('item',x.name),r.id,{method:{item:'find',hidden:'hidden',gift:'gift',reward:'reward'}[x.kind],
     floor:x.floor||null,place:x.location||null,requires:x.requires??null,requirement,
     recordKey:exactItems.has(x)?JSON.stringify([r.id,'items',x.id]):null,
     note:x.note||null,repeat:x.repeat||null,choiceGroup:x.choiceGroup||null,
     availabilityDisputed:x.availabilityDisputed===true,availabilityNote:x.availabilityNote||null,
     availabilitySource:validUrl(x.availabilitySource)?x.availabilitySource:null,
     availabilityCorroboration:validUrl(x.availabilityCorroboration)?x.availabilityCorroboration:null,
     source:validUrl(x.source)?x.source:source});
   }
   for(const s of r.shopReferences||[]){
    for(const x of s.items||[]){
     if(typeof x!=='string'||!norm(x))continue;
     const name=norm(s.name)==='tm corner'&&!shopTM(x)?'TM - '+x:x;
     add(entity('item',name),r.id,{method:'buy',floor:s.floor||null,place:s.name||null,source});
    }
   }
  }
  for(const [kind,name,routeId,method,note,source,extra,floor] of examples){
   if(areas.has(routeId))add(entity(kind,name),routeId,{method,note,source,extra:extra||null,floor:floor||null});
  }
  const byNode=new Map(),byArea=new Map();
  for(const edge of relations.values()){
   const n=byNode.get(edge.nodeId)||[];n.push(edge);byNode.set(edge.nodeId,n);
   const a=byArea.get(edge.areaId)||[];a.push(edge);byArea.set(edge.areaId,a);
  }
  function edgeGroups(n){
   return n.kind==='area'?[byArea.get(n.id)||[]]:[byNode.get(n.id)||[],...(n.kind==='move'?[...(n.related||[])].map(k=>byNode.get(k)||[]):[])];
  }
  function edgeCount(id){const n=nodes.get(id);return n?edgeGroups(n).reduce((total,rows)=>total+rows.length,0):0;}
  function detail(id){
   const n=nodes.get(id);if(!n)return null;
   const edges=edgeGroups(n).flat();
   return {...n,related:[...(n.related||[])].map(k=>{const {id,kind,name}=nodes.get(k);return {id,kind,name}}),edges:edges.map(e=>{
    const a=nodes.get(e.areaId),evidence=nodes.get(e.nodeId);
    return {...e,area:{id:a.id,name:a.name,region:a.region,routeId:a.routeId},label:evidence.name,labelKind:evidence.kind};
   })};
  }
  function search(query='',kind='all',limit=30){
   const q=norm(query),parts=q.split(' ').filter(Boolean);
   let pool=[...nodes.values()].filter(n=>kind==='all'||n.kind===kind);
   if(!q&&kind==='all')pool=featured.map(id=>nodes.get(id)).filter(Boolean);
   if(q){
    pool=pool.filter(n=>parts.every(p=>norm(n.name+' '+(n.region||'')).includes(p)));
    pool.sort((a,b)=>Number(norm(b.name)===q)-Number(norm(a.name)===q)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
   }
   return {total:pool.length,rows:pool.slice(0,Math.max(1,Math.min(60,limit|0))).map(({id,kind,name,region})=>({id,kind,name,region}))};
  }
  function resolveReference(id,kind,name){
   const n=nodes.get(id);
   return n&&['item','move'].includes(kind)&&n.kind===kind&&n.name===name&&edgeCount(id)>0?{id:n.id,kind:n.kind,name:n.name}:null;
  }
  function referenceRows(){
   return [...nodes.values()].flatMap(n=>{
    const row=resolveReference(n.id,n.kind,n.name);
    return row?[row]:[];
   });
  }
  return {detail,edgeCount,search,referenceRows,resolveReference,suggestionNames:kind=>[...nodes.values()].filter(n=>kind==='all'?n.kind!=='area':n.kind===kind).map(n=>({value:n.name,label:n.name,search:n.region||''})),has:id=>nodes.has(id),counts:Object.fromEntries(kinds.map(k=>[k,[...nodes.values()].filter(n=>n.kind===k).length]))};
 }
 const pageSize=42;
 const lastPage=total=>Math.max(0,Math.ceil(total/pageSize)-1);
 const validPage=(value,total)=>Number.isSafeInteger(value)&&value>=0?Math.min(value,lastPage(total)):0;
 function navigation(raw,index){
  const data=raw&&typeof raw==='object'?raw:{},stack=[],pages=[];
  // Keep each page paired with its original stack entry, even if corrupt
  // IDs are filtered out or history is shortened. Old saved stacks default to page zero.
  if(Array.isArray(data.stack)){
   for(let i=data.stack.length-1;i>=0&&stack.length<16;i--){
    const id=data.stack[i];if(typeof id!=='string'||!index.has(id))continue;
    stack.push(id);pages.push(validPage(Array.isArray(data.pages)?data.pages[i]:0,index.edgeCount(id)));
   }
   stack.reverse();pages.reverse();
  }
  return {query:typeof data.query==='string'?data.query.slice(0,140):'',kind:kinds.includes(data.kind)?data.kind:'all',stack,pages};
 }
 function articlePage(index,state){
  const entry=index.detail(state.stack.at(-1));if(!entry)return null;
  const prior=entry.kind==='area'?index.detail(state.stack.at(-2)):null;
  const linked=new Set(prior?[prior.id,...prior.related.map(x=>x.id)]:[]);
  // Linked acquisitions stay first; each group retains the original source order.
  const edges=linked.size?[...entry.edges.filter(e=>linked.has(e.nodeId)),...entry.edges.filter(e=>!linked.has(e.nodeId))]:entry.edges;
  const total=edges.length,page=validPage(state.pages?.at(-1),total),start=page*pageSize,end=Math.min(start+pageSize,total);
  return {entry,rows:edges.slice(start,end),total,page,lastPage:lastPage(total),start,end};
 }
 return {build,key,navigation,articlePage,pageSize};
});
