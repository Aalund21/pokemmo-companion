/* Scoped healer review. No automatic trust of catalog or map names. */
(function(root){'use strict';
function reviewedHealerRows({catalog,routes,graphKey,tileApi,maps,scope,patch,reviews=[]}){
 if(!catalog?.list||!catalog?.assess||!Array.isArray(routes)||!Array.isArray(maps)||!Array.isArray(reviews)||reviews.length>100)throw Error('Invalid healer review context');
 return catalog.list().map(h=>{
  const rs=routes.filter(r=>r.id===h.areaId),r=rs.length===1?rs[0]:null;
  const matching=r?maps.filter(m=>m.owner===scope&&m.region===r.region&&m.tileGrid&&typeof m.tileGrid.revision==='string'&&m.tileGrid.revision&&[m.candidateEvidence?.routeId,m.visualReference?.routeId].some(id=>id===r.id)&&[m.candidateEvidence?.routeId,m.visualReference?.routeId].every(id=>id==null||id===r.id)):[];
  const records=reviews.filter(x=>x.healerId===h.id),check=records.length===1?records[0]:null,m=check?matching.find(x=>x.id===check.mapId):null,g=m?.tileGrid;
  let valid=false;
  if(g&&check&&Number.isInteger(check.col)&&Number.isInteger(check.row)&&check.col>=0&&check.row>=0&&check.col<g.cols&&check.row<g.rows)try{tileApi.validate(g);valid=g.cells[check.row*g.cols+check.col]===check.terrain&&tileApi.canTraverse(check.terrain,new Set())&&check.floor===String(m.floor||'')&&check.mapRevision===g.revision}catch{}
  const status=catalog.assess(h,{policy:'include-reviewed-field',scope,patch,resource:'pp',check:check&&{...check,currentMapRevision:g?.revision,geometryReviewed:check.geometryReviewed===true&&valid}});
  const eligible=status==='eligible'&&check.fullPartyPP===true&&typeof check.duration==='number'&&Number.isFinite(check.duration)&&check.duration>=.1&&check.duration<=120&&r!==null;
  return {reference:h,route:r,maps:matching.map(x=>({id:x.id,title:x.title,floor:x.floor||'',cols:x.tileGrid.cols,rows:x.tileGrid.rows})),check,status:eligible?'eligible':status==='eligible'?'review':status,stop:eligible?{referenceId:h.id,areaId:graphKey(r.region,r.name),label:h.label+' · '+(m.floor||m.title),kind:'field',duration:check.duration,currentAccess:true,repeatable:true,fullPP:true,fullPartyPP:true,requiresBattleNow:false}:null};
 });
}
function makeHealerReview({row,map,scope,patch,col,rowIndex,duration,confirmed,trainerVictory,cardKey,tileApi}){
 if(!row?.route||!scope||!patch||confirmed!==true||row.reference.gate==='story-window'||row.reference.kind==='escort'||!row.maps.some(x=>x.id===map?.id)||map.owner!==scope||!Number.isInteger(col)||!Number.isInteger(rowIndex)||typeof duration!=='number'||!Number.isFinite(duration)||duration<.1||duration>120)throw Error('Review a repeatable exact healer, current patch and linked map');
 const g=map.tileGrid;tileApi.validate(g);
 if(col<0||rowIndex<0||col>=g.cols||rowIndex>=g.rows)throw Error('Choose an interaction tile inside the reviewed grid');
 const terrain=g.cells[rowIndex*g.cols+col];if(!tileApi.canTraverse(terrain,new Set()))throw Error('Confirm a traversable interaction tile without assumed field moves');
 if(row.reference.gate==='trainer-win'&&trainerVictory!==true||row.reference.gate==='card-key'&&cardKey!==true)throw Error('Confirm the specific required victory or Card Key');
 return {healerId:row.reference.id,areaId:row.route.id,mapId:map.id,scope,patch,mapRevision:g.revision,floor:String(map.floor||''),col,row:rowIndex,terrain,geometryReviewed:true,currentAccess:true,repeatable:true,requiresBattleNow:false,restores:{pp:true},fullPartyPP:true,duration,trainerVictory:trainerVictory===true,cardKey:cardKey===true};
}
const api={reviewedHealerRows,makeHealerReview};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5HealerReview=api;
})(globalThis);
