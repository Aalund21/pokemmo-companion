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
