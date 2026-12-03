/* Offline trainer variant review; no inferred scaling formula, no game access. */
const V5TrainerVariants=(function trainerVariants(){
"use strict";
const regions=["Kanto","Johto","Hoenn","Sinnoh","Unova"];
const kinds=["initial","trainer-rematch","gym-rematch","league-rematch","unknown"];
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const nonempty=v=>typeof v==="string"&&v.trim().length>0&&v.length<=200;
function context(input){
 if(!input||!nonempty(input.trainerId)||!regions.includes(input.region)||!kinds.includes(input.kind)||!nonempty(input.gameVersion))throw Error("Invalid trainer, region, stage or game version");
 const badgeCount=input.badgeCount??null,leagueCleared=input.leagueCleared??null,partyMaxLevel=input.partyMaxLevel??null,leagueTier=input.leagueTier??null,starter=input.starter??null,teamVariant=input.teamVariant??null;
 if(badgeCount!==null&&!integer(badgeCount,0,8)||leagueCleared!==null&&typeof leagueCleared!=="boolean"||partyMaxLevel!==null&&!integer(partyMaxLevel,1,100)||leagueTier!==null&&!integer(leagueTier,1,100)||starter!==null&&!nonempty(starter)||teamVariant!==null&&!nonempty(teamVariant))throw Error("Invalid progression context");
 return {trainerId:input.trainerId,region:input.region,kind:input.kind,gameVersion:input.gameVersion,badgeCount,leagueCleared,partyMaxLevel,leagueTier,starter,teamVariant};
}
function observation(input){
 const c=context(input);
 if(input.confirmed!==true||!nonempty(input.evidence)||!Array.isArray(input.team)||input.team.length<1||input.team.length>6||input.team.some(x=>!x||!nonempty(x.species)||!integer(x.level,1,100)))throw Error("Confirm an observed roster and evidence");
 const reward=input.reward??null,bonus=input.bonus??null;
 if(reward!==null&&!integer(reward,0,1000000000)||bonus!==null&&!["none","amulet","other","mixed"].includes(bonus))throw Error("Invalid reward context");
 return {...c,team:input.team.map(x=>({species:x.species,level:x.level})),complete:input.complete===true,reward,bonus,evidence:input.evidence};
}
function ready(c){
 if(c.kind==="unknown")return false;
 if(c.kind==="initial")return true;
 if(c.kind==="trainer-rematch")return c.badgeCount!==null&&c.leagueCleared!==null;
 if(c.kind==="gym-rematch")return c.leagueCleared===true&&c.partyMaxLevel!==null&&c.teamVariant!==null;
 return c.leagueCleared===true&&c.partyMaxLevel!==null&&c.leagueTier!==null&&c.teamVariant!==null;
}
function key(input){
 const c=context(input);
 const common=[c.trainerId,c.region,c.kind,c.gameVersion,c.starter,c.teamVariant];
 if(c.kind==="trainer-rematch")common.push(c.badgeCount,c.leagueCleared);
 if(c.kind==="gym-rematch")common.push(c.leagueCleared,c.partyMaxLevel);
 if(c.kind==="league-rematch")common.push(c.leagueCleared,c.partyMaxLevel,c.leagueTier);
 return JSON.stringify(common);
}
function resolve(query,records){
 const c=context(query);
 if(!Array.isArray(records)||records.length>10000)throw Error("Invalid observation collection");
 const same=records.map(x=>observation({...x,confirmed:true})).filter(x=>x.trainerId===c.trainerId&&x.region===c.region);
 const exact=ready(c)?same.filter(x=>ready(x)&&key(x)===key(c)&&x.complete):[];
 const unique=new Map(exact.map(x=>[JSON.stringify(x.team),x.team]));
 return {status:!ready(c)?"context-incomplete":unique.size>1?"conflicting":unique.size===1?"observed-match":"unverified",team:unique.size===1?[...unique.values()][0]:null,matchingSamples:exact.length,otherObservations:same.length-exact.length,notice:"No level interpolation or promotion from unknown battle stages. Observed roster is not a guaranteed game rule."};
}
return {context,observation,resolve,key};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5TrainerVariants;
