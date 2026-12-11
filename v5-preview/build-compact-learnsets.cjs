/* Offline builder for explicitly authorized source files. No network or automatic publication. */
'use strict';
const {audit,mapNationalNames}=require('./audit-learnsets.cjs');
const methods=Object.freeze(['level','EGG','TUTOR','TM??','PREVO','EVOLVE','SPECIAL','EGG & ITEM']);
const types=new Set('NORMAL FIGHTING FLYING POISON GROUND ROCK BUG GHOST STEEL FIRE WATER GRASS ELECTRIC PSYCHIC ICE DRAGON DARK'.split(' '));
function build(species,moves,names,provenance){
 const {sourceURL,speciesBlob,movesBlob,retrievedOn}=provenance||{};
 if(typeof sourceURL!=='string'||!/^https:\/\/[^\s]+$/.test(sourceURL)||![speciesBlob,movesBlob].every(v=>typeof v==='string'&&/^[a-f0-9]{40}$/.test(v))||typeof retrievedOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(retrievedOn))throw Error('Explicit source provenance required');
 const mapping=mapNationalNames(species,names),report=audit(species,moves,mapping);
 if(report.complete!==649)throw Error('Incomplete national learnset audit');
 const bySpecies=new Map(species.map(x=>[x.id,x])),byMove=new Map(moves.map(x=>[x.id,x])),used=new Set();
 const learnsets=mapping.map(({speciesId})=>bySpecies.get(speciesId).moves.map(row=>{
  const move=byMove.get(row.id);
  if(row.name!==move.name||!types.has(move.type)||(row.type!=='level'&&row.level!=null))throw Error('Unsupported or inconsistent move reference at '+speciesId);
  used.add(row.id);
  return row.type==='level'?[row.id,methods.indexOf(row.type),row.level]:[row.id,methods.indexOf(row.type)];
 }));
 const catalog=[...used].sort((a,b)=>a-b).map(id=>{
  const m=byMove.get(id);
  return [id,m.name,m.type,m.skill_damage_type.toLowerCase(),m.base_power,m.base_accuracy,m.base_pp];
 });
 return {version:1,provenance:{sourceURL,speciesBlob,movesBlob,retrievedOn},methods:[...methods],catalog,learnsets,counts:{species:learnsets.length,moves:catalog.length,rows:report.rows}};
}
module.exports={build};
if(require.main===module){
 const fs=require('node:fs'),paths=process.argv.slice(2);
 if(paths.length!==4)throw Error('Usage: node build-compact-learnsets.cjs species.json moves.json national-names.json provenance.json');
 const {createHash}=require('node:crypto');
 const [speciesBytes,movesBytes,namesBytes,provenanceBytes]=paths.map(p=>fs.readFileSync(p));
 const provenance=JSON.parse(provenanceBytes.toString('utf8'));
 const blobSha=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 for(const [label,bytes,claimed] of [['species',speciesBytes,provenance?.speciesBlob],['moves',movesBytes,provenance?.movesBlob]]){
  if(blobSha(bytes)!==claimed)throw Error('Source '+label+' blob SHA mismatch');
 }
 const input=[speciesBytes,movesBytes,namesBytes].map(bytes=>JSON.parse(bytes.toString('utf8')));
 process.stdout.write(JSON.stringify(build(...input,provenance))+'\n');
}
