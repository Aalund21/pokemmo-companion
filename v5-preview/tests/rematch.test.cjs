const test=require('node:test'),assert=require('node:assert/strict'),r=require('../v5-rematch.js');
const H=3600000,start=100*H,trainer={id:'npc:one',region:'Unova'},gym={id:'gym:Unova:1',region:'Unova'},others=['npc:two','npc:three','npc:four','npc:five','gym:Kanto:0'],ids=[trainer.id,gym.id,...others,'gym:Unova:0','e4:Unova','frontier','gym','trainer'];
const log=(a,n=5)=>({[a.id]:{last:start},...Object.fromEntries(others.slice(0,n).map((id,i)=>[id,{last:start+(i+1)*60000}]))});
test('six hours and five other eligible wins both required',()=>{assert.equal(r.evaluate(trainer,log(trainer),ids,{},start+6*H-1).ready,false);assert.equal(r.evaluate(trainer,log(trainer,4),ids,{},start+6*H).gate,1);assert.equal(r.evaluate(trainer,log(trainer),ids,{},start+6*H).ready,true)});
test('gym needs regional Elite Four and 18 hours',()=>{assert.equal(r.evaluate(gym,log(gym),ids,{},start+18*H).locked,true);assert.equal(r.evaluate(gym,log(gym),ids,{Kanto:true},start+18*H).ready,false);assert.equal(r.evaluate(gym,log(gym),ids,{Unova:true},start+18*H-1).ready,false);assert.equal(r.evaluate(gym,log(gym),ids,{Unova:true},start+18*H).ready,true)});
test('ignore composite, other activities, duplicate IDs, and future wins',()=>{let l=log(trainer,2);for(const id of ['gym:Unova:0','e4:Unova','frontier','gym','trainer'])l[id]={last:start+H};l[others[2]]={last:start+7*H};assert.equal(r.evaluate(trainer,l,[...ids,others[0]],{},start+6*H).gate,3)});
test('manual override cannot shorten official cooldown; unlogged is unknown',()=>{let l=log(trainer);l[trainer.id].override=start+H;assert.equal(r.evaluate(trainer,l,ids,{},start+H).ready,false);assert.equal(r.evaluate(trainer,{},ids,{},start+6*H).gate,null);assert.equal(r.evaluate(trainer,{},ids,{},start+6*H).ready,false)});
test('three Striaton opponents are independent',()=>{for(const id of ['gym:Unova:striaton-cilan','gym:Unova:striaton-chili','gym:Unova:striaton-cress'])assert.equal(r.kind(id),'gym');assert.equal(r.kind('gym:Unova:0'),null)});

test('source trainer registration requires confirmation workflow and prevents duplicate or ambiguous records',()=>{
 const route={id:'r',region:'Hoenn',name:'Route 104',source:{url:'https://example.com'}},trainer={id:'npc:hoenn:route-104:cindy',name:'Lady Cindy',rematchListed:true,listedReward:476};
 let p=r.registration(route,trainer,[]);assert.equal(p.status,'Not registered');assert.equal(p.activity.id,trainer.id);assert.equal(p.activity.hours,6);assert.equal(p.activity.last,undefined);assert.equal(p.activity.reward,undefined);assert.equal(p.activity.routeCheckpoint,JSON.stringify(['r','trainers',trainer.id]));
 assert.equal(r.evaluate(p.activity,{},[p.activity.id],{},start).ready,false);
 assert.equal(r.registration(route,trainer,[p.activity]).status,'Registered');assert.equal(r.registration(route,trainer,[{...p.activity,id:'npc:custom:old'}]).status,'Possible existing record');
 assert.equal(r.registration(route,trainer,[{...p.activity,id:'npc:custom:old',location:'Unknown'}]).status,'Review same-name records');
 assert.equal(r.registration(route,trainer,[{...p.activity,region:'Kanto',id:'npc:custom:old'}]).status,'Not registered');
 assert.throws(()=>r.registration(route,{...trainer,rematchListed:false},[]));
});
