/* Offline, count-only audit of explicitly supplied authorized reference JSON. */
'use strict';
const methods=new Set(['level','TUTOR','TM??','EGG','PREVO','SPECIAL','EVOLVE','EGG & ITEM']);
function audit(species,moves,mapping){
 if(!Array.isArray(species)||!Array.isArray(moves)||!Array.isArray(mapping))throw Error('Expected species, moves and reviewed national-ID mapping arrays');
 const unique=(rows,key)=>{const m=new Map();for(const x of rows){const k=x?.[key];if(!Number.isSafeInteger(k)||k<1||m.has(k))throw Error('Invalid or duplicate '+key);m.set(k,x)}return m};
 const bySpecies=unique(species,'id'),byMove=unique(moves,'id'),byNational=unique(mapping,'nationalId');
 const used=new Set(),counts={nationalTotal:649,mapped:0,withRows:0,complete:0,partial:0,empty:0,missing:0,invalidRows:0,duplicates:0,unresolvedMoves:0,missingMetadata:0,rows:0,byMethod:{}},missingNational=[],partialNational=[];
 for(let id=1;id<=649;id++){
  const map=byNational.get(id);
  if(!map){counts.missing++;missingNational.push(id);continue}
  if(!Number.isSafeInteger(map.speciesId)||used.has(map.speciesId)||!bySpecies.has(map.speciesId))throw Error('Invalid or reused reviewed species mapping');
  used.add(map.speciesId);counts.mapped++;
  const s=bySpecies.get(map.speciesId);
  if(!Array.isArray(s.moves)){counts.missing++;missingNational.push(id);continue}
  if(!s.moves.length){counts.empty++;continue}
  const seen=new Set();let valid=0,issues=0;
  for(const row of s.moves){
   if(!Number.isSafeInteger(row?.id)||row.id<1||!methods.has(row.type)||(row.type==='level'&&(!Number.isInteger(row.level)||row.level<0||row.level>100))){counts.invalidRows++;issues++;continue}
   const key=JSON.stringify([row.id,row.type,row.level??null]);
   if(seen.has(key)){counts.duplicates++;issues++;continue}seen.add(key);
   if(!byMove.has(row.id)){counts.unresolvedMoves++;issues++;continue}
   const move=byMove.get(row.id),category=String(move.skill_damage_type??'').toLowerCase();
   if(typeof move.name!=='string'||!move.name.trim()||typeof move.type!=='string'||!move.type.trim()||!['physical','special','status'].includes(category)||!Number.isSafeInteger(move.base_pp)||move.base_pp<=0||!Number.isSafeInteger(move.base_power)||move.base_power<0||!Number.isSafeInteger(move.base_accuracy)||move.base_accuracy<0||move.base_accuracy>101){counts.missingMetadata++;issues++;}
   counts.rows++;valid++;counts.byMethod[row.type]=(counts.byMethod[row.type]||0)+1;
  }
  if(valid){counts.withRows++;if(issues){counts.partial++;partialNational.push(id)}else counts.complete++;}else{counts.missing++;missingNational.push(id)}
 }
 if([...byNational.keys()].some(id=>id>649))throw Error('National ID outside supported range');
 return {...counts,missingNational,partialNational};
}
module.exports={audit};
if(require.main===module){
 const fs=require('node:fs'),paths=process.argv.slice(2);
 if(paths.length!==3)throw Error('Usage: node audit-learnsets.cjs species.json moves.json reviewed-mapping.json');
 console.log(JSON.stringify(audit(...paths.map(p=>JSON.parse(fs.readFileSync(p,'utf8')))),null,2));
}
