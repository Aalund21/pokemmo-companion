/* Raid reference leads; no assumed live eligibility or universal cooldown. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5RaidReference=a})(globalThis,function(){
'use strict';
const guide='https://forums.pokemmo.com/index.php?/topic/187603-the-ultimate-legendary-guide/',official='https://forums.pokemmo.com/index.php?/topic/196308-changelog-lunar-new-year-2026/',dex='https://forums.pokemmo.com/index.php?/topic/185042-perfect-your-pok%C3%A9dex-everything-you-can-register/';
const rows=[
{id:'heatran',boss:'Heatran',region:'Sinnoh',area:'Stark Mountain',source:guide,notes:'Community location reference; weekly reward rematch reported, verify current outcome and recapture conditions.',extra:dex,mtSilver:null},
{id:'cresselia',boss:'Cresselia',region:'Sinnoh',area:'Fullmoon Island',source:guide,notes:'Permanent raid reported; verify unlock and timers.',mtSilver:null},
{id:'meloetta',boss:'Meloetta',region:'Unova',area:'Anville Town',source:guide,notes:'Permanent raid reported; verify unlock and timers.',mtSilver:null},
...[['cobalion','Cobalion','Guidance Chamber'],['terrakion','Terrakion','Victory Road'],['virizion','Virizion','Pinwheel Forest']].map(([id,boss,area])=>({id,boss,region:'Unova',area,source:guide,extra:official,mtSilver:true,notes:'Official 2026 update requires Mt. Silver for the three new permanent Unova dens; exact location is a community reference. Verify current party and outcome rules.'}))];
function readiness(row,checks){const c=checks?.[row.id]||{};return {location:c.location===true?'Personally verified':'Reference lead',access:row.mtSilver&&checks?.mtSilver!==true?'Mt. Silver not confirmed':c.access===true?'Personally confirmed access; recheck in game':'Access unverified',reward:c.reward===true?'Personally verified rule':'Unknown current reward interval',capture:c.capture===true?'Personally verified rule':'Unknown current recapture interval'}}
return {rows,readiness};
});
