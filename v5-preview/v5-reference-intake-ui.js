/* Offline reference alignment authoring. Saves text drafts only; no image embedding. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./v5-reference-alignment.js'):root.V5ReferenceAlignment,typeof module==='object'&&module.exports?require('./v5-terrain-compiler.js'):root.V5TerrainCompiler);if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ReferenceIntakeUI=api})(globalThis,function(A,C){
'use strict';
const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function normalize(state){return {landmarks:typeof state?.landmarks==='string'?state.landmarks.slice(0,24000):'',shapes:typeof state?.shapes==='string'?state.shapes.slice(0,160000):''}}
function parseLandmarks(input){
 const rows=input.split(/\r?\n/).filter(x=>x.trim());
 if(rows.length>100)throw Error('Maximum 100 landmarks');
 return rows.map((line,i)=>{
  const parts=line.split('|').map(x=>x.trim());
  if(parts.length!==7||parts.slice(2,6).some(x=>!x||!Number.isFinite(Number(x))))throw Error('Landmark line '+(i+1)+': use name | fit/check | pixel X | pixel Y | tile column | tile row | evidence');
  const [id,role,x,y,col,row,evidence]=parts;
  return {id,role,pixel:[Number(x),Number(y)],tile:[Number(col),Number(row)],evidence};
 });
}
function assess(state,coverage){
 const draft=normalize(state),result={status:'source-located',draft,alignment:null,terrain:null,errors:[]};
 if(!draft.landmarks.trim())return result;
 try{
  const landmarks=parseLandmarks(draft.landmarks),alignment=A.align(A.anville,landmarks);result.alignment=alignment;result.status=alignment.status;
  if(alignment.status!=='aligned-candidate'||!draft.shapes.trim())return result;
  if(!coverage?.bounds||!Array.isArray(coverage.cells))throw Error('Existing PokeMMO coordinate extent unavailable');
  const b=coverage.bounds,target={areaId:A.anville.areaId,plane:A.anville.plane,minCol:b.minCol,minRow:b.minRow,cols:b.maxCol-b.minCol+1,rows:b.maxRow-b.minRow+1};
  const shapes=JSON.parse(draft.shapes),polygons=A.candidatePolygons(A.anville,landmarks,target,shapes);
  // Keep baseline and existing local compiler separate. Standing evidence can flag a discrepancy.
  result.terrain=C.compile({...target,polygons,observed:coverage.cells.filter(p=>p.standingObserved).map(p=>({col:p.col,row:p.row,source:'Existing candidate standing observation'}))});
  result.status='candidate-terrain';
 }catch(e){result.errors.push(String(e.message||e));result.status='needs-review'}
 return result;
}
function render(state,coverage,local){
 const q=assess(state,coverage),a=q.alignment,terrain=q.terrain;
 const survey=globalThis.V5AnvilleReferenceSurvey?.render(coverage,local)||'';
 const field=(name,label,value,placeholder,limit)=>'<label style="display:block;margin-top:8px">'+esc(label)+'<textarea data-reference-intake-field="'+name+'" rows="5" maxlength="'+limit+'" style="display:block;width:100%;box-sizing:border-box" placeholder="'+esc(placeholder)+'">'+esc(value)+'</textarea></label>';
 const metrics=a?'<p>Fit maximum: '+a.maxFit.toFixed(3)+' tiles · independent check maximum: '+a.maxCheck.toFixed(3)+' tiles</p><ul>'+a.errors.map(e=>'<li>'+esc(e.id)+' · '+esc(e.role)+' · '+e.error.toFixed(3)+' tiles</li>').join('')+a.reasons.map(e=>'<li>'+esc(e)+'</li>').join('')+'</ul>':'';
 const preview=terrain?'<p data-reference-terrain-counts>'+terrain.counts.candidate+' candidate · '+terrain.counts.conflict+' conflicts · '+terrain.counts.unknown+' unknown · '+terrain.counts.reviewed+' reviewed</p><svg role="img" aria-label="Read-only candidate reference terrain" viewBox="0 0 '+terrain.cols+' '+terrain.rows+'" style="display:block;width:100%;max-width:520px;margin:auto">'+terrain.cells.map(c=>'<rect x="'+(c.col-terrain.minCol)+'" y="'+(c.row-terrain.minRow)+'" width=".96" height=".96" fill="'+(c.status==='conflict'?'#cb884b':({walk:'#b9ab85',grass:'#77a56a',blocked:'#677583',surf:'#4f8cb7','shallow-water':'#78b6c7','cut-tree':'#496e40','smash-rock':'#968c82'})[c.terrain]||'#27363e')+'"/>').join('')+'</svg>':'';
 return '<details data-reference-intake open><summary>Reference map alignment · '+esc(q.status)+'</summary><p><a href="'+esc(A.anville.url)+'" target="_blank" rel="noopener noreferrer">Open original Anville BW map</a> · '+A.anville.width+' × '+A.anville.height+' pixels · reference only. Image not stored or embedded.</p><p>Use at least three distributed fit landmarks and a fourth independent check, all on the town-ground plane. Enter image pixels and existing PokeMMO ground tile coordinates. Do not invent coordinates.</p>'+field('landmarks','Landmark rows',q.draft.landmarks,'name | fit/check | pixel X | pixel Y | tile column | tile row | evidence',24000)+field('shapes','Optional reference terrain polygons (JSON array)',q.draft.shapes,'[{"id":"path","terrain":"walk","points":[[100,100],[120,100],[120,120]]}]',160000)+'<div class="flex"><button type="button" data-reference-intake-action="save">Check and save local draft</button><button type="button" data-reference-intake-action="clear">Clear reference draft</button></div><p data-reference-intake-status role="status">'+esc(q.status)+' — never reviewed navigation.</p>'+q.errors.map(e=>'<p>'+esc(e)+'</p>').join('')+metrics+survey+preview+'<small>Reference geometry is separate from the existing local terrain map. Unknown and conflicting geometry remains unapproved. No image or game access.</small></details>';
}
return {normalize,parseLandmarks,assess,render};
});
