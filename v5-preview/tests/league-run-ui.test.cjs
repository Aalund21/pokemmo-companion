const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Team=require('../v5-team-tools.js'),Routes=require('../v5-route-tools.js');
const source=fs.readFileSync(__dirname+'/../v5-league-run-ui.js','utf8');
function fixture(){
 const listeners={click:[],submit:[]},profiles={a:{drafts:{},ui:{}},b:{drafts:{},ui:{}}},notices=[],changes=[];
 let profile='a',confirmed=true;
 const rs=[require('../routes/kanto-indigo-plateau.json'),require('../routes/unova-pokemon-league.json'),require('../routes/unova-n-s-castle.json')];
 const V=()=>profiles[profile],starter=()=>V().drafts.regionalStartersV5??={},ctx={V,V5TeamTools:Team,V5Rematch:{regionalUnlocks:()=>({Kanto:{unlocked:V().rematchRegions?.Kanto===true,source:'fixture'},Unova:{unlocked:false,source:'fixture'}})},regionData:[],p:()=>({checks:{}}),regions:['Kanto','Unova'],v5Data:()=>null,esc:String,L:(_,t)=>t,details:(t,b)=>t+b,grid:x=>x,select:(n,l)=>n+l,field:(n,l)=>n+l,alert:x=>notices.push(x),confirm:()=>confirmed,save:()=>changes.push('save'),rerender:()=>changes.push('render'),formData:e=>e.values};
 const factory=vm.runInNewContext(source+'\nV5LeagueRunUI',ctx);
 const api=factory({A:Routes,rs,regionalStarters:starter,regionalStarterForm:r=>'Starter '+r,on:(type,fn)=>listeners[type].push(fn)});
 const click=(name,value='1')=>{const dash=name.replace(/[A-Z]/g,x=>'-'+x.toLowerCase());for(const fn of listeners.click)fn({target:{closest:s=>s.includes('[data-'+dash+']')?{dataset:{[name]:value}}:null}})};
 const submit=(name,values)=>{let prevented=0;for(const fn of listeners.submit)fn({target:{dataset:{[name]:'1'},values},preventDefault:()=>prevented++});return prevented};
 const context=()=>{const f=V().drafts.leagueRunV5,q=Team.leagueStages(rs,f.region),stages=f.segment==='castle'?q.followup:q.stages,key=Team.leagueContextKey(f.region,f.segment,stages,Routes.regionalStarter(starter(),f.region));return {f,key,stages}};
 return {api,profiles,V,context,click,submit,notices,changes,listeners,confirm:x=>{confirmed=x},switchProfile:x=>{profile=x}};
}
test('league planner renders current profile and registers all 15 original listeners',()=>{
 const x=fixture();assert.equal(x.listeners.click.length+x.listeners.submit.length,15);const html=x.api.leaguePanel();assert.match(html,/Elite Four — consecutive battle run planner/);assert.match(html,/Lorelei/);assert.match(html,/Manual battle tracking/);assert.match(html,/Manual resource checkpoints/);assert.equal(x.submit('unrelated',{}),0);x.click('unrelated');assert.deepEqual(x.changes,[]);x.switchProfile('b');assert.match(x.api.leaguePanel(),/Starter Kanto/);assert.notEqual(x.profiles.a.drafts.leagueRunV5,x.profiles.b.drafts.leagueRunV5);
});
test('settings and supplies remain profile scoped and reject invalid counts',()=>{
 const x=fixture();x.api.leaguePanel();assert.equal(x.submit('leagueSettings',{region:'Unova',segment:'castle',partyOnly:true}),1);const {f,key}=x.context();assert.equal(f.region,'Unova');assert.equal(f.segment,'castle');assert.equal(f.partyOnly,true);assert.match(x.api.leaguePanel(),/Starter Unova/);x.submit('leagueSupply',{recovery:'items',s0:'3',s1:'',s2:'0',s3:'2'});assert.deepEqual(JSON.parse(JSON.stringify(f.supplies[key])),{recovery:'items',s0:3,s1:null,s2:0,s3:2});x.submit('leagueSupply',{recovery:'items',s0:'-1',s1:'',s2:'0',s3:'2'});assert.match(x.notices.at(-1),/actual item counts/);assert.equal(f.supplies[key].s0,3);x.switchProfile('b');assert.match(x.api.leaguePanel(),/Starter Kanto/);
});
test('wins require confirmation and sequence; reset clears active resources but retains checkpoint history',()=>{
 const x=fixture();x.api.leaguePanel();const {f,key,stages}=x.context();x.confirm(false);x.click('leagueWin',stages[0].id);assert.equal(f.attempts[key],undefined);x.confirm(true);x.click('leagueWin',stages[1].id);assert.match(x.notices.at(-1),/next battle/);x.submit('leagueSupply',{recovery:'items',s0:'4',s1:'1',s2:'2',s3:'0'});f.pp={[key]:{overrides:{move:3}}};f.hp={[key]:{current:{mon:10}}};f.checkpoints={[key]:[{historical:true}]};x.click('leagueWin',stages[0].id);assert.equal(f.attempts[key].won.length,1);assert.equal(f.supplies[key].s0,null);assert.equal(Object.keys(f.pp[key].overrides).length,0);assert.equal(Object.keys(f.hp[key].current).length,0);assert.equal(x.V().rematchRegions,undefined);x.click('leagueRestart');assert.equal(f.attempts[key].restarts,1);assert.equal(f.attempts[key].won.length,0);assert.equal(f.checkpoints[key][0].historical,true);
});
test('gym rematch unlock is separate from the planning attempt and requires explicit confirmation',()=>{
 const x=fixture();x.api.leaguePanel();const {f,key,stages}=x.context();
 x.click('leagueConfirmUnlock','Kanto');assert.equal(x.V().rematchRegions,undefined);
 for(const stage of stages)x.click('leagueWin',stage.id);
 assert.equal(f.attempts[key].complete,true);assert.equal(x.V().rematchRegions,undefined);assert.match(x.api.leaguePanel(),/Confirm regional Elite Four defeated/);x.confirm(false);x.click('leagueConfirmUnlock','Kanto');assert.equal(x.V().rematchRegions,undefined);x.confirm(true);x.click('leagueConfirmUnlock','Kanto');assert.equal(x.V().rematchRegions.Kanto,true);assert.equal(x.profiles.b.rematchRegions,undefined);
});
test('route library loads the league factory before consuming it, with no duplicate listeners',()=>{
 const html=fs.readFileSync(__dirname+'/../index.html','utf8'),ui=fs.readFileSync(__dirname+'/../v5-route-library-ui.js','utf8');assert.ok(html.indexOf('src="v5-league-run-ui.js"')>=0&&html.indexOf('src="v5-league-run-ui.js"')<html.indexOf('src="v5-route-library-ui.js"'));assert.match(ui,/const \{leaguePanel\}=V5LeagueRunUI/);assert.doesNotMatch(ui,/data-league-win|const leaguePrefs=/);
});
