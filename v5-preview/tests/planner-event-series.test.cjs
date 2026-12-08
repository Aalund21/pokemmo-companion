const {test}=require('node:test');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {eventSeries}=require('../v5-planner.js');
const H=3600000,D=24*H;

test('new units, optional end, finite count and legacy elapsed interval',()=>{
 const start=new Date(2026,0,1,10,15).getTime();
 assert.deepEqual(eventSeries({start,repeatUnit:'hour',repeatEvery:'2'},start+H,start+5*H),[start+2*H,start+4*H]);
 assert.deepEqual(eventSeries({start,repeatUnit:'hour',repeatEvery:2,count:'2'},start,start+5*H),[start,start+2*H]);
 assert.deepEqual(eventSeries({start,repeatUnit:'hour',repeatEvery:2,count:2},start+3*H,start+5*H),[]);
 assert.deepEqual(eventSeries({start,intervalDays:2,count:3},start,start+5*D),[start,start+2*D,start+4*D]);
 assert.deepEqual(eventSeries({start,intervalDays:0,count:3},start,start+5*D),[start]);
});

test('infinite recurrence skips old instances and bounds output to visible range',()=>{
 const start=new Date(1980,0,1).getTime(),from=start+D*40000;
 const series={start,repeatUnit:'hour',repeatEvery:1};
 assert.deepEqual(eventSeries(series,from,from+10*H,3),[from,from+H,from+2*H]);
 assert.equal(eventSeries(series,from,from+10000*H).length,4096);
 assert.deepEqual(eventSeries({...series, repeatEvery:Number.MAX_SAFE_INTEGER},from,from+H),[]);
 assert.deepEqual(eventSeries(series,from+1,from+H-1),[]);
 for(const [field,bad] of [['repeatEvery',0],['repeatEvery',1.5],['repeatEvery',true],['count',0],['count',false],['repeatUnit','year']]) assert.throws(()=>eventSeries({...series,[field]:bad},start,start+H));
 assert.deepEqual(eventSeries(series,start,Number.MAX_SAFE_INTEGER,1),[start]);
});

test('local-time daily/weekly/monthly semantics survive DST and restore original month-end day',()=>{
 const fn=String.raw`
 const assert=require('node:assert/strict');
 const {eventSeries}=require(process.argv[1]);
 const local=(y,m,d,h=9,min=40)=>new Date(y,m,d,h,min).getTime();
 const eq=(start,repeatUnit,count,expected)=>assert.deepEqual(eventSeries({start,repeatUnit,repeatEvery:1,count},start,expected.at(-1)),expected);
 eq(local(2026,2,7),'day',3,[local(2026,2,7),local(2026,2,8),local(2026,2,9)]);
 eq(local(2026,10,1),'week',2,[local(2026,10,1),local(2026,10,8)]);
 eq(local(2026,0,31),'month',4,[local(2026,0,31),local(2026,1,28),local(2026,2,31),local(2026,3,30)]);
 eq(local(2028,0,31),'month',3,[local(2028,0,31),local(2028,1,29),local(2028,2,31)]);
 const start=local(2026,2,7,2,30);
 eq(start,'day',3,[start,local(2026,2,8,2,30),local(2026,2,9,2,30)]);
 const monthly={start:local(2026,0,31),repeatUnit:'month',repeatEvery:2};
 assert.deepEqual(eventSeries(monthly,local(2026,5,1),local(2026,9,1)),[local(2026,6,31),local(2026,8,30)]);
 const hourly=local(2026,10,1,0,40);
 const rows=eventSeries({start:hourly,repeatUnit:'hour',repeatEvery:1,count:4},hourly,hourly+4*3600000);
 assert.deepEqual(rows.slice(1).map((v,i)=>v-rows[i]),[3600000,3600000,3600000]);
 `;
 execFileSync(process.execPath,['-e',fn,require.resolve('../v5-planner.js')],{env:{...process.env,TZ:'America/Chicago'}});
});
