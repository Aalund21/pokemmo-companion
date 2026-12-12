'use strict';
const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-rock-revisit.js');
const now=1800000000000,m=60000,targetIndex={nodes:[{id:'area',region:'Hoenn',area:'Route 111'}]},access=[{region:'Hoenn',ability:'Rock Smash',available:true}];
const first={id:'one',areaId:'area',rockId:'North rock',patch:'patch',conditions:'same',brokenAt:now-40*m,absentAt:now-34*m,readyAt:now-30*m,latestBreakAt:now-5*m,sameConditions:true};
const rows=records=>R.rockTimerRows({records,targetIndex,access,now});
test('both duplicate physical rock contexts blocked regardless of order',()=>{const other={...first,id:'two',rockId:' NORTH ROCK ',patch:'new'};for(const input of [[first,other],[other,first]])a.ok(rows(input).every(x=>x.reason.includes('Duplicate physical rock')));});
test('different rocks sharing a corrupt record identity both blocked',()=>{const q=rows([first,{...first,rockId:'South rock'}]);a.ok(q.every(x=>x.reason.includes('Duplicate record ID')));});
test('null entries do not disable other valid private timers',()=>{const q=rows([null,first]);a.equal(q.length,1);a.equal(q[0].reason,null);a.equal(q[0].readyAt,now+5*m);});
test('removing a conflict restores the remaining eligible observation',()=>{a.equal(rows([first])[0].reason,null);a.ok(rows([first,{...first,id:'two',rockId:'South rock'}]).every(x=>x.reason===null));});

test('conflicts excluded by actual timed-trip source resolver',()=>{
 const S=require('../v5-timer-sources.js'),other={...first,id:'two',rockId:' NORTH ROCK ',patch:'new'},sources=rows([first,other]),tasks=sources.map((s,i)=>({id:String(i),areaId:'area',sourceId:s.sourceId}));
 const q=S.resolveTimerActivities(tasks,sources,now);a.equal(q.available.length,0);a.equal(q.excluded.length,2);
 const restored=S.resolveTimerActivities(tasks,rows([first]),now);a.equal(restored.available.length,1);a.equal(restored.available[0].ready,5);a.equal(restored.excluded.length,1);
});
