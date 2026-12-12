const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const routes=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const key=(area,id)=>JSON.stringify([area,'items',id]);
const cases=[
 ['kanto:vermilion-city','bike-voucher','kanto:cerulean-city','bicycle'],
 ['kanto:safari-zone','gold-teeth-10','kanto:fuchsia-city','strength'],
 ['johto:lake-of-rage','red-scale','johto:route-30','exp-share'],
 ['johto:route-35','mail','johto:route-31','mail-rest'],
 ['hoenn:abandoned-ship','b1f-locked-rooms-scanner-6','hoenn:slateport-city','scale'],
 ['hoenn:abandoned-ship','b1f-locked-rooms-scanner-6','hoenn:slateport-city','tooth'],
 ['hoenn:mt-chimney','meteorite','hoenn:fallarbor-town','tm-return'],
 ['sinnoh:route-213','suite-key','sinnoh:valor-lakefront','white-flute'],
 ['hoenn:rusturf-tunnel','goods','hoenn:rustboro-city','devon-ball'],
 ['hoenn:rustboro-city','stone-letter','hoenn:granite-cave','steel-wing'],
 ['hoenn:granite-cave','steel-wing','hoenn:rustboro-city','devon-exp']
];
test('all eleven reverse links round-trip through the exact forward reference',()=>{
 const before=JSON.stringify(routes);
 for(const [area,id,target,item] of cases){
  const hit=R.npcRewardUses(routes,area,id).find(x=>x.key===key(target,item));
  a.ok(hit);a.equal(hit.status,'Not marked collected');a.ok(hit.source.startsWith('https://'));
  a.ok(R.npcRewardPrerequisites(routes,target,item).some(x=>x.key===key(area,id)&&x.reason===hit.reason));
 }
 a.equal(JSON.stringify(routes),before);
});
test('scanner alternatives are visible and preserve existing choice states',()=>{
 const checks={[key('hoenn:slateport-city','scale')]:true},before=JSON.stringify(checks),args=[routes,'hoenn:abandoned-ship','b1f-locked-rooms-scanner-6'];
 const result=R.npcRewardUses(...args,checks);
 a.equal(result.length,2);a.equal(result.find(x=>x.name==='DeepSeaScale').status,'Marked collected');a.equal(result.find(x=>x.name==='DeepSeaTooth').status,'Alternative selected');
 a.equal(JSON.stringify(checks),before);
 a.ok(R.npcRewardUses(...args,{...checks,[key('hoenn:slateport-city','tooth')]:true}).every(x=>x.status==='Conflicting choices'));
});
test('exact source identities fail closed and unknown items have no reward',()=>{
 const area='kanto:vermilion-city',id='bike-voucher',r=routes.find(x=>x.id===area),target=routes.find(x=>x.id==='kanto:cerulean-city');
 a.deepEqual(R.npcRewardUses([...routes,r],area,id),[]);
 a.deepEqual(R.npcRewardUses([...routes,target],area,id),[]);
 for(const replacement of [{location:'changed'},{identityUnknown:true}]){
  const changed=routes.map(x=>x===r?{...r,items:r.items.map(i=>i.id===id?{...i,...replacement}:i)}:x);
  a.deepEqual(R.npcRewardUses(changed,area,id),[]);
 }
 a.deepEqual(R.npcRewardUses(routes.map(x=>x===target?{...target,source:{url:'https://example.test'}}:x),area,id),[]);
 a.deepEqual(R.npcRewardUses(routes,area,'unknown'),[]);
});
test('reward buttons revalidate item and destination and never open from a stale area',()=>{
 const ui=fs.readFileSync(path.join(__dirname,'../v5-route-library-ui.js'),'utf8'),start=ui.indexOf('function npcPrerequisitePanel(r,i)'),end=ui.indexOf('function areaQuickPanel(r)',start);
 const r=routes.find(x=>x.id==='kanto:vermilion-city'),calls=[];let listener,area=r.id;
 const panel=new Function('A','checks','esc','L','details','document','sub','rs','prefs','window',ui.slice(start,end)+';return npcRewardUsePanel;')(R,()=>({}),String,(u,t)=>t,()=>'',{addEventListener(_,fn){listener=fn}},'Route library',routes,()=>({id:area}),{v5OpenAreaCheckpoint:k=>calls.push(k)});
 a.ok(panel(r,{id:'bike-voucher'}).includes('Related reward: Bicycle'));a.ok(panel(r,{id:'bike-voucher'}).includes('not proof of possession'));a.equal(panel(r,{id:'unknown'}),'');
 const k=key('kanto:cerulean-city','bicycle'),click=v=>listener({target:{closest:s=>s==='[data-npc-reward-use]'?{dataset:{npcRewardUse:JSON.stringify(v)}}:null}});
 click([r.id,'bike-voucher',k]);click([r.id,'unknown',k]);click([r.id,'bike-voucher','invalid']);area='kanto:pallet-town';click([r.id,'bike-voucher',k]);a.deepEqual(calls,[k]);
 a.ok(ui.slice(ui.indexOf('function areaCollectPanel(r)'),ui.indexOf('function referenceItemPanel(r)')).includes('npcRewardUsePanel(r,i)'));
 a.ok(ui.slice(ui.indexOf('function referenceItemPanel(r)'),ui.indexOf('window.v5OpenAreaReference')).includes('npcRewardUsePanel(r,i)+npcPrerequisitePanel(r,i)'));
});
