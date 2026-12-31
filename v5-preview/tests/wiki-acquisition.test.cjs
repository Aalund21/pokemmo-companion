const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../v5-wiki-acquisition.js');
const folder=path.join(__dirname,'..','routes');
const routes=fs.readdirSync(folder).filter(f=>f.endsWith('.json')).map(f=>require(path.join(folder,f)));
const catalog=A.build(routes),at=(kind,name)=>catalog.detail(A.key(kind,name));
test('move article links to exact machine and source-listed shop, and shop links back',()=>{
 const move=at('move','False Swipe'),item=at('item','TM – False Swipe'),mall=catalog.detail(A.key('area','unova:shopping-mall-nine'));
 assert.ok(move.related.some(x=>x.id===item.id));
 assert.ok(item.related.some(x=>x.id===move.id));
 const lead=move.edges.find(x=>x.method==='buy'&&x.area.id===mall.id);
 assert.equal(lead.floor,'2F');assert.equal(lead.place,'TM Corner');assert.equal(lead.access,'Access not verified');
 assert.ok(mall.edges.some(x=>x.nodeId===item.id&&x.method==='buy'));
 assert.ok(at('move','Substitute').edges.some(e=>e.method==='buy'&&e.area.id===mall.id));
});
test('gift, pickup, learn and wild-held routes retain different methods and known conditions',()=>{
 const gift=at('item','Exp. Share').edges.find(x=>x.area.routeId==='unova:castelia-city');
 assert.equal(gift.method,'gift');assert.equal(gift.floor,'55F');assert.equal(gift.access,'Access not verified');
 const h=at('move','Defog').edges.find(x=>x.area.routeId==='kanto:pokemon-tower');
 assert.equal(h.method,'find');assert.equal(h.floor,'1F');
 const s=at('move','Spore').edges[0];
 assert.equal(s.method,'learn');assert.equal(s.area.routeId,'hoenn:petalburg-woods');assert.match(s.note,/Cancel evolution/);
 const orb=at('item','Toxic Orb').edges;
 assert.ok(orb.some(e=>e.method==='held'&&e.area.routeId==='kanto:celadon-city'));
 assert.ok(orb.some(e=>e.method==='buy'&&e.area.routeId==='unova:nimbasa-city'));
 for(const e of [...orb,h,gift,s])assert.equal(e.routeEligible,undefined);
});
test('canonical same-named routes stay separated, duplicates and ambiguous items do not create leads',()=>{
 const source={url:'https://example.test/'};
 const r=(id,region)=>({id,region,name:'Route 9',source,items:[{name:'Unique fixture item',kind:'gift',requires:['Surf']},{name:'Ambiguous fixture',kind:'hidden',identityUnknown:true}]});
 let c=A.build([r('kanto:a','Kanto'),r('unova:b','Unova')]);
 assert.equal(c.search('Route 9','area').total,2);
 assert.equal(c.detail(A.key('item','Unique fixture item')).edges[0].access,'Listed requirements; verify access');
 assert.equal(c.detail(A.key('item','Ambiguous fixture')),null);
 c=A.build([r('kanto:a','Kanto'),r('kanto:a','Kanto')]);
 assert.equal(c.detail(A.key('item','Unique fixture item')),null);
});
test('navigation accepts only real entities, preserves search and limits history',()=>{
 const id=A.key('move','Spore'),s=A.navigation({query:'Spore',kind:'move',stack:['constructor',...Array(25).fill(id)]},catalog);
 assert.equal(s.query,'Spore');assert.equal(s.kind,'move');assert.equal(s.stack.length,16);
 assert.ok(s.stack.every(x=>x===id));
 assert.equal(catalog.search('not present','item').total,0);
 assert.ok(catalog.counts.move>=200);
 assert.ok(catalog.search('','item',10).rows.length<=10);
});

test('name suggestions use only cataloged names from the selected reference category',()=>{
 const moves=catalog.suggestionNames('move'),items=catalog.suggestionNames('item');
 assert.ok(moves.some(r=>r.value==='False Swipe'));
 assert.ok(!items.some(r=>r.value==='False Swipe'));
 assert.ok(items.some(r=>r.value==='Potion'));
 assert.ok(catalog.suggestionNames('all').some(r=>r.value==='False Swipe'));
 assert.ok(!catalog.suggestionNames('all').some(r=>r.value==='Shopping Mall Nine'));
 assert.deepEqual(catalog.suggestionNames('unknown'),[]);
});

test('all current canonical acquisition rows retain exact IDs, source uncertainty and reviewed conditions',()=>{
 const F=require('../v5-reference-finder.js'),R=require('../v5-route-tools.js');
 const totals={current:0,retired:0,unknown:0,disputed:0,alternatives:0,unknownRequirements:0};
 for(const r of routes){
  const edges=catalog.detail(A.key('area',r.id)).edges;
  for(const x of r.items||[]){
   const key=JSON.stringify([r.id,'items',x.id]);
   const rows=edges.filter(e=>e.recordKey===key);
   if(x.reportedUnavailable||x.identityUnknown){
    totals[x.reportedUnavailable?'retired':'unknown']++;
    assert.equal(rows.length,0,key);
    assert.ok(!edges.some(e=>e.nodeId===A.key('item',x.name)&&e.place===x.location&&e.floor===(x.floor||null)),key+' excluded from current acquisition rows');
    continue;
   }
   assert.equal(rows.length,1,key);
   const e=rows[0];assert.equal(F.resolveAreaRecord(routes,key).record,x);
   assert.equal(e.nodeId,A.key('item',x.name));assert.equal(e.floor,x.floor||null);
   assert.equal(e.place,x.location||null);assert.equal(e.requirement,R.acquisitionRequirementText(x));
   assert.equal(e.note,x.note||null);assert.equal(e.availabilityNote,x.availabilityNote||null);
   assert.equal(e.availabilityDisputed,x.availabilityDisputed===true);
   assert.equal(e.availabilitySource,x.availabilitySource||null);
   assert.equal(e.source,x.source||r.source.url);
   totals.current++;if(x.availabilityDisputed)totals.disputed++;
   if(x.alternativeRequires)totals.alternatives++;
   if(e.requirement==='Requirements unknown')totals.unknownRequirements++;
  }
 }
 assert.deepEqual(totals,{current:2297,retired:25,unknown:8,disputed:5,alternatives:9,unknownRequirements:1421});
});

test('same-location canonical pickups retain distinct exact identities; duplicates and cross-kind collisions never pick one',()=>{
 const source={url:'https://example.test/'};
 const r={id:'unova:fixture',region:'Unova',name:'Fixture',source,
  items:[
   {id:'first',name:'Potion',kind:'hidden',location:'Rock',requires:[]},
   {id:'second',name:'Potion',kind:'hidden',location:'Rock',requires:[]},
   {id:'duplicate',name:'Potion',kind:'hidden',location:'Different rock',requires:[]},
   {id:'duplicate',name:'Ether',kind:'hidden',location:'Third rock',requires:[]},
   {id:'collision',name:'Potion',kind:'gift',location:'House',requires:[]},
   {name:'Potion',kind:'gift',location:'Unidentified source',requires:[]},
   {id:'old',name:'Potion',kind:'reward',location:'Retired reward',reportedUnavailable:true}
  ],trainers:[{id:'collision',name:'Trainer'}],shopReferences:[{name:'Shop',items:['Potion']}]};
 const C=A.build([r]),edges=C.detail(A.key('item','Potion')).edges;
 assert.equal(edges.filter(e=>e.place==='Rock').length,2);
 assert.deepEqual(edges.filter(e=>e.recordKey).map(e=>JSON.parse(e.recordKey)),[['unova:fixture','items','first'],['unova:fixture','items','second']]);
 for(const e of edges.filter(e=>e.place!=='Rock'))assert.ok(!e.recordKey,e.place);
 assert.ok(!edges.some(e=>e.place==='Retired reward'));
 assert.equal(C.detail(A.key('item','Ether')).edges[0].recordKey,null);
});

test('known alternatives, disputes, unknown requirements and source-only examples remain distinct',()=>{
 const potion=at('item','Potion').edges.find(e=>e.recordKey==='["hoenn:route-104","items","pond-potion"]');
 assert.equal(potion.requirement,'Listed field access: Cut OR Surf');
 const berry=at('item','Pecha Berry').edges.filter(e=>e.area.routeId==='unova:pinwheel-forest');
 assert.equal(berry.length,2);
 assert.ok(berry.every(e=>e.recordKey&&e.availabilityDisputed&&e.availabilityNote.includes('Current availability unresolved')));
 const ice=at('item','TM - Ice Beam').edges.find(e=>e.recordKey==='["hoenn:abandoned-ship","items","b1f-tm-ice-beam-3"]');
 assert.equal(ice.requirement,'Requirements unknown');assert.match(ice.note,/Storage Key/);
 const shop=at('move','False Swipe').edges.find(e=>e.method==='buy'&&e.area.routeId==='unova:shopping-mall-nine');
 assert.ok(!shop.recordKey);assert.ok(!at('move','Spore').edges[0].recordKey);
 assert.ok(at('item','Toxic Orb').edges.filter(e=>e.method==='held').every(e=>!e.recordKey));
});

test('article pagination exposes every source edge in order, with bounded rows and no duplicates',()=>{
 const ids=[];
 for(const kind of ['item','move'])for(const r of catalog.suggestionNames(kind))ids.push(A.key(kind,r.value));
 for(const r of routes)ids.push(A.key('area',r.id));
 let articles=0,hidden=0;
 for(const id of ids){
  const d=catalog.detail(id);assert.equal(catalog.edgeCount(id),d.edges.length,id);
  if(d.edges.length<=42)continue;
  articles++;hidden+=d.edges.length-42;
  const rows=[];
  for(let i=0;i<Math.ceil(d.edges.length/A.pageSize);i++){
   const s=A.navigation({stack:[id],pages:[i]},catalog),p=A.articlePage(catalog,s);
   assert.equal(p.page,i);assert.equal(p.total,d.edges.length);assert.equal(p.start,i*A.pageSize);
   assert.equal(p.end,Math.min(p.start+A.pageSize,p.total));assert.ok(p.rows.length<=42);
   rows.push(...p.rows);
  }
  assert.deepEqual(rows,d.edges,id+' all edges in canonical order');
 }
 assert.equal(articles,11);assert.equal(hidden,451);
 assert.equal(catalog.edgeCount('missing'),0);
});

test('page history remains aligned after corrupt IDs, bounded history, and legacy saved state',()=>{
 const rare=A.key('item','Rare Candy'),mall=A.key('area','unova:shopping-mall-nine'),spore=A.key('move','Spore');
 const input={query:'Rare Candy',kind:'item',stack:[rare,'invalid',mall,spore],pages:[2,7,6,9]};
 const s=A.navigation(input,catalog);
 assert.deepEqual(s.stack,[rare,mall,spore]);assert.deepEqual(s.pages,[2,6,0]);
 assert.equal(s.query,input.query);assert.equal(s.kind,input.kind);
 assert.deepEqual(input.pages,[2,7,6,9]);assert.deepEqual(A.navigation({stack:[rare,mall]},catalog).pages,[0,0]);
 assert.deepEqual(A.navigation({stack:[rare,mall],pages:['2',-1]},catalog).pages,[0,0]);
 assert.deepEqual(A.navigation({stack:[rare,mall],pages:[Number.NaN,1.2]},catalog).pages,[0,0]);
 assert.deepEqual(A.navigation({stack:[rare,mall],pages:[100,Number.MAX_SAFE_INTEGER]},catalog).pages,[2,7]);
 const capped=A.navigation({stack:[...Array(20).fill(rare),mall],pages:[...Array(20).fill(1),7]},catalog);
 assert.equal(capped.stack.length,16);assert.deepEqual(capped.pages,[...Array(15).fill(1),7]);
 assert.equal(A.articlePage(catalog,A.navigation({stack:['invalid'],pages:[10]},catalog)),null);
});

test('linked acquisition moves to the front once and page back restores the original page',()=>{
 const item=A.key('item','TM - False Swipe'),mall=A.key('area','unova:shopping-mall-nine');
 const linked=catalog.detail(item),d=catalog.detail(mall),priority=new Set([item,...linked.related.map(r=>r.id)]);
 const expected=[...d.edges.filter(e=>priority.has(e.nodeId)),...d.edges.filter(e=>!priority.has(e.nodeId))];
 const all=[];
 for(let page=0;page<Math.ceil(expected.length/A.pageSize);page++){
  const s=A.navigation({stack:[item,mall],pages:[0,page]},catalog),p=A.articlePage(catalog,s);all.push(...p.rows);
 }
 assert.equal(all.length,315);assert.deepEqual(all,expected);
 assert.equal(all[0].nodeId,item);
 const s=A.navigation({stack:[item,mall],pages:[0,7]},catalog),last=A.articlePage(catalog,s);
 assert.equal(last.page,7);assert.equal(last.start,294);assert.equal(last.end,315);
 assert.equal(last.rows.length,21);
 s.stack.push(last.rows.at(-1).nodeId);s.pages.push(0);
 const opened=A.navigation(s,catalog);assert.equal(opened.pages.at(-1),0);
 opened.stack.pop();opened.pages.pop();
 const returned=A.articlePage(catalog,A.navigation(opened,catalog));
 assert.deepEqual(returned.rows,last.rows);assert.equal(returned.page,7);
});
