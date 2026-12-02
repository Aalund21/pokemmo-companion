/* Reviewed individual HP changes inside one multi-hit move. No game interaction. */
const V5BattleHits=(function(){
'use strict';
function reconstruct(row,input,T){
 const r=row?.recording,c=row?.context,v=row?.values;
 const scope=T.storyBattleScope(c?.battleActivity);if(!scope.eligible)throw Error(scope.reason);
 if(!r||!c?.action||!v||c.field?.format!=='singles'||!r.recordingRef||r.gameVersion!==c.gameVersion||!Number.isFinite(r.before)||!Number.isFinite(r.after)||r.before<0||r.after<=r.before)throw Error('Choose a saved singles HP observation with an exact recording interval');
 if(input?.confirmed!==true||v.isolated!==true||c.action.result!=='hit'||!Number.isInteger(c.action.hits)||c.action.hits<2||c.action.hits>10)throw Error('Require confirmed isolated multi-hit move, known connected hit count and reviewed same target throughout');
 const note=typeof input.note==='string'?input.note.trim():'';
 if(!note||note.length>500)throw Error('Record evidence for hit count, settled frames and lack of intervening HP effects');
 T.battleHPObservation(v);
 if(!Array.isArray(input.points)||input.points.length!==c.action.hits-1)throw Error('Enter exactly one settled intermediate HP measurement after each hit except the last');
 const points=[{seconds:r.before,fill:v.before,tolerance:v.tolerance,exact:v.beforeFull===true},...input.points.map(p=>({seconds:p.seconds,fill:p.fill,tolerance:p.tolerance,exact:false})),{seconds:r.after,fill:v.after,tolerance:v.tolerance,exact:v.afterFainted===true}];
 const width=v.width;
 for(let i=0;i<points.length;i++){const p=points[i];if(!Number.isFinite(p.seconds)||p.seconds<0||i&&p.seconds<=points[i-1].seconds||!Number.isInteger(p.fill)||p.fill<0||p.fill>width||!Number.isInteger(p.tolerance)||p.tolerance<1||p.tolerance>width||i>0&&i<points.length-1&&p.fill===0)throw Error('Use strictly ordered settled intermediate frames, valid bar pixels and uncertainty; no intermediate fainting');
  p.min=p.exact?p.fill:Math.max(0,p.fill-p.tolerance);p.max=p.exact?p.fill:Math.min(width,p.fill+p.tolerance);
 }
 // Tighten all endpoints against a single non-increasing HP sequence.
 for(let i=1;i<points.length;i++)points[i].max=Math.min(points[i].max,points[i-1].max);
 for(let i=points.length-2;i>=0;i--)points[i].min=Math.max(points[i].min,points[i+1].min);
 if(points.some(p=>p.min>p.max))throw Error('Measurements cannot describe one non-increasing HP sequence; review healing, switching, crop or timing');
 const range=(a,b)=>({min:Math.max(0,a.min-b.max),max:Math.max(0,a.max-b.min)}),percent=q=>({min:Math.floor(q.min*1000/width+1e-9)/10,max:Math.ceil(q.max*1000/width-1e-9)/10}),hp=q=>v.maxHP==null?null:{min:Math.floor(q.min*v.maxHP/width+1e-9),max:Math.ceil(q.max*v.maxHP/width-1e-9)};
 const hits=points.slice(1).map((p,i)=>{const d=range(points[i],p);return {number:i+1,before:points[i].seconds,after:p.seconds,lossPercent:percent(d),approxHP:hp(d),faintCensored:i===points.length-2&&v.afterFainted===true,unresolved:d.min===0}});
 const d=range(points[0],points.at(-1));
 return {schema:1,recording:{...r},moveId:c.action.id,move:c.action.name,hitCount:c.action.hits,width,points,hits,total:{lossPercent:percent(d),approxHP:hp(d),faintCensored:v.afterFainted===true},note,notice:'Reviewed net HP loss per hit; overlapping uncertainty may include zero. Total is computed from the constrained first/last endpoints, not summed independent hit ranges. Fainting censors uncapped damage; no damage-roll, critical attribution, hit probability or automatic hit detection is inferred.'};
}
return {reconstruct};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleHits;
