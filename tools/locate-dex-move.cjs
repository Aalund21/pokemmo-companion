/* Explain one bundled Pokédex learnset entry without opening the full tables. */
'use strict';
const dex=require('../v5-preview/v5-dex-detail.js');
const normalize=text=>text.trim().toLowerCase();
function locateDexMove(id,move){
 if(!Number.isInteger(id)||id<1||id>649||typeof move!=='string'||!normalize(move))throw Error('Usage: node tools/locate-dex-move.cjs <National Dex ID 1–649> "<exact move name>"');
 const card=dex.selectLearnset(id,null,new Map(),{includeSelectedMethods:true,includeReviewedAdditions:true});
 const matches=card.rows.filter(row=>normalize(row.name)===normalize(move));
 const levelFile='v5-preview/v5-dex-levelup-gen'+([151,251,386,493,649].findIndex(max=>id<=max)+1)+'.js';
 const teachingFile='v5-preview/v5-dex-selected-moves-data.js';
 const sourceFor=method=>method==='level'?levelFile:teachingFile;
 return {
  nationalId:id,move:move.trim(),scope:'Bundled reference only; player imports may override it.',
  matches:matches.map(({method,level,name,type,power,accuracy,pp})=>({name,method,level,type,power,accuracy,pp,edit:sourceFor(method)})),
  ...(!matches.length?{note:'Not listed here; this does not rule out compatibility.',review:card.nonLevelReview?.note??null,check:[levelFile,teachingFile]}:{}),
  verify:'node tools/run-local-tests.cjs --feature dex-learnsets --quiet'
 };
}
if(require.main===module){
 try{
  const args=process.argv.slice(2);
  if(args.length!==2||!/^\d+$/.test(args[0]))throw Error('Usage: node tools/locate-dex-move.cjs <National Dex ID 1–649> "<exact move name>"');
  console.log(JSON.stringify(locateDexMove(Number(args[0]),args[1]),null,2));
 }catch(err){console.error(err.message);process.exitCode=1}
}
module.exports={locateDexMove};
