const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-world-clock.js');
test('game clock formatting does not alter its time or UTC-derived season',()=>{
 assert.deepEqual(['00:00','09:05','12:00','13:45','23:59'].map(C.formatGameTime),['12:00 AM','9:05 AM','12:00 PM','1:45 PM','11:59 PM']);
 assert.equal(C.seasonAt(Date.parse('2026-12-31T23:59:59Z')).season,'Winter');
 assert.equal(C.seasonAt(Date.parse('2027-01-01T00:00:00Z')).season,'Spring');
});
test('local device clock uses AM/PM, named zone, and the zone’s daylight saving rules',()=>{
 const chicago='America/Chicago',winter=Date.parse('2026-12-07T14:15:00Z'),summer=Date.parse('2026-06-07T14:15:00Z');
 assert.equal(C.formatLocalTime(winter,chicago),'8:15 AM CST');
 assert.equal(C.formatLocalTime(summer,chicago),'9:15 AM CDT');
 assert.match(C.formatLocalTime(winter,'Asia/Kolkata'),/^7:45 PM /);
 assert.equal(C.formatLocalTime(winter),new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZoneName:'short',hour12:true}).format(winter));
});
