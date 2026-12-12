'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),F=require('../v5-rock-farm.js'),L=require('../v5-rock-ledger.js'),T=require('../v5-tile-path.js');
const maps=[{id:'a',region:'Unova',tileGrid:{...T.create(2,2),revision:'r1'}},{id:'b',region:'Unova',tileGrid:{...T.create(2,2),revision:'r2'}}],timing={stepSeconds:1,actionSeconds:15,transitionSeconds:3};
const circuit=()=>F.saveCircuit(maps,{id:'c',name:'Test',zoneIds:['a','b'],timing,includeExpected:true},1000);
const bad=fn=>{let threw=false;try{fn()}catch{threw=true}assert.ok(threw)};
function session(id,seconds,qty,circuitId='c'){let s=L.start(id,['a','b'],1000,circuitId);s=L.event(s,{id:id+'-e',zone:'a',outcome:'encounter',species:'Geodude',item:'Fossil',quantity:qty,confirmed:true},2000);return L.end(s,1000+seconds*1000)}
const sale=(id,quantity,amount)=>({id,item:'Fossil',quantity,amount,confirmed:true});
test('saved settings preserve zones and durations, not old path or cooldown',()=>{const c=circuit();assert.equal(c.zoneIds.join(','),'a,b');assert.equal(c.timing.actionSeconds,15);assert.equal(c.includeExpected,true);assert.equal(c.path,undefined);assert.equal(F.circuitStatus(c,maps),'current')});
test('stale map and missing map require review',()=>{const c=circuit();assert.equal(F.circuitStatus(c,maps.slice(0,1)),'review');assert.equal(F.circuitStatus(c,[maps[0],{...maps[1],tileGrid:{...maps[1].tileGrid,revision:'new'}}]),'review')});
test('cross-region saved preset rejected',()=>bad(()=>F.saveCircuit([maps[0],{...maps[1],region:'Kanto'}],{id:'c',name:'Test',zoneIds:['a','b'],timing})));
test('invalid time assumptions rejected',()=>bad(()=>F.saveCircuit(maps,{id:'c',name:'Test',zoneIds:['a'],timing:{...timing,stepSeconds:0}})));
test('later sale changes realized net but not farming duration',()=>{const s=session('s',3600,2),q=L.recordSale([s],'s',sale('t',1,100),4000000)[0],r=L.summary(q);assert.equal(r.profit,100);assert.equal(r.profitPerHour,100);assert.equal(r.loot[0].unsold,1);assert.equal(q.endedAt,s.endedAt)});
test('later sale cannot exceed original unsold loot',()=>bad(()=>L.recordSale([session('s',10,1)],'s',sale('t',2,100),20000)));
test('transaction identity cannot be reused across sessions',()=>{const x=L.recordSale([session('s',10,1),session('u',10,1)],'s',sale('t',1,100),20000);bad(()=>L.recordSale(x,'u',sale('t',1,100),20000))});
test('historical profit rate weighted by actual duration',()=>{let ss=[session('s',3600,1),session('u',1800,1)];ss=L.recordSale(ss,'s',sale('t',1,300),4000000);ss=L.recordSale(ss,'u',sale('v',1,600),4000000);const q=L.compare(ss)[0];assert.equal(q.sessions,2);assert.equal(q.profit,900);assert.equal(q.profitPerHour,600)});
test('different named circuits remain separate even with same zones',()=>assert.equal(L.compare([session('s',10,1,'c'),session('u',10,1,'d')]).length,2));
test('active session excluded from historical comparison',()=>assert.equal(L.compare([L.start('s',['a'],1000)]).length,0));
test('closed session rejects later expense or smash',()=>{const s=session('s',10,1);bad(()=>L.money(s,{id:'x',kind:'expense',item:'Repel',amount:1,confirmed:true},20000));bad(()=>L.event(s,{id:'x',zone:'a',outcome:'none',confirmed:true},20000))});
