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

test('Measured feature bounds are isolated, within source image, and non-routable',()=>{
 const l=M.anvilleLayout(id,route);
 assert.equal(l.width,339);assert.equal(l.height,344);
 assert.equal(l.routable,false);
 assert.equal(l.features.length,10);
 assert.equal(new Set(l.features.map(f=>f.id)).size,10);
 assert.ok(l.features.every(f=>!f.positionVerified&&f.x>=0&&f.y>=0&&f.x+f.w<=l.width&&f.y+f.h<=l.height));
 assert.equal(l.features.filter(f=>f.kind==='building').length,3);
 assert.equal(l.review.length,6);
 assert.equal(M.anvilleLayout(id,{id:'unova:route-8'}),null);
 l.features[0].x=-1;
 assert.ok(M.anvilleLayout(id,route).features[0].x>=0);
});
test('Landmark labels can be hidden without losing base geometry or inventing an item pin',()=>{
 const h=M.render(id,{landmarks:false},null,route);
 assert.equal((h.match(/data-anville-feature=/g)||[]).length,10);
 assert.match(h,/viewBox="0 0 339 344"/);
 assert.match(h,/No exact item pin/);
 assert.doesNotMatch(h,/data-anville-landmarks/);
 assert.match(h,/Remaining map verification \(6\)/);
});

test('Anville surface traces retain image-space provenance and never certify traversability',()=>{
 const l=M.anvilleLayout(id,route);
 assert.equal(l.surfaces.length,16);assert.equal(l.tracks.length,5);
 assert.equal(new Set(l.surfaces.map(s=>s.id)).size,16);
 assert.ok(l.surfaces.every(s=>!s.positionVerified&&s.points.length>=3&&s.points.every(([x,y])=>x>=0&&y>=0&&x<=l.width&&y<=l.height)));
 assert.ok(l.tracks.every(t=>t.every(([x,y])=>x>=0&&y>=0&&x<=l.width&&y<=l.height)));
 l.surfaces[0].points[0][0]=-10;l.tracks[0][0][0]=-10;
 assert.ok(M.anvilleLayout(id,route).surfaces[0].points[0][0]>=0);
 assert.ok(M.anvilleLayout(id,route).tracks[0][0][0]>=0);
 assert.equal(l.routable,false);
});
test('Anville renders source surface outlines, not movement arrows or guessed routes',()=>{
 const h=M.render(id,{landmarks:false},null,route);
 assert.equal((h.match(/data-anville-surface=/g)||[]).length,16);
 assert.equal((h.match(/data-anville-rail-trace/g)||[]).length,5);
 assert.match(h,/rail lines are visual references, not routes/);
 assert.match(h,/Blank space and overlap are unresolved/);
 assert.match(h,/stroke-dasharray="2 3" opacity=".65"/);
 assert.match(h,/Gameplay capture plan \(5\)/);
 assert.match(h,/counted east\/west and north\/south single-tile moves/);
 assert.equal(M.anvilleLayout(id,route).capture.length,5);
});
