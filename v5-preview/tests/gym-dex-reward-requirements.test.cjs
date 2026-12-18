const rewardFixture=require('./helpers/route-reward-fixture.cjs');
const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const html=read('index.html'),start=html.indexOf('const regionData='),end=html.indexOf('const walkthrough',start),regions=new Function(html.slice(start,end)+';return regionData;')();
const req=(r,i,checks={})=>R.collectibleMilestoneRequirements(rs,r,i,regions,checks);
test('36 exact gym and dex reward references across 31 areas preserve existing records',()=>{
 const before=JSON.stringify(rs),areas=new Set();let gym=0,dex=0;
 for(const r of rs)for(const i of r.items)for(const q of req(r.id,i.id)){areas.add(r.id);if(q.kind==='gym'){gym++;a.equal(q.marked,0);a.ok(q.milestones.every(m=>m.key.startsWith(r.region+':gym')))}else dex++;}
 a.equal(gym,26);a.equal(dex,10);a.equal(areas.size,31);a.equal(JSON.stringify(rs),before);
});
test('Hoenn Norman uses fifth badge and Elm requires all eight Johto badges',()=>{
 const checks={'Hoenn:gym4':true,'Johto:gym0':true,'Johto:gym7':true},before=JSON.stringify(checks);
 const surf=req('hoenn:petalburg-city','wally-surf',checks)[0];a.equal(surf.milestones[0].label,'Norman — Petalburg');a.equal(surf.marked,1);
 const elm=req('johto:new-bark-town','elm-master-ball',checks)[0];a.equal(elm.milestones.length,8);a.equal(elm.marked,2);
 a.equal(JSON.stringify(checks),before);
});
test('dex seen, owned, unspecified and completion requirements remain distinct',()=>{
 a.equal(req('unova:nuvema-town','hidden-power')[0].minimum,115);a.equal(req('unova:nuvema-town','hidden-power')[0].metric,'seen');
 a.equal(req('kanto:route-2','aide-flash')[0].metric,'owned');a.equal(req('kanto:route-10','everstone')[0].metric,'unspecified');
 a.equal(req('unova:driftveil-city','shell')[0].minimum,51);a.equal(req('sinnoh:sandgem-town','oak-national')[0].minimum,null);
});
test('changed source or duplicate area fails closed',()=>{
 const r=rs.find(x=>x.id==='hoenn:petalburg-city');
 a.deepEqual(R.collectibleMilestoneRequirements([...rs,r],r.id,'wally-surf',regions),[]);
 a.deepEqual(R.collectibleMilestoneRequirements(rs.map(x=>x===r?{...r,source:{url:'https://example.test'}}:x),r.id,'wally-surf',regions),[]);
});
test('panels show badge progress and dex threshold without national or OT substitutions',()=>{
 const calls=[];let listener;
 const panel=rewardFixture({A:R,rs:rs,regionData:regions,p:()=>({checks:{'Hoenn:gym4':true}}),esc:String,L:(u,t)=>t,document:{addEventListener(_,fn){listener=fn}},sub:'Route library',prefs:()=>({id:'hoenn:petalburg-city'}),go:(...x)=>calls.push(x),region:'Kanto'}).collectibleMilestonePanel;
 a.ok(panel(rs.find(r=>r.id==='hoenn:petalburg-city'),{id:'wally-surf'}).includes('1 / 1 required gym milestones marked complete'));
 a.ok(panel(rs.find(r=>r.id==='unova:nuvema-town'),{id:'hidden-power'}).includes('115 seen species'));
 a.ok(panel(rs.find(r=>r.id==='kanto:route-2'),{id:'aide-flash'}).includes('not substituted'));
 const click=v=>listener({target:{closest:s=>s==='[data-reward-gym-region]'?{dataset:{rewardGymRegion:v}}:null}});
 click('Kanto');click('Hoenn');a.deepEqual(calls,[['Adventure','Regions']]);
});
