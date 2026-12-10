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
   const dedup=JSON.stringify([node.id,area.id,e.method,e.floor||'',e.place||'',e.note||'']);
   if(relations.has(dedup))return;
   relations.set(dedup,{...e,nodeId:node.id,areaId:area.id,
    access:e.requires?.length?'Listed requirements; verify access':'Access not verified'});
  }
  for(const r of areas.values()){
   const source=nodes.get(key('area',r.id)).source;if(!source)continue;
   for(const x of (r.items||[])){
    if(!norm(x.name)||x.identityUnknown===true||!['item','hidden','gift','reward'].includes(x.kind))continue;
    add(entity('item',x.name),r.id,{method:{item:'find',hidden:'hidden',gift:'gift',reward:'reward'}[x.kind],
     floor:x.floor||null,place:x.location||null,requires:Array.isArray(x.requires)?x.requires:[],source});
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
  function detail(id){
   const n=nodes.get(id);if(!n)return null;
   const edges=n.kind==='area'?byArea.get(id)||[]:
    n.kind==='move'?[...(byNode.get(id)||[]),...[...(n.related||[])].flatMap(k=>byNode.get(k)||[])]:byNode.get(id)||[];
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
  return {detail,search,suggestionNames:kind=>[...nodes.values()].filter(n=>kind==='all'?n.kind!=='area':n.kind===kind).map(n=>({value:n.name,label:n.name,search:n.region||''})),has:id=>nodes.has(id),counts:Object.fromEntries(kinds.map(k=>[k,[...nodes.values()].filter(n=>n.kind===k).length]))};
 }
 function navigation(raw,index){
  const data=raw&&typeof raw==='object'?raw:{};
  const stack=Array.isArray(data.stack)?data.stack.filter(k=>typeof k==='string'&&index.has(k)).slice(-16):[];
  return {query:typeof data.query==='string'?data.query.slice(0,140):'',kind:kinds.includes(data.kind)?data.kind:'all',stack};
 }
 return {build,key,navigation};
});
