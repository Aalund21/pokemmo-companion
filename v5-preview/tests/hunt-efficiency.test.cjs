const test=require('node:test'),a=require('node:assert/strict'),S=require('../v5-shiny-odds.js');
const basic={method:'single',boost:'none',variant:'any',seconds:10,qualifyingPercent:50,targets:5};
test('single attempts include non-targets in their duration and ignore horde count',()=>{
 const r=S.spotEfficiency(basic);a.equal(r.targets,1);a.equal(r.expectedTargetsPerHour,180);a.ok(Math.abs(r.attemptChance-0.5/30000)<1e-14);a.ok(Math.abs(r.hourChance-(1-Math.pow(1-0.5/30000,360)))<1e-12);a.ok(r.medianHours>0);
 const c=S.compareSpots([basic,{...basic,seconds:20}]);a.equal(c.comparable,true);a.equal(c.higherHourChance,0);a.equal(c.rows[1].expectedTargetsPerHour,90);
});
test('horde conditional count and method eligibility use existing shiny rate',()=>{
 const h=S.spotEfficiency({...basic,method:'natural',targets:3});a.equal(h.expectedTargetsPerHour,540);a.ok(Math.abs(h.attemptChance-0.5*(1-Math.pow(1-1/30000,3)))<1e-12);
 const secret=S.spotEfficiency({...basic,method:'sweet',variant:'secret',targets:5});a.equal(secret.status,'ineligible-method');a.equal(secret.hourChance,null);
 const c=S.compareSpots([basic,{...basic,method:'other'}]);a.equal(c.comparable,false);a.equal(c.higherHourChance,null);
 a.equal(S.compareSpots([basic,basic]).higherHourChance,null);a.equal(S.compareSpots([basic,{...basic,variant:'secret'}]).comparable,false);
});
test('zero qualifying share, missing data and durations longer than an hour are safe',()=>{
 const z=S.spotEfficiency({...basic,qualifyingPercent:0});a.equal(z.hourChance,0);a.equal(z.medianHours,null);
 a.equal(S.spotEfficiency({...basic,seconds:7200}).hourChance,0);
 for(const x of [{seconds:''},{seconds:0},{qualifyingPercent:''},{qualifyingPercent:101},{method:'natural',targets:0}])a.throws(()=>S.spotEfficiency({...basic,...x}));
});

test('observed samples derive exact average seconds and qualifying share without journal assumptions',()=>{
 const s=S.observedSample({attempts:100,qualifying:50,elapsedSeconds:1000});a.equal(s.seconds,10);a.equal(s.qualifyingPercent,50);a.equal(S.spotEfficiency({...basic,...s}).expectedTargetsPerHour,180);
 const fractional=S.observedSample({attempts:'3',qualifying:'1',elapsedSeconds:'10'});a.equal(fractional.seconds,10/3);a.ok(Math.abs(fractional.qualifyingPercent-100/3)<1e-12);
 const noTargets=S.observedSample({attempts:10,qualifying:0,elapsedSeconds:20});a.equal(noTargets.qualifyingPercent,0);
 for(const x of [{attempts:0},{qualifying:101},{qualifying:''},{elapsedSeconds:''},{elapsedSeconds:0},{elapsedSeconds:1},{attempts:2.5}])a.throws(()=>S.observedSample({attempts:100,qualifying:50,elapsedSeconds:1000,...x}));
});

test('mixed hordes weight each eligible target count independently rather than treating average count as an integer',()=>{
 const input={...basic,method:'natural',counts:[50,0,25,0,0,25],elapsedSeconds:1000};
 const r=S.mixedSpotEfficiency(input);a.equal(r.attempts,100);a.equal(r.seconds,10);a.equal(r.expectedTargets,1.75);a.equal(r.expectedTargetsPerHour,630);
 const p=.25*(1-Math.pow(1-1/30000,2))+.25*(1-Math.pow(1-1/30000,5));a.ok(Math.abs(r.attemptChance-p)<1e-14);a.ok(Math.abs(r.hourChance-(1-Math.pow(1-p,360)))<1e-12);
 a.equal(S.compareSpots([input,basic]).higherHourChance,0);
 const z=S.mixedSpotEfficiency({...input,counts:[100,0,0,0,0,0]});a.equal(z.hourChance,0);a.equal(z.medianHours,null);
 a.equal(S.mixedSpotEfficiency({...input,method:'sweet',variant:'secret'}).hourChance,null);
 for(const x of [{counts:[0,0,0,0,0,0]},{counts:[1,2]},{counts:[1,0,-1,0,0,0]},{method:'single'},{elapsedSeconds:''}])a.throws(()=>S.mixedSpotEfficiency({...input,...x}));
});
