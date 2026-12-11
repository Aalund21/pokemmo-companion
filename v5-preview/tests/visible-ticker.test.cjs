'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{create,countdownEdges}=require('../v5-visible-ticker.js');
function fake(){
 let time=0,id=0,wakes=0;const timers=new Map(),errors=[];
 const ticker=create({now:()=>time,set:(fn,delay)=>{timers.set(++id,{fn,time:time+delay});return id},clear:id=>timers.delete(id),onError:e=>errors.push(e)});
 function advance(until){
  for(;;){const next=[...timers].sort((x,y)=>x[1].time-y[1].time)[0];if(!next||next[1].time>until)break;
   time=next[1].time;timers.delete(next[0]);wakes++;next[1].fn();
  }
  time=until;
 }
 return {ticker,advance,timers,errors,wakes:()=>wakes};
}
test('one timer replaces overlapping display and alert cadences; hidden time has zero wakes',()=>{
 const f=fake(),by={display:[],alerts:[],feed:[]};
 for(let i=0;i<4;i++)f.ticker.add(1000,t=>by.display.push(t));
 f.ticker.add(15000,t=>by.alerts.push(t));f.ticker.add(120000,t=>by.feed.push(t));
 a.equal(f.timers.size,1);f.advance(15000);a.equal(f.wakes(),15);a.equal(by.display.length,60);a.deepEqual(by.alerts,[15000]);
 f.ticker.setVisible(false);a.equal(f.timers.size,0);f.advance(150000);a.equal(f.wakes(),15);a.deepEqual(by.feed,[]);
 f.ticker.setVisible(true);a.equal(f.timers.size,1);a.deepEqual(by.feed,[150000]);a.deepEqual(by.alerts,[15000,150000]);a.equal(by.display.length,64);
 f.advance(151000);a.equal(by.display.length,68);a.deepEqual(by.alerts,[15000,150000]);
});
test('failing or removed callbacks cannot break another timer',()=>{
 const f=fake(),seen=[];
 const remove=f.ticker.add(1000,()=>{throw Error('synthetic')});f.ticker.add(1000,t=>seen.push(t));
 f.advance(1000);remove();f.advance(2000);
 a.deepEqual(seen,[1000,2000]);a.equal(f.errors.length,1);
});
test('countdown refresh sees only real deadline crossings and can defer without repeating',()=>{
 const c=countdownEdges(),expired={dataset:{countdown:'1000'}},soon={dataset:{countdown:'2000'}},later={dataset:{countdown:'4500'}};
 const all=[expired,soon,later];
 a.equal(c.observe(all,1500,false),false);
 a.equal(c.observe(all,1800,true),false);
 a.equal(c.observe(all,2000,true),true);
 a.equal(c.observe(all,2200,true),true,'queued if form interaction blocks refresh');
 c.clear();a.equal(c.observe(all,3000,true),false);
 a.equal(c.observe(all,4500,true),true);
 a.equal(c.observe(all,4600,false),false);
 a.equal(c.observe(all,6000,true),false);
});
test('independently loaded modules still wake together',()=>{
 const f=fake(),seen=[];
 f.ticker.add(1000,t=>seen.push(['first',t]));
 f.advance(410);
 f.ticker.add(1000,t=>seen.push(['late',t]));
 f.advance(1000);
 a.deepEqual(seen,[['first',1000],['late',1000]]);
 a.equal(f.wakes(),1);
});
