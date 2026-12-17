'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const tools=require('../v5-route-tools.js');
const text=readFileSync(join(__dirname,'../v5-route-data.js'),'utf8');
const routes=JSON.parse(text.slice(text.indexOf('const V5Routes=[')+'const V5Routes='.length,text.lastIndexOf('];')+1));

test('Dreamyard gift choices retain exact source, individual starter conditions and one reward reference',()=>{
 const directory=tools.npcAcquisitionDirectory(routes);
 const ids=new Set();
 for(const [name,starter] of [['Panpour','Snivy'],['Pansage','Tepig'],['Pansear','Oshawott']]){
  const [q]=tools.npcGiftAcquisition(routes,name);
  assert.equal(q.method,'gift');
  assert.equal(q.areaId,'unova:dreamyard');
  assert.equal(q.status,'source-listed');
  assert.match(q.location,new RegExp(starter));
  assert.match(q.location,/One gift only/);
  assert.equal(q.itemKey,JSON.stringify(['unova:dreamyard','items','early-monkey-gift']));
  assert.equal(directory.get(name.toLowerCase())[0].record.id,q.id);
  ids.add(q.id);
 }
 assert.equal(ids.size,3);
 assert.equal(tools.areaNonwildAcquisition(routes,'unova:dreamyard').filter(x=>x.method==='gift').length,3);
 const dream=routes.find(x=>x.id==='unova:dreamyard');
 assert.deepEqual(tools.npcGiftAcquisition([{...dream,items:[]}],'Panpour'),[]);
});

test('Unova receiving species get advisory trade offers without implying OT or settling conflicts',()=>{
 const index=tools.npcAcquisitionDirectory(routes);
 for(const [name,input,area] of [['emolga','Boldore','unova:route-7'],['basculin','Minccino','unova:driftveil-city']]){
  const [match]=index.get(name);
  assert.equal(match.method,'trade');
  assert.equal(match.record.input,input);
  assert.equal(match.record.areaId,area);
  assert.equal(match.record.held,null);
  assert.equal(match.record.status,'source-listed');
  const [row]=tools.areaNonwildAcquisition(routes,area).filter(x=>x.name.toLowerCase()===name);
  assert.match(row.detail,new RegExp('Offer '+input));
  assert.equal(row.obtainable,null);
 }
 assert.equal(index.get('petilil')[0].record.input,null);
 assert.equal(tools.npcTradeReferences(routes,'unova:route-15')[0].status,'conflict');
 assert.equal(index.get('rotom'),undefined);
 assert.equal(index.get('klang'),undefined);
});

test('Nuvema starters link home and fail closed with stale source or missing note',()=>{
 const home=routes.find(r=>r.id==='unova:nuvema-town');
 for(const name of ['Snivy','Tepig','Oshawott']){
  const [q]=tools.npcGiftAcquisition(routes,name);
  assert.equal(q.areaId,home.id);assert.equal(q.method,'starter');assert.equal(q.itemKey,null);
  assert.match(q.location,new RegExp('Choose '+name));assert.match(q.location,/Pick one/);
  assert.deepEqual(tools.npcGiftAcquisition([{...home,navigationNotes:[]}],name),[]);
  assert.deepEqual(tools.npcGiftAcquisition([{...home,source:{...home.source,revision:'stale'}}],name),[]);
 }
});
