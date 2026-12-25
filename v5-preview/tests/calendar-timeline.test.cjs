const test=require('node:test'),a=require('node:assert/strict');
const C=require('../v5-calendar-timeline.js'),{history}=require('../v5-seasonal-calendar.js');
test('calendar periods handle date entry, leap months, and month-boundary navigation',()=>{
 a.equal(C.read('2026-02-29'),null);a.equal(C.civil(C.read('2024-02-29')),'2024-02-29');
 a.equal(C.shift('2027-01-31','month',1),'2027-02-28');
 a.equal(C.shift('2026-12-31','day',1),'2027-01-01');
 a.equal(C.shift('2026-12-31','week',1),'2027-01-07');
 const month=C.period('month','2024-02-29');a.equal(month.days,29);
 const week=C.period('week','2026-12-31');a.equal(C.civil(new Date(week.start)),'2026-12-27');
 a.equal(C.civil(new Date(week.end)),'2027-01-03');
 a.equal(C.position(week,week.boundaries[5]),5*122);
});
test('DST week uses local calendar days and day timeline uses real elapsed time',()=>{
 const old=process.env.TZ;process.env.TZ='America/Chicago';try{
  const day=C.period('day','2026-03-08'),week=C.period('week','2026-03-08');
  a.equal(day.end-day.start,23*3600000);
  a.equal(C.position(week,+C.read('2026-03-09')),122);
  a.equal(C.position(week,+C.read('2026-03-10')),244);
  const fall=C.period('day','2026-11-01');
  a.equal(fall.end-fall.start,25*3600000);
 }finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old;}
});
test('only real overlaps are shown; grouped resets and date spans are laid out without overlap',()=>{
 const p=C.period('month','2026-12-10'),a1=p.start+600,past=p.start-7200000;
 const rows=C.collect(p,[{name:'Old point',kind:'personal',at:past},{name:'Crossing',kind:'seasonal',at:past,until:p.start+300},
  {name:'First',kind:'reset',at:a1,grouped:true},{name:'Second',kind:'reset',at:a1,grouped:true},
  {name:'Late',kind:'reset',at:p.end-600,grouped:true},{name:'Outside',kind:'reset',at:p.end,grouped:true}]);
 a.deepEqual(rows.map(x=>x.name),['Crossing','First','Late']);a.equal(rows[1].entries.length,2);
 const shown=C.place(p,rows);a.equal(shown.height,2);a.equal(shown.items[0].position.x,0);
 a.equal(shown.items[1].position.span,0);
 a.equal(shown.items[2].position.x+shown.items[2].position.width,p.width);
 a.ok(shown.items.every(x=>x.position.width>0&&x.position.x>=0&&x.position.x+x.position.width<=p.width));
});
test('archived seasonal dates retain official links and do not extend gameplay into a claim-only window',()=>{
 const rows=C.seasonal(history);
 a.equal(rows.filter(e=>e.phase==='Event window').length,history.length);
 a.equal(rows.filter(e=>e.phase==='Claim only').length,history.filter(e=>e.claimEnd).length);
 const [main,claim]=rows.filter(e=>e.name.startsWith('Halloween 2026'));
 a.equal(main.until,Date.parse('2026-11-13T23:59:00Z'));
 a.equal(claim.at,main.until);a.equal(claim.until,Date.parse('2026-11-16T23:59:00Z'));
 a.match(main.links[0][0],/forums\.pokemmo\.com\/.*201445/);
});

test('week can show adjacent intervals on the same lane across a month boundary',()=>{
 const p=C.period('week','2026-12-02'),between=+C.read('2026-12-01');
 const list=C.collect(p,[{kind:'seasonal',name:'First event',at:p.start,until:between},{kind:'seasonal',name:'Next event',at:between,until:p.end}]);
 const layout=C.place(p,list,154,0);
 a.equal(layout.height,1);
 a.equal(layout.items[0].position.x+layout.items[0].position.width,layout.items[1].position.x);
});

test('mounted calendar time marker tracks elapsed time without replacing its node',()=>{
 const fs=require('node:fs'),path=require('node:path'),source=fs.readFileSync(path.join(__dirname,'../v5-calendar-timeline-ui.js'),'utf8');
 const start=source.indexOf('function updateNowMarker('),end=source.indexOf('V5VisibleTicker.add(15000,now=>',start);
 a.ok(start>=0&&end>start);
 const offset=(p,x)=>(100*x/p.width).toFixed(6)+'%';
 const update=new Function('C','axisOffset',source.slice(start,end)+';return updateNowMarker')(C,offset);
 for(const mode of ['day','week','month']){
  const p=C.period(mode,'2026-12-11'),el={hidden:false,style:{left:''}};
  for(const [now,hidden] of [[p.start-1,true],[p.start,false],[p.start+3600000,false],[p.end-1,false],[p.end,true]]){
   update(el,p,now);a.equal(el.hidden,hidden);
   if(!hidden)a.equal(el.style.left,offset(p,C.position(p,now)));
  }
  a.doesNotThrow(()=>update(null,p,p.start));
 }
});

test('one calendar draw reuses time and date formatters without sharing locale state across draws',()=>{
 const at=Date.parse('2026-11-01T06:30:00Z'),next=at+3600000,builds=[];
 const clock={hour:'numeric',minute:'2-digit',hour12:true};
 const day={weekday:'long',month:'long',day:'numeric'};
 const first=C.formatScope(options=>{
  builds.push(options);return new Intl.DateTimeFormat('en-US',{...options,timeZone:'America/Chicago'});
 });
 for(const date of [at,next]){
  a.equal(first('clock',date),new Intl.DateTimeFormat('en-US',{...clock,timeZone:'America/Chicago'}).format(date));
  a.equal(first('dayLabel',date),new Intl.DateTimeFormat('en-US',{...day,timeZone:'America/Chicago'}).format(date));
 }
 a.deepEqual(builds,[clock,day]);
 const second=C.formatScope(options=>new Intl.DateTimeFormat('en-GB',{...options,timeZone:'UTC'}));
 a.equal(second('clock',next),new Intl.DateTimeFormat('en-GB',{...clock,timeZone:'UTC'}).format(next));
 a.notEqual(first('clock',next),second('clock',next));
});


test('confirmed Christmas window survives the New Year, without false exact UTC cutoff or historical clutter',()=>{
 const rows=C.seasonal(history),x=rows.find(e=>e.name==='Christmas 2026');
 a.equal(x.dateOnly,true);a.equal(x.until,+C.read('2027-01-09'));
 const claim=rows.find(e=>e.name==='Christmas 2026 · claim only');a.ok(claim);
 a.equal(claim.dateOnly,true);a.equal(claim.at,x.until);a.equal(claim.until,+C.read('2027-01-12'));
 const dec=+C.read('2026-12-25'),jan=+C.read('2027-01-02'),after=+C.read('2027-01-09');
 a.ok(C.currentSeasonal(rows,dec).includes(x));
 a.ok(C.currentSeasonal(rows,jan).includes(x));
 a.ok(!C.currentSeasonal(rows,after).includes(x));
 a.ok(C.currentSeasonal(rows,jan).includes(claim));
 a.ok(C.currentSeasonal(rows,after).includes(claim));
 a.ok(!C.currentSeasonal(rows,dec).some(e=>e.name==='Christmas 2025'));
 a.ok(C.collect(C.period('month','2027-01-02'),C.currentSeasonal(rows,jan)).includes(x));
});


test('date-only Christmas grace is separate from earning in Chicago and UTC',()=>{
 const old=process.env.TZ;
 try{for(const zone of ['America/Chicago','UTC']){
  process.env.TZ=zone;
  const rows=C.seasonal(history),main=rows.find(e=>e.name==='Christmas 2026'),claim=rows.find(e=>e.name==='Christmas 2026 · claim only');
  a.equal(claim.at,+C.read('2027-01-09'));a.equal(claim.until,+C.read('2027-01-12'));a.equal(main.until,claim.at);
  for(const date of ['2027-01-09','2027-01-10','2027-01-11']){
   const p=C.period('day',date),now=p.start+12*3600000,daily=C.collect(p,C.currentSeasonal(rows,now));
   a.ok(daily.includes(claim));a.ok(!daily.includes(main));
  }
  a.ok(!C.currentSeasonal(rows,+C.read('2027-01-12')).includes(claim));
  a.ok(!C.currentSeasonal(rows,+C.read('2027-01-12')).includes(main));
 }}finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old;}
});
