'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-public-abilities.js');
test('every base species has an ordinary reference, and sourced live slot exceptions are not stale national data',()=>{
 const expected={"109":["Levitate","Reactive Gas","Stench"],"110":["Levitate","Reactive Gas","Stench"],"275":["Chlorophyll","Wind Rider","Pickpocket"],"393":["Torrent","Competitive"],"394":["Torrent","Competitive"],"395":["Torrent","Competitive"],"459":["Snow Warning","Hail Warning","Soundproof"],"460":["Snow Warning","Hail Warning","Soundproof"],"613":["Snow Cloak","Snow Plow","Rattled"],"614":["Snow Cloak","Snow Plow","Swift Swim"]};
 for(const [id,names] of Object.entries(expected)){
  const entry=D.get(Number(id));
  a.deepEqual(entry.rows.map(r=>r.name),names);
  a.deepEqual(entry.rows.map(r=>r.slot),names.map((_,i)=>i===names.length-1?'hidden':'ordinary'));
  a.ok(entry.rows.every(r=>r.slotSource==='community'));
  a.match(entry.speciesURL,/^https:\/\/(forums\.pokemmo\.com|mmobreeder\.com)\//);
 }
 const base=Array.from({length:649},(_,i)=>D.get(i+1));
 a.ok(base.every(e=>e.rows.some(r=>r.slot==='ordinary')));
 a.equal(base.filter(e=>e.rows.some(r=>r.slot==='hidden')).length,575);
 a.equal(base.filter(e=>e.rows.some(r=>r.slot==='unknown')).length,0);
 a.equal(D.get(650),null);
});

test('every publicly listed hidden ability has a local effect summary',()=>{
 for(let id=1;id<=649;id++)for(const row of D.get(id).rows)
  if(row.slot==='hidden')a.ok(D.effect(row.name),id+': '+row.name);
 a.match(D.effect('Analytic'),/30%.*moves last/);
 a.equal(D.effect('Lightning Rod'),D.effect('Lightningrod'));
 a.equal(D.effect('constructor'),null);
 a.equal(D.effect('An Unlisted Ability'),null);
});
