const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js');
const input={confirmed:true,cols:8,rows:8,origin:[0,0],alongX:[1,0],alongY:[0,1],check:{col:4,row:4,point:[.5,.5]}};
test('recorded landmark review associates exact frame item evidence and exposes candidate terrain suggestions without activating markers',()=>{
 const route='unova:relic-castle',q=A.groundRecordedMarkerReview(route,'rc-c-b1-revive-ground',input,5,T),r=q.rows.find(x=>x.label==='Revive candidate before pickup');assert.ok(r);assert.equal(r.observationId,'rc-c-revive');assert.equal(r.positionVerified,false);assert.equal(r.walkable,false);assert.ok(r.cells.length);assert.ok(r.cells.every(c=>typeof c.suggestion==='string'));assert.equal(r.masked+r.unmasked,r.cells.length);
 const b=A.groundRecordedMarkerReview(route,'rc-d-b2-fire-spin-ground',input,5,T);for(const x of b.rows){assert.equal(x.masked,x.cells.filter(c=>c.suggestion==='Masked / occluded').length);if(x.masked)assert.match(x.status,/Masked candidate/)}assert.ok(q.rows.filter(x=>x.kind==='player').every(x=>!x.observationId));
});
test('larger source uncertainty cannot silently remove masked candidate flags',()=>{
 const route='unova:relic-castle',patches=A.recordedGroundGeometry(route);let count=0;for(const p of patches){const q=A.groundRecordedMarkerReview(route,p.id,input,10,T);for(const x of q.rows){if(x.masked){count++;assert.match(x.status,/review required/);assert.equal(x.positionVerified,false)}}}assert.ok(count>0);
});