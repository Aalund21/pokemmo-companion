const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../v5-route-reward-ui.js','utf8'),ui=fs.readFileSync(__dirname+'/../v5-route-library-ui.js','utf8'),html=fs.readFileSync(__dirname+'/../index.html','utf8');
test('reward factory loads before route library, and battle link registration stays at its original lifecycle point',()=>{
 assert.ok(html.indexOf('src="v5-route-reward-ui.js"')>=0&&html.indexOf('src="v5-route-reward-ui.js"')<html.indexOf('src="v5-route-library-ui.js"'));
 const listeners=[],factory=vm.runInNewContext(source+'\nV5RouteRewardUI',{document:{addEventListener:(kind,fn)=>listeners.push([kind,fn])}});
 const api=factory({A:{},rs:[],checks:()=>({}),prefs:()=>({})});
 assert.equal(listeners.length,4);api.registerBattleRewardLinks();assert.equal(listeners.length,5);assert.ok(listeners.every(([kind,fn])=>kind==='click'&&typeof fn==='function'));
 assert.ok(ui.indexOf('}=V5RouteRewardUI(')<ui.indexOf('function otherFixedInteractionRefs('));assert.ok(ui.indexOf('registerBattleRewardLinks();')>ui.indexOf('function areaCollectPanel('));assert.ok(ui.indexOf('registerBattleRewardLinks();')<ui.indexOf('function referenceItemPanel('));
 assert.match(ui,/const \{npcRouteButton,[^}]+\}=V5RouteRewardUI\(/);
 for(const name of ['npcRouteButton','npcPrerequisitePanel','npcRewardUsePanel','pokemonRewardRequestPanel','collectibleMilestonePanel','battleRewardPanel','nonbattleNPCPanel','trainerRewardPanel','ownedRequestCandidatePanel'])assert.equal(typeof api[name],'function');
});
