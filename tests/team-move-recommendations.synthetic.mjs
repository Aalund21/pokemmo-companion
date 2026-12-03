import { recommendMoveChanges } from '../v5-preview/team-move-recommendations.mjs';
function runMoveTests(recommend){
 const move=(id,type,extra={})=>({id,type,category:"physical",power:80,reviewed:true,available:true,...extra});
 const member={id:"test-water",types:["water"],typesReviewed:true,level:30,attack:80,specialAttack:120,moves:[move("water","water")]};
 const targets=[{id:"grass",types:["grass"],reviewed:true},{id:"rock",types:["rock"],reviewed:true},{id:"ghost",types:["ghost"],reviewed:true},{id:"unknown",types:["grass"],reviewed:false}];
 const candidate={memberId:member.id,move:move("ice","ice",{category:"special"}),cost:100,minLevel:20,learnabilityReviewed:true,progressionReviewed:true,available:true};
 const p={budget:200,levelCap:35};
 const r=(team=[member],opts=[candidate],policy=p)=>recommend(team,targets,opts,policy);
 const full={...member,moves:[move("water","water",{replacementReviewed:true,protected:true}),move("normal","normal",{replacementReviewed:true,protected:false}),move("ground","ground",{replacementReviewed:true,protected:false}),move("utility","normal",{category:"status",power:0,replacementReviewed:false})]};
 const tests=[
 ["adds free slot",()=>r().recommendations[0].replaces===null],
 ["new super coverage",()=>r().recommendations[0].newSuper.includes("grass")],
 ["role fit",()=>r().recommendations[0].roleFit===1],
 ["unknown target not credited",()=>!r().recommendations[0].improved.includes("unknown")],
 ["budget",()=>r([member],[candidate],{...p,budget:99}).recommendations.length===0],
 ["level cap",()=>r([member],[candidate],{...p,levelCap:29}).recommendations.length===0],
 ["learn level",()=>r([member],[{...candidate,minLevel:31}]).recommendations.length===0],
 ["learnset verified",()=>r([member],[{...candidate,learnabilityReviewed:false}]).recommendations.length===0],
 ["progression verified",()=>r([member],[{...candidate,progressionReviewed:false}]).recommendations.length===0],
 ["availability",()=>r([member],[{...candidate,available:false}]).recommendations.length===0],
 ["unreviewed move",()=>r([member],[{...candidate,move:{...candidate.move,reviewed:false}}]).recommendations.length===0],
 ["unknown type",()=>r([member],[{...candidate,move:{...candidate.move,type:"fairy"}}]).recommendations.length===0],
 ["status move",()=>r([member],[{...candidate,move:{...candidate.move,category:"status",power:0}}]).recommendations.length===0],
 ["existing move",()=>r([member],[{...candidate,move:member.moves[0]}]).blocked.duplicate===1],
 ["duplicate option",()=>r([member],[candidate,candidate]).recommendations.length===1],
 ["protected move never replaced",()=>r([full]).recommendations.every(x=>x.replaces!=="water"&&x.replaces!=="utility")],
 ["full protected",()=>r([{...full,moves:full.moves.map(m=>({...m,protected:true}))}]).blocked.protected===1],
 ["no improvement",()=>r([member],[{...candidate,move:move("water2","water")}]).blocked.noImprovement===1],
 ["no auto apply",()=>r().autoApply===false],
 ["input immutable",()=>member.moves.length===1&&full.moves.length===4],
 ["physical fit",()=>r([member],[{...candidate,move:{...candidate.move,category:"physical"}}]).recommendations[0].roleFit===80/120],
 ["unknown stats neutral",()=>r([{...member,attack:null}]).recommendations[0].roleFit===null]
 ];
 for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Move recommendations: '+runMoveTests(recommendMoveChanges)+' checks passed');
