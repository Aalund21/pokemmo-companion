const test=require('node:test'),assert=require('node:assert/strict'),M=require('../v5-built-in-area-maps.js');
const route=require('../routes/hoenn-mirage-tower.json'),id=route.id;
test('Mirage Tower is available only for exact canonical route and defaults to first floor',()=>{
 assert.equal(M.available(id,null,route),true);
 assert.equal(M.available(id,null,{id:'hoenn:route-111'}),false);
 assert.equal(M.available(id),false);
 assert.equal(M.activeRoom(id,'invalid',null,route).id,'mirage-1f');
 assert.equal(M.room(id,'mirage-5f',null,route),null);
 assert.equal(M.render(id,{},null,{id:'hoenn:route-111'}),'');
});
test('All four Mirage Tower panels preserve independent reference bounds and artwork',()=>{
 for(let i=1;i<=4;i++){
  const selected='mirage-'+i+'f',h=M.render(id,{selected},null,route),plain=M.render(id,{selected,landmarks:false},null,route);
  const panel=route.visualMapEvidence.panelDetails[i-1];
  assert.equal(M.activeRoom(id,selected,null,route).id,selected);
  assert.ok(h.includes('data-builtin-room="'+selected+'" aria-pressed="true"'));
  assert.ok(h.includes('data-builtin-view="'+selected+'"'));
  assert.ok(h.includes('viewBox="0 0 '+panel.width+' '+panel.height+'"'));
  assert.ok(h.includes('object '+panel.imageObject));
  assert.ok(h.includes('id="mirage-'+i+'f-paving"'));
  assert.equal((h.match(/data-mirage-surface=/g)||[]).length,4);
  assert.deepEqual(h.match(/data-mirage-surface[^>]*>/g),plain.match(/data-mirage-surface[^>]*>/g));
  assert.deepEqual(h.match(/data-mirage-feature[^>]*>/g),plain.match(/data-mirage-feature[^>]*>/g));
  assert.ok(h.includes('<ol>'));assert.ok(!plain.includes('<ol>'));
  assert.ok(h.includes('no tile routing'));
  assert.doesNotMatch(h,/<img|blob:|data-anville-art-house/);
  assert.equal(h.includes('Choose one fossil'),i===4);
 }
});
test('Summit retains two unassigned fossil-like positions and one choice group',()=>{
 const h=M.render(id,{selected:'mirage-4f'},null,route);
 assert.match(h,/Left fossil-like object/);assert.match(h,/Right fossil-like object/);
 assert.match(h,/Claw Fossil or Root Fossil/);
 assert.match(h,/does not assign left\/right identity/);
 assert.match(h,/does not select or collect/);
 assert.equal(route.items.filter(x=>x.choiceGroup==='summit-fossil').length,2);
 assert.doesNotMatch(M.render('unova:anville-town',{},null,{id:'unova:anville-town'}),/data-mirage-surface/);
});
