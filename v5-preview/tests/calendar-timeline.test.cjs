'use strict';
const test=require('node:test'),a=require('node:assert/strict'),C=require('../v5-calendar-timeline.js');
const day=new Date(2026,11,5),at=(h,m=0)=>+new Date(2026,11,5,h,m),now=at(10,15);
test('calendar date navigation uses local civil dates',()=>{
 a.equal(C.key(C.date('2026-12-05')),'2026-12-05');a.equal(C.date('2026-02-30'),null);a.equal(C.date('bad'),null);
 a.deepEqual(C.week(day).map(C.key),['2026-11-29','2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05']);
 a.equal(C.key(C.shift(day,1)),'2026-12-06');
});
test('only real durations become intervals; unknown spawn times do not become false countdowns',()=>{
 const schedules=[{id:'gym',cat:'Battles',name:'Gym eligibility',at:at(11),minutes:60},{id:'task',cat:'Tasks',name:'Raid plan',at:at(12),minutes:45},{id:'crop',cat:'Watering',name:'Leppa',at:at(10,30)}];
 const reports=[{id:'a',kind:'Alpha',label:'Ariados',region:'Johto',area:'Ilex Forest',observedAt:at(10),spawnAt:at(9,50),expiresAt:at(10,50)},{id:'b',kind:'Swarm',label:'Lucario',observedAt:at(10),spawnAt:null,expiresAt:null},{id:'c',kind:'Alpha',label:'Ended',observedAt:at(10),endedAt:at(10,10)}];
 const feed=[{id:'d',kind:'alpha',title:'Alpha report',observedAt:at(10),expiresAt:at(10,45)},{id:'e',kind:'rotation',title:'Rotation report',observedAt:at(9),expiresAt:null}];
 const r=C.project([...schedules,schedules[0]],reports,feed,now),get=id=>r.events.find(e=>e.id===id);
 a.equal(r.events.length,5);a.equal(get('schedule:gym').end,null);a.equal(get('schedule:task').end,at(12,45));a.equal(get('schedule:crop').category,'Farming');a.equal(get('local:a').start,at(9,50));a.equal(get('discord:d').start,at(10,45));a.equal(get('discord:d').end,null);a.equal(r.unknown.length,2);
});
test('point and duration collisions get separate columns; day boundary windows remain visible',()=>{
 const rows=[{id:'a',start:at(10),end:at(11)},{id:'b',start:at(10,5),end:null},{id:'c',start:at(10,10),end:null},{id:'d',start:at(15),end:null},{id:'e',start:at(23,55),end:+C.shift(day,1)+3600000},{id:'f',start:+day-3600000,end:at(0,30)}];
 const p=C.layout(rows,day);a.equal(p.rows.length,6);a.equal(p.columns,3);
 for(const x of p.rows){a.ok(x.height>=C.MIN_HEIGHT);a.ok(x.top>=0);a.ok(x.visualEnd<=p.height);for(const y of p.rows){if(x!==y&&x.top<y.visualEnd&&y.top<x.visualEnd)a.notEqual(x.lane,y.lane)}}
 a.deepEqual(C.onDay(rows,C.shift(day,1)).map(e=>e.id),['e']);
 a.equal(C.layout(rows,C.shift(day,1)).rows[0].anchor,0);
});
test('calendar preserves all overlapping events rather than silently dropping a row',()=>{
 const events=Array.from({length:9},(_,i)=>({id:String(i),start:at(10),end:null}));
 const p=C.layout(events,day);a.equal(p.rows.length,9);a.equal(p.columns,9);a.equal(new Set(p.rows.map(e=>e.lane)).size,9);
});

test('elapsed labels distinguish cooldowns, scheduled starts, farm due times and report expiries',()=>{
 a.match(C.elapsedLabel({label:'Check eligibility'}),/check eligibility/);
 a.match(C.elapsedLabel({label:'Reported expiry'}),/window elapsed/);
 a.match(C.elapsedLabel({label:'Starts'}),/scheduled time reached/);
 a.match(C.elapsedLabel({label:'Due'}),/Due/);
 a.match(C.elapsedLabel({label:'Reported rotation'}),/rotation time reached/);
});

test('ICS exports actual durations and transparent cooldown reminders, without fake active windows',()=>{
 const rows=[
 {id:'raid',title:'Raid; plan, with friends',category:'Raids',label:'Starts',start:at(12),end:at(12,45),target:at(12)},
 {id:'gym',title:'Gym',category:'Rematches',label:'Check eligibility',start:at(11),end:null,target:at(11)},
 {id:'alpha',title:'Alpha',category:'World events',label:'Estimated expiry',start:at(10),end:at(10,30),target:at(10,30)},
 {id:'past',title:'Past',category:'Personal',label:'Due',start:at(9),target:at(9)},
 {id:'soon',title:'Soon',category:'Farming',label:'Due',start:at(10,16),target:at(10,16)}
 ];
 const ics=C.calendarFile([...rows,rows[0]],{now,owner:'Test'});
 const fmt=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const blocks=ics.replace(/\r\n /g,'').split('BEGIN:VEVENT\r\n').slice(1);
 a.equal(blocks.length,4);a.match(blocks[0],/SUMMARY:Raid\\; plan\\, with friends/);
 a.ok(blocks[0].includes('DTEND:'+fmt(at(12,45))));
 a.ok(blocks[1].includes('DTSTART:'+fmt(at(11))));a.doesNotMatch(blocks[1],/DTEND:/);a.match(blocks[1],/TRANSP:TRANSPARENT/);
 a.ok(blocks[2].includes('DTSTART:'+fmt(at(10,30))));a.doesNotMatch(blocks[2],/DTEND:/);
 a.match(blocks[3],/TRIGGER:PT0M/);a.doesNotMatch(ics,/SUMMARY:Past/);
 const other=C.calendarFile(rows,{now:now+1,owner:'Test'});
 a.deepEqual(ics.replace(/\r\n /g,'').match(/^UID:.*$/gm),other.replace(/\r\n /g,'').match(/^UID:.*$/gm));
});
test('ICS folds UTF-8 lines and prevents newline field injection',()=>{
 const ics=C.calendarFile([{id:'x',title:'🟢'.repeat(80)+'\r\nATTENDEE:bad',category:'Personal',label:'Starts',start:at(12),target:at(12)}],{now});
 for(const line of ics.split('\r\n'))a.ok(Buffer.byteLength(line)<=75);
 a.match(ics.replace(/\r\n /g,''),/\\nATTENDEE:bad/);a.doesNotMatch(ics,/\r\nATTENDEE:/);
});

test('reviewed rotation reset is a recheck reminder, and completed local sightings are not active calendar windows',()=>{
 const r=C.project([{id:'rotation:test',name:'Recheck Safari',at:at(11),cat:'World reports'}],[{id:'a',kind:'Alpha',label:'Done',observedAt:at(10),spawnAt:at(10),expiresAt:at(11),completedAt:at(10,5)}],[],now);
 a.equal(r.events.length,1);a.equal(r.events[0].category,'Rotations');a.equal(r.events[0].label,'Recheck rotation');a.equal(r.events[0].link,'Adventure|Rotating encounters');a.equal(r.events[0].end,null);
});
