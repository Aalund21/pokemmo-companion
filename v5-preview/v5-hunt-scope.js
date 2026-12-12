/* Channel behavior is a source-reviewed property of the event, never a player setting. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5HuntScope=a})(globalThis,function(){
'use strict';
const research=Object.freeze({
 Alpha:{candidate:'shared',confidence:'strong inference, not explicit staff confirmation',sources:['https://forums.pokemmo.com/index.php?/topic/150494-changelog-15102022-pokemmos-10th-anniversary-part-3/','https://forums.pokemmo.com/index.php?/topic/197731-alphapedia-real-time-alphaswarm-pok%C3%A9mon-notifications-and-history-for-pc-mobile/']},
 Swarm:{candidate:'shared',confidence:'unverified channel scope',sources:['https://pokemmo.shoutwiki.com/wiki/Mass_Outbreak']},
 Phenomenon:{candidate:'shared',confidence:'community documentation, verify current client',sources:['https://pokemmo.fandom.com/wiki/Wild_Pok%C3%A9mon','https://forums.pokemmo.com/index.php?/topic/77577-best-way-to-prompt-phenomena/']},
 Raid:{candidate:'unknown',confidence:'distinguish entrance and personal instance',sources:['https://forums.pokemmo.com/index.php?/topic/175153-2024-lunar-new-year-raids/']},
 Safari:{candidate:'unknown',confidence:'unverified',sources:[]},
 Seasonal:{candidate:'unknown',confidence:'event-specific',sources:[]},
 Other:{candidate:'unknown',confidence:'event-specific',sources:[]}
});
function scopeFor(report,registry){
 const grid=registry.find(x=>x.approved===true&&x.id===report.gridId&&x.revision===report.revision&&x.areaId===report.areaId&&x.region===report.region&&x.floor===report.floor);
 const matches=(grid?.eventScopes||[]).filter(x=>x.kind===report.kind&&x.reviewStatus==='accepted'&&['shared','channel-specific'].includes(x.scope)&&typeof x.source==='string'&&x.source.trim()&&typeof x.version==='string'&&x.version.trim());
 return matches.length===1?{scope:matches[0].scope,version:matches[0].version}:{scope:'unknown',version:null};
}
function sameLocation(a,b,scope='unknown'){
 const keys=['region','areaId','gridId','revision','floor','col','row'];
 const channel=x=>Number.isInteger(x?.channel)&&x.channel>=1&&x.channel<=999;
 return !!a&&!!b&&keys.every(k=>a[k]!==undefined&&a[k]===b[k])&&channel(a)&&channel(b)&&(scope==='shared'||a.channel===b.channel);
}
function eventKey(r,scope='unknown'){return JSON.stringify([r.kind,r.region,r.areaId,r.gridId,r.revision,r.floor,r.col,r.row,scope==='shared'?null:r.channel,r.label.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')]);}
return {research,scopeFor,sameLocation,eventKey};
});
