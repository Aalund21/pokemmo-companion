const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
const A=require('../v5-roaming-calendar.js');
const source=fs.readFileSync(require.resolve('../v5-roaming-calendar.js'),'utf8');
test('all twelve real-world months show exactly one bird and one beast',()=>{
 const patterns=[['Zapdos','Entei'],['Moltres','Suicune'],['Articuno','Raikou']];
 for(let m=1;m<=12;m++){
  const row=A.forMonth(2026,m);
  assert.deepEqual(row.rows.map(x=>x.species),patterns[(m-1)%3]);
  assert.deepEqual(row.rows.map(x=>x.region),['Kanto','Johto']);
  assert.equal(row.kind,'monthly-reference');
  assert.equal(row.boundaryTime,null);
  assert.equal(row.sources.length,2);
 }
 assert.equal(A.forMonth(2026,12).rows[0].id,'roamer:kanto:2026-12');
 assert.equal(A.forMonth(2027,1).rows[0].id,'roamer:kanto:2027-01');
 for(const [y,m] of [[2026,0],[2026,13],[NaN,1],[2026,1.5]])assert.throws(()=>A.forMonth(y,m),RangeError);
});
test('calendar follows the displayed month and leaves timed schedules and profile untouched',()=>{
 const profile={ui:{year:2026,month:11,day:'2026-12-20'}};
 const renderer={Calendar:()=>'<timed-calendar/>',Overview:()=>'<overview/>'};
 const upcoming=()=>[{name:'Synthetic task',at:12}],schedules41=()=>[];
 const c={renderers:renderer,V:()=>profile,card:(name,html)=>name+html,L:(url,label)=>url+' '+label,upcoming,schedules41};
 vm.runInNewContext(source,c);
 const before=JSON.stringify(profile), dec=renderer.Calendar();
 assert.match(dec,/<timed-calendar\/>/);assert.match(dec,/December 2026/);assert.match(dec,/Articuno/);assert.match(dec,/Raikou/);
 assert.match(dec,/Only one of the three Kanto birds and one of the three Johto beasts are available each month/);
 assert.match(dec,/catch the listed legendary once per character in each region that month/);
 assert.doesNotMatch(dec,/Zapdos|Moltres|Entei|Suicune/);
 assert.match(dec,/Exact rollover time is not verified/);assert.doesNotMatch(dec,/Heatran|Shaymin|Jirachi|Ho-Oh rematch/);
 assert.equal(JSON.stringify(profile),before);
 profile.ui.year=2027;profile.ui.month=0;
 const jan=renderer.Calendar();assert.match(jan,/January 2027/);assert.match(jan,/Zapdos/);assert.match(jan,/Entei/);assert.doesNotMatch(jan,/Articuno|Moltres|Raikou|Suicune/);assert.match(jan,/The other two in each region are out of rotation/);
 assert.equal(c.upcoming,upcoming); assert.equal(c.schedules41,schedules41);assert.equal(renderer.Overview(),'<overview/>');
});
test('Dashboard shows a date-only month end and one artwork slot per region without inventing a countdown',()=>{
 for(const [y,m,last] of [[2026,12,31],[2027,1,31],[2028,2,29],[2100,2,28],[2026,4,30]]){
  const v=A.forMonth(y,m);
  assert.equal(v.through.iso,v.key+'-'+last);
  assert.equal(v.boundaryTime,null);
  const seen=[];
  const html=A.dashboard(y,m,s=>{seen.push(s);return '<synthetic-icon/>'},'<calendar-link/>');
  assert.deepEqual(seen,v.rows.map(r=>r.species));
  assert.equal(html.split('datetime="'+v.through.iso+'"').length,3);
  assert.match(html,/Exact rollover time isn’t verified/);
  assert.doesNotMatch(html,/data-countdown|T00:00/);
 }
});
