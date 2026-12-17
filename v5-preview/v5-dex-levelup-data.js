/* Shared lookup for reviewed level-up references. Import precedence stays in V5DexDetail. */
(function(root,factory){const node=typeof module==='object'&&module.exports;const api=factory(node?require('./v5-dex-levelup-gen1.js'):root.V5DexLevelupGen1,node?require('./v5-dex-levelup-gen2.js'):root.V5DexLevelupGen2,node?require('./v5-dex-levelup-gen3.js'):root.V5DexLevelupGen3,node?require('./v5-dex-levelup-gen4.js'):root.V5DexLevelupGen4,node?require('./v5-dex-levelup-gen5.js'):root.V5DexLevelupGen5);if(node)module.exports=api;else root.V5DexLevelupData=api})(globalThis,function(gen1,gen2,gen3,gen4,gen5){
'use strict';
const factories=[gen1,gen2,gen3,gen4,gen5];
if(factories.some(f=>typeof f!=='function'))throw Error('Level-up generation references must load first');
 // The December 16 client fix names Hail as the actual move; Snowscape was a translated display error.
 const hailChangelog='https://forums.pokemmo.com/index.php?/topic/202235-changelog-december-16th-2026/';
 // Dated supported export and staff tournament confirm Vice Grip (move ID 11); Vise Grip is the alternate source label.
 const viceGripNameSource='https://forums.pokemmo.com/index.php?/topic/49785-throwback-tournament-1st-february/&comment=984706&do=findComment';
const shared={hailChangelog,viceGripNameSource};
const records=Object.assign({},...factories.map(f=>f(shared)));
return {get:id=>Number.isInteger(id)&&Object.hasOwn(records,id)?records[id]:null};
});
