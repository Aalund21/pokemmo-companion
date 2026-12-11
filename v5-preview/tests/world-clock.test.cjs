const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-world-clock.js');
test('monthly in-game season follows UTC across years',()=>{
 const date=s=>Date.parse(s),season=s=>C.seasonAt(date(s)).season;
 assert.equal(season('2026-12-31T23:59:59.999Z'),'Winter');
 assert.equal(season('2027-01-01T00:00:00Z'),'Spring');
 assert.equal(season('2026-02-01T00:30:00+01:00'),'Spring');
 assert.equal(season('2026-02-01T01:00:00+01:00'),'Summer');
 assert.deepEqual(Array.from({length:12},(_,n)=>C.seasonAt(Date.UTC(2027,n,1)).season),['Spring','Summer','Autumn','Winter','Spring','Summer','Autumn','Winter','Spring','Summer','Autumn','Winter']);
});
test('documented 2026 event changes on weekly UTC boundaries without repeating yearly',()=>{
 const get=(y,m,d)=>C.seasonAt(Date.UTC(y,m-1,d));
 assert.deepEqual(get(2026,7,31),{season:'Autumn',source:'monthly estimate'});
 assert.deepEqual(get(2026,8,1),{season:'Summer',source:'Shiny Wars 2026'});
 assert.equal(get(2026,8,7).season,'Summer');
 assert.equal(get(2026,8,8).season,'Autumn');
 assert.equal(get(2026,8,15).season,'Winter');
 assert.equal(get(2026,8,22).season,'Spring');
 assert.equal(get(2026,8,28).season,'Spring');
 assert.deepEqual(get(2026,8,29),{season:'Winter',source:'monthly estimate'});
 assert.deepEqual(get(2027,8,1),{season:'Winter',source:'monthly estimate'});
});

test('persistent header reports next actual season change, day rollover and 12-hour time',()=>{
 const now=Date.parse('2026-08-01T00:00:00Z');
 assert.deepEqual(C.nextSeasonAt(now),{season:'Autumn',source:'Shiny Wars 2026',at:Date.UTC(2026,7,8)});
 assert.deepEqual(C.nextSeasonAt(Date.UTC(2026,7,28)),{season:'Winter',source:'monthly estimate',at:Date.UTC(2026,7,29)});
 assert.deepEqual(C.nextSeasonAt(Date.UTC(2026,11,31)),{season:'Spring',source:'monthly estimate',at:Date.UTC(2027,0,1)});
 assert.equal(C.nextGameDayAt(Date.UTC(2026,11,10,5,59,59)),Date.UTC(2026,11,10,6));
 assert.equal(C.nextGameDayAt(Date.UTC(2026,11,10,6)),Date.UTC(2026,11,10,12));
 for(const [input,expected] of [['00:00','12:00 AM'],['12:00','12:00 PM'],['23:59','11:59 PM'],['01:05','1:05 AM']])assert.equal(C.formatGameTime(input),expected);
 assert.match(C.formatLocalTime(Date.UTC(2026,11,10,18),'America/Chicago'),/12:00.*PM.*CST/);
 assert.match(C.formatLocalTime(Date.UTC(2026,6,10,18),'America/Chicago'),/1:00.*PM.*CDT/);
});
