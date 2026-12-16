'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{buildRegionAccess}=require('../beta-region-access.cjs');
test('anchor direct and bounded multi-hop entries only at actual source exit; never assert geography',()=>{
 const data={matrices:{0:[{x:5,y:6,location:'Route 4'}]},zoneDirectory:[{zone:1,name:'Route 4'},{zone:2,name:'Gate'},{zone:3,name:'City'},{zone:4,name:'Interior'},{zone:5,name:'Far cave'},{zone:6,name:'Unknown'}],nativeWarps:{records:{a:{zone:1,target_zone:2,matrix:0,anchor:[5,6,16,0],reciprocal:true},b:{zone:2,target_zone:3,reciprocal:true},c:{zone:3,target_zone:4,reciprocal:true},d:{zone:4,target_zone:5,reciprocal:true},e:{zone:1,target_zone:6,matrix:0,anchor:[99,99,0,0],reciprocal:true},f:{zone:3,target_zone:2,reciprocal:true}}}};
 const out=buildRegionAccess(data);assert.deepEqual(out.map(x=>x.name),['City','Gate','Interior']);assert.deepEqual(out[0].trail,['a','b']);for(const a of out){assert.equal(a.x,5+16.5/32);assert.equal(a.y,6+.5/32);assert.equal(a.source,'Route 4')}
});
test('prefer reciprocal records; do not extend one-way entries or include mapped destinations',()=>{
 const data={matrices:{0:[{x:1,y:1,location:'Route'},{x:2,y:1,location:'Mapped'}]},zoneDirectory:[{zone:1,name:'Route'},{zone:2,name:'Cave'},{zone:3,name:'Inside'},{zone:4,name:'Mapped'}],nativeWarps:{records:{a:{zone:1,target_zone:2,matrix:0,anchor:[1,1,1,1],reciprocal:false},b:{zone:1,target_zone:2,matrix:0,anchor:[1,1,2,2],reciprocal:true},c:{zone:2,target_zone:3,reciprocal:true},d:{zone:1,target_zone:4,matrix:0,anchor:[1,1,3,3],reciprocal:true}}}};
 assert.deepEqual(buildRegionAccess(data).map(x=>[x.name,x.trail]),[['Cave',['b']],['Inside',['b','c']]]);delete data.nativeWarps.records.b;assert.deepEqual(buildRegionAccess(data).map(x=>x.name),['Cave']);
});

test('region entrance chains do not cross explicitly different matrices',()=>{
 const data={matrices:{0:[{x:1,y:1,location:'Route'}]},zoneDirectory:[{zone:1,name:'Route'},{zone:2,name:'Gate'},{zone:3,name:'Wrong variant'},{zone:4,name:'Interior'}],nativeWarps:{records:{a:{zone:1,target_zone:2,matrix:0,anchor:[1,1,2,2],reciprocal:true},b:{zone:2,target_zone:3,matrix:175,reciprocal:true},c:{zone:2,target_zone:4,reciprocal:true}}}};
 assert.deepEqual(buildRegionAccess(data).map(x=>[x.name,x.trail]),[['Gate',['a']],['Interior',['a','c']]]);
});
test('region entrance roots require matching source zone or explicit regional coordinates',()=>{
 const data={matrices:{0:[{x:1,y:1,location:'Route'}]},zoneDirectory:[{zone:1,name:'Interior'},{zone:2,name:'Wrong cave'},{zone:3,name:'Route alias',regional:[[0,1,1]]},{zone:4,name:'Right cave'},{zone:5,name:'Route',regional:[[0,2,1]]},{zone:6,name:'Wrong coordinate'}],nativeWarps:{records:{a:{zone:1,target_zone:2,matrix:0,anchor:[1,1,1,1],reciprocal:true},b:{zone:3,target_zone:4,matrix:0,anchor:[1,1,2,2],reciprocal:true},c:{zone:5,target_zone:6,matrix:0,anchor:[1,1,3,3],reciprocal:true}}}};
 assert.deepEqual(buildRegionAccess(data).map(x=>[x.name,x.trail]),[['Right cave',['b']]]);
});
test('conflicting outdoor cell identities never create an entrance pin',()=>{
 const data={matrices:{0:[{x:1,y:1,location:'Route'},{x:1,y:1,location:'Other route'}]},zoneDirectory:[{zone:1,name:'Route',regional:[[0,1,1]]},{zone:2,name:'Cave'}],nativeWarps:{records:{a:{zone:1,target_zone:2,matrix:0,anchor:[1,1,2,2],reciprocal:true}}}};
 assert.deepEqual(buildRegionAccess(data),[]);
});

test('conditional native access is retained across chains and unrestricted evidence is preferred',()=>{
 const data={matrices:{0:[{x:1,y:1,location:'Route'}]},zoneDirectory:[{zone:1,name:'Route'},{zone:2,name:'Gate'},{zone:3,name:'Cave'},{zone:4,name:'Room'},{zone:5,name:'Conditional root'}],nativeWarps:{records:{a:{zone:1,target_zone:2,matrix:0,anchor:[1,1,1,1],reciprocal:true,conditional:true},b:{zone:1,target_zone:2,matrix:0,anchor:[1,1,2,2],reciprocal:true},c:{zone:2,target_zone:3,reciprocal:true,conditional:true},d:{zone:3,target_zone:4,reciprocal:true},e:{zone:1,target_zone:5,matrix:0,anchor:[1,1,3,3],reciprocal:false,conditional:true}}}};
 const access=Object.fromEntries(buildRegionAccess(data).map(a=>[a.name,a]));
 assert.deepEqual(access.Gate.trail,['b']);assert.equal(access.Gate.conditional,undefined);
 assert.deepEqual(access.Cave.trail,['b','c']);assert.equal(access.Cave.conditional,true);
 assert.deepEqual(access.Room.trail,['b','c','d']);assert.equal(access.Room.conditional,true);
 assert.equal(access['Conditional root'].conditional,true);
 assert.equal(access['Conditional root'].reciprocal,false);
});

test('regional access rejects ambiguous directory cell ownership and preserves exact section identities',()=>{
 const data={matrices:{0:[{x:1,y:1,location:'Route'},{x:2,y:1,location:'Clear route'}]},zoneDirectory:[{zone:1,name:'Route',regional:[[0,1,1]]},{zone:2,name:'Overlap',regional:[[0,1,1]]},{zone:3,name:'Wrong cave'},{zone:4,name:'Clear route',regional:[[0,2,1],[0,2,1]]},{zone:5,name:'Gate'},{zone:6,name:'Room'}],nativeWarps:{records:{a:{zone:1,target_zone:3,matrix:0,anchor:[1,1,2,2],reciprocal:true},b:{zone:4,target_zone:5,matrix:0,anchor:[2,1,2,2],reciprocal:true},c:{zone:5,target_zone:6,reciprocal:true}}}};
 assert.deepEqual(buildRegionAccess(data).map(a=>[a.name,a.zone,a.sourceZone,a.trail]),[['Gate',5,4,['b']],['Room',6,4,['b','c']]]);
});
