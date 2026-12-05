const test=require('node:test'),assert=require('node:assert/strict'),M=require('../v5-built-in-area-maps.js');
const id='unova:anville-town',route={id};
test('Anville overview only opens with exact canonical area',()=>{
 assert.equal(M.available(id,null,route),true);
 assert.equal(M.available(id,null,{id:'unova:route-8'}),false);
 assert.equal(M.available(id),false);
 assert.equal(M.render('kanto:anville-town',{},null,route),'');
 assert.equal(M.activeRoom(id,'invalid',null,route).id,'rail-yard');
 assert.equal(M.available('unova:striaton-city'),true);
});
test('Anville exterior covers five approximate zones without a routing claim',()=>{
 const h=M.render(id,{},null,route);
 assert.equal((h.match(/data-anville-zone=/g)||[]).length,5);
 assert.match(h,/not a verified tile map/);
 assert.match(h,/Not available for tile routing/);
 assert.match(h,/hidden Ultra Ball/);
 assert.match(h,/Depot Agent/);
 assert.match(h,/Nimbasa Gear Station/);
 assert.doesNotMatch(h,/<img|blob:|https?:/);
});
test('Anville zone selection and landmark toggle are independent',()=>{
 const h=M.render(id,{selected:'town',landmarks:false},null,route);
 assert.match(h,/data-builtin-room="town" aria-pressed="true"/);
 assert.doesNotMatch(h,/data-anville-landmarks/);
 assert.match(h,/exact door and indoor layout unknown/);
 assert.match(M.render(id,{},null,route),/data-anville-landmarks/);
 assert.equal(M.room(id,'town',null,route).name,'Town paths and houses');
});
