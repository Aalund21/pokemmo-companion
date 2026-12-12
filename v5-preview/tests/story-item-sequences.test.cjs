const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const key=(r,i)=>JSON.stringify([r,'items',i]),j='sinnoh:jubilife-city';
const cases=[[j,'president-poketch',j,'coupon-1'],[j,'president-poketch',j,'coupon-2'],[j,'president-poketch',j,'coupon-3'],['hoenn:littleroot-town','rival-balls','hoenn:littleroot-town','birch-dex'],['hoenn:littleroot-town','mom-shoes','hoenn:littleroot-town','birch-dex'],['unova:nuvema-town','town-map','unova:nuvema-town','dex'],['johto:route-35','hp-up','johto:route-31','mail-rest'],['hoenn:route-116','repeat-ball','hoenn:rusturf-tunnel','goods']];
test('eight new links round-trip without altering canonical records',()=>{
 const before=JSON.stringify(rs);
 for(const [r,i,n,k] of cases){
  a.ok(R.npcRewardPrerequisites(rs,r,i).some(x=>x.key===key(n,k)));
  a.ok(R.npcRewardUses(rs,n,k).some(x=>x.key===key(r,i)));
 }a.equal(JSON.stringify(rs),before);
});
test('Pokétch group lists all three coupons independently',()=>{
 const checks={[key(j,'coupon-1')]:true},before=JSON.stringify(checks),rows=R.npcRewardPrerequisites(rs,j,'president-poketch',checks);
 a.equal(rows.length,3);a.equal(rows.filter(x=>x.marked).length,1);a.ok(rows.every(x=>x.group==='jubilife-coupons'));a.equal(JSON.stringify(checks),before);
});
test('missing or stale coupon suppresses entire group in both directions',()=>{
 const changed=rs.map(r=>r.id===j?{...r,items:r.items.filter(i=>i.id!=='coupon-3')}:r);
 a.deepEqual(R.npcRewardPrerequisites(changed,j,'president-poketch'),[]);
 a.deepEqual(R.npcRewardUses(changed,j,'coupon-1'),[]);
});
test('coupon summary and direct collectible navigation preserve actual checklist state',()=>{
 const ui=read('v5-route-library-ui.js'),start=ui.indexOf('function npcPrerequisitePanel(r,i)'),end=ui.indexOf('function areaQuickPanel(r)',start),r=rs.find(x=>x.id===j),calls=[];let listener;
 const panel=new Function('A','checks','esc','L','details','document','sub','rs','prefs','window',ui.slice(start,end)+';return npcPrerequisitePanel;')(R,()=>({[key(j,'coupon-1')]:true}),String,(u,t)=>t,()=>'',{addEventListener(_,fn){listener=fn}},'Route library',rs,()=>({id:j}),{v5OpenAreaCheckpoint:k=>calls.push(k)});
 const html=panel(r,{id:'president-poketch'});a.ok(html.includes('1 / 3 required items marked collected'));a.ok(html.includes('not proof of possession or redemption'));
 const click=v=>listener({target:{closest:s=>s==='[data-npc-prerequisite]'?{dataset:{npcPrerequisite:JSON.stringify(v)}}:null}});
 click([j,'president-poketch',key(j,'coupon-2')]);click([j,'president-poketch',key(j,'west-rod')]);a.deepEqual(calls,[key(j,'coupon-2')]);
});
