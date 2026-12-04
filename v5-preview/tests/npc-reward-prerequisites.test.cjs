const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const routes=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const cases=[["kanto:cerulean-city","bicycle","kanto:vermilion-city","bike-voucher","Exchange the Bike Voucher"],["kanto:fuchsia-city","strength","kanto:safari-zone","gold-teeth-10","Return Gold Teeth to the Warden"],["johto:route-30","exp-share","johto:lake-of-rage","red-scale","Exchange the Red Scale with Mr. Pokémon"],["johto:route-31","mail-rest","johto:route-35","mail","Deliver the mail from Route 35; possession alone is insufficient"],["hoenn:slateport-city","scale","hoenn:abandoned-ship","b1f-locked-rooms-scanner-6","Exchange the Scanner; choose only one reward"],["hoenn:slateport-city","tooth","hoenn:abandoned-ship","b1f-locked-rooms-scanner-6","Exchange the Scanner; choose only one reward"],["hoenn:fallarbor-town","tm-return","hoenn:mt-chimney","meteorite","Give the Meteorite to Cozmo"],["sinnoh:valor-lakefront","white-flute","sinnoh:route-213","suite-key","Return the Suite Key"],["hoenn:rustboro-city","devon-ball","hoenn:rusturf-tunnel","goods","Recover Devon Goods first"],["hoenn:granite-cave","steel-wing","hoenn:rustboro-city","stone-letter","Deliver the Letter to Steven"],["hoenn:rustboro-city","devon-exp","hoenn:granite-cave","steel-wing","Steel Wing is a reference lead for letter delivery, not proof of delivery"]];
test('all exact reward prerequisites link existing NPC reward cards and canonical items',()=>{
 const before=JSON.stringify(routes);
 for(const [area,id,needArea,needId] of cases){
  const r=routes.find(x=>x.id===area);a.ok(R.npcInteractionCards(r).some(n=>n.linked.some(i=>i.id===id)));
  const rows=R.npcRewardPrerequisites(routes,area,id);a.equal(rows.length,1);a.equal(rows[0].key,JSON.stringify([needArea,'items',needId]));a.equal(rows[0].marked,false);
 }a.equal(JSON.stringify(routes),before);
});
test('checklist only indicates reviewed lead, not eligibility, possession or completion',()=>{
 const key=JSON.stringify(['kanto:vermilion-city','items','bike-voucher']),checks={[key]:true},before=JSON.stringify(checks),q=R.npcRewardPrerequisites(routes,'kanto:cerulean-city','bicycle',checks)[0];
 a.equal(q.marked,true);a.ok(q.status.includes('verify actual story action or possession'));a.equal(q.targetStatus,'Not marked collected');a.equal(JSON.stringify(checks),before);
 const choice={[JSON.stringify(['hoenn:slateport-city','items','scale'])]:true};a.equal(R.npcRewardPrerequisites(routes,'hoenn:slateport-city','tooth',choice)[0].targetStatus,'Alternative selected');
});
test('stale source, changed item record or duplicate area cannot silently redirect prerequisites',()=>{
 const r=routes.find(x=>x.id==='kanto:vermilion-city');
 a.deepEqual(R.npcRewardPrerequisites([...routes,r],'kanto:cerulean-city','bicycle'),[]);
 const changed=routes.map(x=>x===r?{...r,items:r.items.map(i=>i.id==='bike-voucher'?{...i,location:'Other'}:i)}:x);
 a.deepEqual(R.npcRewardPrerequisites(changed,'kanto:cerulean-city','bicycle'),[]);
 a.deepEqual(R.npcRewardPrerequisites(routes,'kanto:cerulean-city','unknown'),[]);
});

test('prerequisite shortcuts render on NPC card and reject stale or unrelated clicks',()=>{
 const ui=fs.readFileSync(path.join(__dirname,'../v5-route-library-ui.js'),'utf8'),start=ui.indexOf('function npcPrerequisitePanel(r,i)'),end=ui.indexOf('function areaQuickPanel(r)',start);
 const r=routes.find(x=>x.id==='kanto:cerulean-city'),calls=[];let listener,area=r.id;
 const indexHtml=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),regionStart=indexHtml.indexOf('const regionData='),regionEnd=indexHtml.indexOf('const walkthrough',regionStart),regionalData=new Function(indexHtml.slice(regionStart,regionEnd)+';return regionData;')();
 const panel=new Function('A','checks','esc','L','details','document','sub','rs','prefs','window','regionData','p',ui.slice(start,end)+';return nonbattleNPCPanel;')(R,()=>({}),String,(u,t)=>t,(t,b)=>t+b,{addEventListener(_,fn){listener=fn}},'Route library',routes,()=>({id:area}),{v5OpenAreaCheckpoint:key=>calls.push(key)},regionalData,()=>({checks:{}}));
 const markup=panel(r);a.ok(markup.includes('Prerequisite: Bike Voucher'));a.ok(markup.includes('Open prerequisite'));
 const key=JSON.stringify(['kanto:vermilion-city','items','bike-voucher']),click=v=>listener({target:{closest:s=>s==='[data-npc-prerequisite]'?{dataset:{npcPrerequisite:JSON.stringify(v)}}:null}});
 click([r.id,'bicycle',key]);click([r.id,'powder',key]);click([r.id,'bicycle','invalid']);area='kanto:pallet-town';click([r.id,'bicycle',key]);a.deepEqual(calls,[key]);
});
