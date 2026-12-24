const rewardFixture=require('./helpers/route-reward-fixture.cjs');
const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const q=id=>R.npcTradeReferences(rs,id)[0];
test('16 exact trade leads include twelve known input/output pairs without creating objectives',()=>{
 const before=JSON.stringify(rs),rows=rs.flatMap(r=>R.npcTradeReferences(rs,r.id));
 a.equal(rows.length,16);a.equal(rows.filter(x=>x.status==='source-listed').length,12);a.equal(JSON.stringify(rs),before);
});
test('trade direction, gender and held item remain separate',()=>{
 a.equal(q('hoenn:pacifidlog-town').input,'Bagon');a.equal(q('hoenn:pacifidlog-town').output,'Horsea');
 a.equal(q('johto:blackthorn-city').gender,'female');a.equal(q('johto:blackthorn-city').held,'Smoke Ball');
 a.equal(q('kanto:underground-route-5-6').input,'Nidoran♂');a.equal(q('kanto:underground-route-5-6').output,'Nidoran♀');
});
test('conflicting or incomplete terms are not guessed',()=>{
 a.equal(q('unova:route-15').status,'conflict');a.equal(q('unova:route-15').input,null);a.equal(q('unova:route-15').output,null);
 a.equal(q('unova:driftveil-city').input,'Minccino');a.equal(q('unova:driftveil-city').held,null);
 a.equal(q('unova:driftveil-city').output,'Basculin');a.match(q('unova:driftveil-city').location,/forms conflict/);
 const drift=rs.find(r=>r.id==='unova:driftveil-city');
 const changed={...drift,npcs:drift.npcs.map(n=>n.id==='interaction:unova:driftveil-city:basculin-trader'?{...n,role:'Stale source role'}:n)};
 a.deepEqual(R.npcTradeReferences(rs.map(r=>r===drift?changed:r),drift.id),[]);
 a.equal(q('unova:nacrene-city').input,null);a.equal(q('unova:nacrene-city').status,'incomplete');
});
test('exact note, NPC and item identities fail closed if stale',()=>{
 for(const id of ['kanto:route-2','hoenn:rustboro-city','johto:violet-city']){
 const r=rs.find(x=>x.id===id);a.deepEqual(R.npcTradeReferences([...rs,r],id),[]);
 const changed={...r,navigationNotes:[],npcs:[],items:[]};a.deepEqual(R.npcTradeReferences(rs.map(x=>x===r?changed:x),id),[]);
 }
});
test('trade card validates exact side and species before opening Pokédex',()=>{
 const r=rs.find(x=>x.id==='hoenn:rustboro-city'),calls=[];let listener;
 const panel=rewardFixture({A:R,rs:rs,esc:String,L:(u,t)=>t,details:(t,b)=>t+b,document:{addEventListener(_,fn){listener=fn}},sub:'Route library',prefs:()=>({id:r.id}),window:{v5OpenRequestedSpecies:n=>calls.push(n)}}).npcTradePanel;
 const html=panel(r);a.ok(html.includes('Offer: Ralts'));a.ok(html.includes('Receive: Seedot'));a.ok(html.includes('Chesto Berry'));
 const id=q(r.id).id,click=v=>listener({target:{closest:s=>s==='[data-npc-trade-species]'?{dataset:{npcTradeSpecies:JSON.stringify(v)}}:null}});
 click([r.id,id,'input','Ralts']);click([r.id,id,'output','Seedot']);click([r.id,id,'input','Seedot']);click([r.id,id,'source',q(r.id).source]);a.deepEqual(calls,['Ralts','Seedot']);
});

test('every known trade species resolves uniquely in actual starter Pokédex names',()=>{
 const html=read('index.html'),start=html.indexOf('const names='),end=html.indexOf(';',start);
 const names=new Function(html.slice(start,end)+';return names;')(),D=require('../v5-starter-dex.js'),index=D.build(names,[],[]);
 for(const r of rs)for(const q of R.npcTradeReferences(rs,r.id))for(const name of [q.input,q.output].filter(Boolean)){
  a.equal([...index.values()].filter(x=>D.norm(x.name)===D.norm(name)).length,1);
 }
});
