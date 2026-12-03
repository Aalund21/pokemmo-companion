import { makeTeamCoverage } from '../v5-preview/team-coverage-reference.mjs';
function coverageTests(factory){
 const {types,multiplier:m,analyze:a,suggest:s}=factory();
 const move=(id,type,extra={})=>({id,type,reviewed:true,available:true,category:"physical",power:80,...extra});
 const mon=(id,types,moves,extra={})=>({id,types,typesReviewed:true,moves,availabilityReviewed:true,available:true,level:20,cost:100,...extra});
 const team=[mon("water-flying",["water","flying"],[move("water","water"),move("normal","normal")])];
 const targets=[{id:"grass",types:["grass"],reviewed:true},{id:"ghost",types:["ghost"],reviewed:true},{id:"rock-ground",types:["rock","ground"],reviewed:true},{id:"unknown",types:["grass"],reviewed:false}];
 const c=mon("ground",["ground"],[move("ice","ice"),move("dark","dark")]);
 const tests=[
 ["17 types",()=>types.length===17&&!types.includes("fairy")],
 ["steel dark",()=>m("dark",["steel"])===.5],
 ["steel ghost",()=>m("ghost",["steel"])===.5],
 ["dual x4",()=>m("water",["rock","ground"])===4],
 ["dual x.25",()=>m("fire",["water","dragon"])===.25],
 ["immunity overrides weakness",()=>m("electric",["ground","water"])===0],
 ["mixed neutral",()=>m("fire",["water","grass"])===1],
 ["unknown type",()=>m("fairy",["dragon"])===null],
 ["duplicate type invalid",()=>m("fire",["grass","grass"])===null],
 ["known targets",()=>a(team,targets).counts.super===1],
 ["unknown excluded",()=>a(team,targets).counts.unknown===1],
 ["actual moves not typing",()=>a(team,targets).offense[0].best===1],
 ["defense weakness",()=>a(team,targets).defense.find(x=>x.attack==="electric").uncovered],
 ["candidate covers grass ghost",()=>s(team,targets,[c],{levelCap:25,budget:200})[0].superGain===2],
 ["candidate repairs electric",()=>s(team,targets,[c],{levelCap:25,budget:200})[0].repaired.includes("electric")],
 ["net defensive tradeoffs",()=>{const x=s(team,targets,[c],{levelCap:25,budget:200})[0];return x.defenseGain===x.repaired.length-x.introduced.length;}],
 ["budget gate",()=>s(team,targets,[c],{levelCap:25,budget:99}).length===0],
 ["level gate",()=>s(team,targets,[c],{levelCap:19,budget:200}).length===0],
 ["availability gate",()=>s(team,targets,[{...c,available:false}],{levelCap:25,budget:200}).length===0],
 ["unknown move gate",()=>s(team,targets,[{...c,moves:[move("ice","ice",{reviewed:false})]}],{levelCap:25,budget:200}).length===0],
 ["status excluded",()=>a([mon("x",["grass"],[move("status","grass",{category:"status",power:0})])],targets).counts.unknown===4],
 ["unavailable move excluded",()=>a([mon("x",["grass"],[move("x","grass",{available:false})])],targets).excludedMoves===1],
 ["no attack is unknown not immune",()=>a([],targets).counts.unknown===4],
 ["replace supported",()=>s(team,targets,[c],{levelCap:25,budget:200,replaceId:team[0].id})[0].lostCoverage.includes("rock-ground")===false], // Ice still hits Rock/Ground super effectively.
 ["replacement loss explicit",()=>s(team,targets,[mon("plain",["normal"],[move("plain","normal")])],{levelCap:25,budget:200,replaceId:team[0].id})[0].lostCoverage.includes("rock-ground")],
 ["all chart entries valid",()=>types.every(x=>types.every(y=>[0,.5,1,2].includes(m(x,[y]))))]
 ];
 for(const [n,check] of tests)if(!check())throw Error(n);return tests.length;
}
console.log('Coverage: '+coverageTests(makeTeamCoverage)+' checks passed');
