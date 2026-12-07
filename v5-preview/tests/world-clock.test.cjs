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
