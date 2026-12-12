/* Source-linked capture estimates, not a simulator or real-time game calculation.
 * Do not extrapolate Crobat's table to unreviewed species or variants. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5AlphaCaptureReference=a})(globalThis,function(){
'use strict';
const source='https://pokemmo.shoutwiki.com/wiki/Crobat';
const examples=Object.freeze([
 Object.freeze({hp:'full',status:'none',ball:'poke',normal:11.76,alpha:1.31}),
 Object.freeze({hp:'full',status:'none',ball:'ultra',normal:23.53,alpha:2.61}),
 Object.freeze({hp:'one-percent',status:'sleep-or-freeze',ball:'ultra',normal:100,alpha:15.69}),
 Object.freeze({hp:'one-percent',status:'sleep-or-freeze',ball:'timer-max',normal:100,alpha:31.37})
]);
function reference(speciesId){
 if(speciesId!==169)return null;
 return {speciesId,source,reviewedDate:'2026-12-03',kind:'wiki-calculated-estimate',examples:examples.map(x=>({...x})),notes:'Timer Ball estimate assumes maximum multiplier. Exact HP, status, ball conditions and current game rules matter. These are not measured catch frequencies or a guaranteed outcome.'};
}
return {reference};
});
