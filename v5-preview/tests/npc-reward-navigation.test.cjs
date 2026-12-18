const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),W=require('../v5-wiki-navigation.js'),P=require('../v5-path-graph.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8');
const rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const ui=read('v5-route-library-ui.js'),start=ui.indexOf('function collectibleTravelDraft('),end=ui.indexOf("document.addEventListener('click',e=>{if(!e.target.closest('[data-library-item-clear]'))",start);
const key=(r,i)=>JSON.stringify([r,'items',i]);
function harness(area='kanto:vermilion-city',focusItemKey=null,routes=rs){
 const prefs={id:area,focusItemKey},profile={drafts:{pathGraphV5:{manual:[{source:'private synthetic'}],includeManual:false,from:'old',to:'old',unlocked:['Surf'],zones:['old-zone']},storyGateReviewV5:{run:'untouched'}}},calls=[];let listener;
 const plan=new Function('A','V5WikiNavigation','V5PathGraph','rs','prefs','checks','V','save','go','document','sub',ui.slice(start,end)+';return collectibleTravelDraft;')(R,W,P,routes,()=>prefs,()=>({}),()=>profile,()=>calls.push('save'),(...x)=>calls.push(x),{addEventListener(_,fn){listener=fn}},'Route library');
 const click=v=>listener({target:{closest:s=>s==='[data-npc-reward-route]'?{dataset:{npcRewardRoute:JSON.stringify(v)}}:null}});
 return {plan,prefs,profile,calls,click};
}
test('linked reward opens strict destination with actual starting area unset',()=>{
 const h=harness(),old=h.profile.drafts.pathGraphV5,before=JSON.stringify(old);
 h.click(['kanto:vermilion-city','bike-voucher',key('kanto:cerulean-city','bicycle')]);
 const f=h.profile.drafts.pathGraphV5;
 a.equal(f.from,'');a.equal(f.to,P.key('Kanto','Cerulean City'));a.deepEqual(f.wikiDestination,{id:'kanto:cerulean-city',floor:'',kind:'collectible'});
 a.deepEqual(f.manual,old.manual);a.equal(f.includeManual,false);a.deepEqual(f.unlocked,[]);a.deepEqual(f.zones,[]);a.equal(JSON.stringify(old),before);a.deepEqual(h.profile.drafts.storyGateReviewV5,{run:'untouched'});
 a.deepEqual(h.calls,['save',['Adventure','Map connections']]);
});
test('forward prerequisite and directly selected item can both be routed',()=>{
 const area='kanto:cerulean-city',id='bicycle',h=harness(area,key(area,id));
 h.click([area,id,key('kanto:vermilion-city','bike-voucher')]);a.equal(h.profile.drafts.pathGraphV5.wikiDestination.id,'kanto:vermilion-city');
 h.click([area,id,key(area,id)]);a.equal(h.profile.drafts.pathGraphV5.wikiDestination.id,area);
});
test('unrelated, stale and ambiguous destinations do not mutate planner',()=>{
 const h=harness(),area='kanto:vermilion-city',id='bike-voucher',before=JSON.stringify(h.profile);
 h.click([area,id,key('kanto:cerulean-city','unknown')]);h.click([area,id,key(area,id)]);h.click(['kanto:cerulean-city','bicycle',key(area,id)]);
 h.click([area,'bad',key('kanto:cerulean-city','bicycle')]);a.equal(JSON.stringify(h.profile),before);a.deepEqual(h.calls,[]);
 const duplicate=rs.find(r=>r.id==='kanto:cerulean-city'),d=harness(area,null,[...rs,duplicate]);d.click([area,id,key('kanto:cerulean-city','bicycle')]);a.deepEqual(d.calls,[]);
});
test('all existing reward links carry valid exact navigation targets',()=>{
 let n=0;
 for(const r of rs)for(const i of r.items){
  for(const x of R.npcRewardUses(rs,r.id,i.id)){
   const h=harness(r.id),d=h.plan([r.id,i.id,x.key],r,{});a.ok(d);a.equal(d.wikiDestination.id,x.areaId);a.equal(d.from,'');n++;
  }
 }a.equal(n,19);
});
test('route and atlas preserve collectible context and keep strict routing controls',()=>{
 const graph=read('v5-path-graph-ui.js'),atlas=read('v5-atlas-ui.js');
 a.ok(graph.includes("f.wikiDestination.kind==='collectible'"));a.ok(graph.includes('if(destination)ctx.strict=true'));a.ok(graph.includes('Choose current area'));
 a.ok(atlas.includes("u.wikiDestination.kind==='collectible'"));a.ok(atlas.includes('Return to collectible reference'));
 a.ok(read('v5-route-reward-ui.js').includes('npcRouteButton(r,i,x.key)'));a.ok(ui.includes('data-npc-reward-route'));
});
