const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const file = path.join(__dirname, '../v5-seasonal-calendar.js');
const reference = require(file);
const {history, forMonth, render} = reference;
const esc = v => String(v).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const link = (url,label) => '<a href="'+esc(url)+'">'+esc(label)+'</a>';
const helpers = {esc,link};
const visibleMonth = (year,month) => render(year, month, helpers).split('<details>')[0];

test('all 14 indexed seasonal editions have an official source and coherent windows', () => {
  const buckets = {};
  for (const e of history) {
    const family = e.name.replace(/ \d{4}$/,'');
    buckets[family] = (buckets[family]||0)+1;
    assert.match(e.source,/^\d+-changelog-/);
    assert.match(e.start,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(e.end,/^\d{4}-\d{2}-\d{2}$/);
    assert.ok(e.start <= e.end);
    if(e.claimEnd) assert.ok(e.claimEnd>e.end);
    assert.ok(e.guide && e.activities);
  }
  assert.deepEqual(buckets,{Halloween:5,'Lunar New Year':4,Christmas:4,'10th Anniversary':1});
  assert.match(visibleMonth(2026,2), /March 6, 2026/);
  assert.match(visibleMonth(2022,6), /July 8, 2022 at 00:00 UTC/);
  assert.match(visibleMonth(2023,1), /Finish only.*February 7, 2023 at 00:00 UTC/);
  assert.match(visibleMonth(2024,10), /November 14, 2024 at 23:59 UTC.*Claim only.*November 17, 2024 at 23:59 UTC/);
});

test('month selection crosses New Year and keeps a hypothetical published later claim distinct', () => {
  assert.match(visibleMonth(2025,11), /Christmas 2025/);
  assert.match(visibleMonth(2026,0), /Christmas 2025/);
  assert.doesNotMatch(visibleMonth(2026,1), /Christmas 2025|Halloween 2026/);
  for(const [year, month] of [[2026,-1],[2026,12],[2026,1.8],[Infinity,0],[2027,11]]) assert.deepEqual(forMonth(year,month),[]);
  const e = {start:'2025-11-15', end:'2025-11-30', claimEnd:'2025-12-03'};
  assert.equal(forMonth(2025,10,[e])[0].phase,'earning');
  assert.equal(forMonth(2025,11,[e])[0].phase,'claim-only');
  assert.deepEqual(forMonth(2026,0,[e]),[]);
});

test('the unannounced watch is an editorial list, never a scheduled action', () => {
  const watch = render(2026,11,helpers).split('<h3>Upcoming / watch</h3>')[1];
  assert.match(watch,/No next editions with confirmed dates/);
  assert.match(watch,/Christmas.*Lunar New Year.*Halloween/);
  assert.doesNotMatch(watch,/\b2027\b|<button|<form|data-vact|\.ics/);
});

test('the browser loader appends to an existing Calendar wrapper without changing state or scheduling',()=>{
  const ui=Object.freeze({year:2026,month:10}), calls=[];
  const state=Object.freeze({ui,tasks:Object.freeze(['existing'])});
  const renderers={Calendar(...args){ calls.push(args); return 'old schedule + other calendar wrapper'; }};
  vm.runInNewContext(fs.readFileSync(file,'utf8'), {renderers,V:()=>state,card:(title,body)=>title+body,esc,L:link,btn:(act,name,target)=>act+name+target});
  assert.match(renderers.Calendar(123),/^old schedule \+ other calendar wrapperSeasonal events/);
  assert.match(renderers.Calendar(),/goOpen Raid referenceWorld\|Raid reference/);
  assert.deepEqual(calls,[[123],[]]);
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const loader='<script src="v5-seasonal-calendar.js"></script>';
  assert.equal(html.split(loader).length,2);
  assert.ok(html.indexOf(loader)>html.indexOf('const renderers='));
  assert.ok(html.indexOf(loader)<html.indexOf('<script>restoreProfile()'));
});
