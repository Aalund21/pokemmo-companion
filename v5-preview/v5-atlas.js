/* Private atlas mathematics and manual report parser. */
const V5Atlas=(function atlas(){
 const kinds=['Alpha','Swarm','Item','Hidden item','Trainer','NPC','Berry','Entrance','HM gate','Encounter','Other','Phenomenon','Legendary','Pokémon Center','Healing station','PC','Mart','Transport','Fishing access'];
 function check(p){if(!p||![p.x,p.y].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('Invalid map point');return {x:p.x,y:p.y}}
 function point(x,y,r){if(![x,y,r.left,r.top,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0)throw Error('Invalid image bounds');return check({x:(x-r.left)/r.width,y:(y-r.top)/r.height})}
 function marker(p,kind,label){if(!kinds.includes(kind)||typeof label!=='string'||!label.trim()||label.trim().length>100)throw Error('Marker needs a layer and label');return {...check(p),kind,label:label.trim()}}
 function path(points){if(!Array.isArray(points)||points.length>500)throw Error('Invalid path');return points.map(check).map(p=>`${p.x*1000},${p.y*1000}`).join(' ')}
 function report(raw,now=Date.now()){if(typeof raw!=='string'||raw.length>20000||!Number.isFinite(now))throw Error('Invalid report');const lines=raw.replace(/\*\*/g,'').split(/\r?\n/),h=lines.map(x=>x.match(/^\s*(?:#{1,6}\s*)?(Alpha|Swarm)\s+(.+?)\s*$/i)).find(Boolean);if(!h)throw Error('Missing Alpha or Swarm heading');const fields=new Map();for(const l of lines){let i=l.indexOf(':');if(i>0)fields.set(l.slice(0,i).trim().toLowerCase(),l.slice(i+1).trim())}const exp=fields.get('despawns approximately')||fields.get('despawns')||fields.get('expires')||'',m=exp.match(/<t:(\d{9,12})(?::[tTdDfFR])?>/),expiry=m?Number(m[1])*1000:null;return {kind:h[1].toLowerCase(),species:h[2],region:fields.get('region')||'',location:fields.get('location')||'',hms:(fields.get('hms required')||'').split(',').map(x=>x.trim()).filter(Boolean),expiry,status:expiry===null?'Unknown expiration':expiry<=now?'Expired':'Reported — unverified',coordinates:null}}
 function samples(duration,interval,limit=120){if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(interval)||interval<.25||!Number.isInteger(limit)||limit<1||limit>500)throw Error('Invalid sample settings');return Array.from({length:Math.min(limit,Math.ceil(duration/interval))},(_,i)=>i*interval)}
 function sightingMarker(p,s,map,now=Date.now()){
 if(!s||!['Alpha','Swarm','Phenomenon','Legendary'].includes(s.kind)||typeof s.id!=='string'||!s.id||typeof s.species!=='string'||s.region!==map.region||!Number.isFinite(s.seen)||s.seen>now)throw Error('Choose a recorded sighting in this region');
 return {...marker(p,s.kind,s.species),sightingId:s.id};
}
function createImageTileSighting(T,m,q,f,id,now=Date.now()){
 const g=m?.tileGrid;
 if(!g||!q||q.mapId!==m.id||q.owner!==m.owner||q.revision!==g.revision||q.cols!==g.cols||q.rows!==g.rows||f.confirmed!==true)throw Error('Confirm a sighting on the current versioned local tile');
 T.validate(g);const p=T.center(g,{col:q.col,row:q.row});
 const species=String(f.species||'').trim(),kind=f.kind;
 if(!['Alpha','Swarm','Phenomenon','Legendary'].includes(kind)||!species||species.length>100||/[\x00-\x1f\x7f]/.test(species)||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(m.region))throw Error('Choose a valid sighting type and Pokémon or phenomenon');
 const seen=Date.parse(f.seen),ends=f.ends?Date.parse(f.ends):0;
 if(!Number.isFinite(seen)||seen<=0||seen>now||f.ends&&(!Number.isFinite(ends)||ends<seen))throw Error('Check observation time and optional confirmed expiry');
 const channel=String(f.channel??'').trim();
 if(channel&&(!/^[0-9]+$/.test(channel)||Number(channel)<1||Number(channel)>999))throw Error('Channel must be 1–999 or left unknown');
 const location=[m.title,m.floor].filter(Boolean).join(' · ');
 const record={id,kind,species,region:m.region,location,seen,ends,note:channel?'Channel '+Number(channel):'Channel unknown'};
 return {record,marker:sightingMarker(p,record,m,now)};
}
function createUnifiedTileSighting(T,E,m,q,f,id,reports,now=Date.now()){
 const legacy=createImageTileSighting(T,m,q,f,id,now);
 if(legacy.record.kind==='Legendary')return {...legacy,reports,legacy:true};
 const s=legacy.record,result=E.addAtlasReport(reports,{kind:s.kind,region:s.region,label:s.species,area:s.location,channel:f.channel,observedAt:s.seen,explicitExpiryAt:s.ends||null,confirmed:true},id,now);
 const record=dashboardSightings([],result.rows,now).find(x=>x.id==='dashboard-report:'+result.id);
 if(!record)throw Error('Local report could not be projected');
 return {record,marker:sightingMarker(T.center(m.tileGrid,q),record,m,now),reports:result.rows,legacy:false};
}
// Dashboard reports are projected on demand, not copied into the legacy sighting store.
function dashboardSightings(legacy,reports,now=Date.now()){
 const local=Array.isArray(legacy)?legacy:[],rows=Array.isArray(reports)?reports:[],counts=new Map();
 for(const r of rows)counts.set(r?.id,(counts.get(r?.id)||0)+1);
 const used=new Set(local.map(s=>s?.id));
 const projected=rows.flatMap(r=>{
  if(!r||typeof r.id!=='string'||!r.id||r.id.length>1000||counts.get(r.id)!==1||!['Alpha','Swarm','Phenomenon'].includes(r.kind)||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(r.region)||typeof r.label!=='string'||!r.label.trim()||r.label.length>100||typeof r.area!=='string'||!r.area.trim()||r.area.length>120||!Number.isSafeInteger(r.observedAt)||r.observedAt<=0||r.observedAt>now)return [];
  const id='dashboard-report:'+r.id;if(used.has(id))return [];
  if(r.expiresAt!==null&&(!Number.isSafeInteger(r.expiresAt)||r.expiresAt<r.observedAt))return [];
  if(r.endedAt!=null&&(!Number.isSafeInteger(r.endedAt)||r.endedAt<r.observedAt||r.endedAt>now))return [];
  return [{id,kind:r.kind,species:r.label,region:r.region,location:r.area,seen:r.observedAt,ends:r.expiresAt??0,endedAt:r.endedAt??null,completedAt:r.completedAt??null,note:r.channel==null?'Channel unknown':'Channel '+r.channel,source:'dashboard-local-report'}];
 });
 return [...local,...projected];
}
function markerStatus(p,records,now=Date.now()){
 if(['Item','Hidden item'].includes(p.kind)&&p.collected===true)return 'Collected';
 if(!p.sightingId)return ['Alpha','Swarm','Phenomenon','Legendary'].includes(p.kind)?'Unlinked observation':'Static marker';
 const s=records.find(x=>x.id===p.sightingId);
 if(!s||s.kind!==p.kind||s.species!==p.label)return 'Sighting unavailable';
 if(s.endedAt)return 'Reported ended';
 if(s.completedAt)return 'Completed for character';
 if(s.caught)return 'Caught';
 if(Number.isFinite(s.ends)&&s.ends>0)return s.ends<=now?'Expired':'Reported active';
 return 'Expiry unknown';
}
function destinations(maps,records,{query='',kind='',region='',activeOnly=false,exactLabel=false,now=Date.now(),routes=null,T=null}={}){
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
 const q=norm(query),rows=[];
 for(const m of maps){if(region&&m.region!==region)continue;for(let i=0;i<m.markers.length;i++){const p=m.markers[i];if(kind==='Pickups'?!['Item','Hidden item'].includes(p.kind):kind&&p.kind!==kind)continue;const status=visualMarkerEligible(m,p,routes,T)?markerStatus(p,records,now):'Source landmark needs review';if(activeOnly&&status!=='Reported active')continue;if(q&&(exactLabel?norm(p.label)!==q:!norm([p.label,p.kind,m.title,m.floor,m.region].join(' ')).includes(q)))continue;
 const s=p.sightingId?records.find(x=>x.id===p.sightingId):null;rows.push({mapId:m.id,index:i,label:p.label,kind:p.kind,region:m.region,title:m.title,floor:m.floor,x:p.x,y:p.y,status,ends:s?.ends>0?s.ends:null,routeAllowed:!['Caught','Expired','Reported ended','Completed for character','Sighting unavailable','Collected','Source landmark needs review'].includes(status),hasGrid:!!m.tileGrid});
 }}
 return rows.sort((a,b)=>a.region.localeCompare(b.region)||a.title.localeCompare(b.title)||a.label.localeCompare(b.label)||a.index-b.index);
}
 // Source index is replaced when the imported species array changes. Keep caller-supplied Maps on the full scan path.
const encounterGroupsBySpecies=new WeakMap();
function encounterIndex(species){
 const out=new Map();
 for(const s of species||[])for(const l of s.locations||[]){const area=l.location_name_full||l.location_name;if(!area||!l.region_name||!l.type)continue;const key=JSON.stringify([l.region_name,area,l.type]);if(!out.has(key))out.set(key,{key,region:l.region_name,area,method:l.type,rows:[]});out.get(key).rows.push({speciesId:s.id,name:s.name,obtainable:s.obtainable===true,record:l})}
 const bySpecies=new Map();
 for(const entry of out.values())for(const row of entry.rows){let groups=bySpecies.get(row.speciesId);if(!groups){groups=new Set();bySpecies.set(row.speciesId,groups)}groups.add(entry)}
 encounterGroupsBySpecies.set(out,bySpecies);
 return out;
}
function encounterZone(map,input,idx){
 const g=map.tileGrid,entry=idx.get(input.key);if(!g||!entry||entry.region!==map.region)throw Error('Choose an official encounter area and method in this map region');
 const values=['left','top','right','bottom','accessCol','accessRow'].map(k=>Number(input[k]));if(values.some(n=>!Number.isInteger(n)))throw Error('Use whole grid coordinates');
 const [left,top,right,bottom,accessCol,accessRow]=values;
 if(left<0||top<0||right<left||bottom<top||right>=g.cols||bottom>=g.rows||accessCol<0||accessRow<0||accessCol>=g.cols||accessRow>=g.rows)throw Error('Zone or access tile outside grid');
 const label=String(input.label||'').trim();if(!label||label.length>100)throw Error('Enter a zone label');
 return {key:entry.key,label,left,top,right,bottom,accessCol,accessRow,revision:g.revision??null};
}
function huntZones(maps,idx,{query='',region='',area='',method='',horde='all',season='',speciesId=null}={}){
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim(),q=norm(query),out=[];
 for(const m of maps){if(region&&m.region!==region||!m.tileGrid)continue;for(let i=0;i<(m.encounterZones||[]).length;i++){const z=m.encounterZones[i],e=idx.get(z.key);if(!e||e.region!==m.region||z.revision!==(m.tileGrid.revision??null)||method&&e.method!==method||area&&e.area!==area)continue;
 const rows=e.rows.filter(x=>(speciesId===null?(!q||norm(x.name).includes(q)||String(x.speciesId)===q):x.speciesId===speciesId)&&(!season||x.record.season===season)&&(horde==='all'||horde==='3'&&x.record.is_horde_3x===true||horde==='5'&&x.record.is_horde_5x===true));
 if(rows.length)out.push({mapId:m.id,index:i,label:z.label,area:e.area,region:e.region,method:e.method,rows,point:{mapId:m.id,col:z.accessCol,row:z.accessRow}})}}
 return out;
}
function huntReference(idx,filters={}){
 const {query='',region='',area='',method='',horde='all',season='',speciesId=null}=filters,norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim(),q=norm(query),out=[];
 const bySpecies=speciesId===null?null:encounterGroupsBySpecies.get(idx),candidates=bySpecies?(bySpecies.get(speciesId)||[]):idx.values();
 for(const e of candidates){if(region&&e.region!==region||area&&e.area!==area||method&&e.method!==method)continue;
 const rows=e.rows.filter(x=>(speciesId===null?(!q||norm(x.name).includes(q)||String(x.speciesId)===q):x.speciesId===speciesId)&&(!season||x.record.season===season)&&(horde==='all'||horde==='3'&&x.record.is_horde_3x===true||horde==='5'&&x.record.is_horde_5x===true));
 if(rows.length)out.push({...e,rows});}
 return out.sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area)||a.method.localeCompare(b.method));
}
 function services(maps,kind='',routes=null,T=null){const kinds=['Pokémon Center','Healing station','PC','Mart','Transport','Fishing access'];return destinations(maps,[],{routes,T}).filter(x=>kinds.includes(x.kind)&&(!kind||x.kind===kind)&&x.hasGrid&&x.routeAllowed)}
function nearestService(maps,kind,route,routes=null,T=null){const rows=services(maps,kind,routes,T);if(rows.length>100)throw Error('Choose a more specific service type or fewer maps (100 candidates maximum)');let best=null,unreachable=0;for(const x of rows){const r=route(x);if(r?.status!=='Connected'){unreachable++;continue}if(!best||r.steps.length<best.result.steps.length)best={destination:x,result:r}}return {best,unreachable,total:rows.length}}
function encounterCoverage(maps,idx,T){
 const regions=new Map(),rows=[],zones=new Map(),titles=new Map(),norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' '),areaKey=(r,a)=>JSON.stringify([norm(r),norm(a)]);
 for(const m of maps){const title=areaKey(m.region,m.title),hits=titles.get(title)||[];hits.push({id:m.id,title:m.title,floor:m.floor||''});titles.set(title,hits);
  const g=m.tileGrid;if(!g)continue;try{T.validate(g)}catch{continue}
  for(const z of m.encounterZones||[]){const e=idx.get(z.key);if(!e||e.region!==m.region||z.revision!==(g.revision??null))continue;
   if(![z.left,z.right,z.top,z.bottom,z.accessCol,z.accessRow].every(Number.isInteger)||z.left<0||z.top<0||z.right<z.left||z.bottom<z.top||z.right>=g.cols||z.bottom>=g.rows||z.accessCol<0||z.accessRow<0||z.accessCol>=g.cols||z.accessRow>=g.rows)continue;
   const cell=g.cells[z.accessRow*g.cols+z.accessCol],hits=zones.get(z.key)||[];hits.push({mapId:m.id,label:z.label,accessTerrain:cell,accessReviewed:!['unknown','blocked'].includes(cell)&&!T.terrain[cell]?.complex});zones.set(z.key,hits)
  }
 }
 for(const e of idx.values()){const mapped=zones.get(e.key)||[],candidates=titles.get(areaKey(e.region,e.area))||[],status=mapped.some(z=>z.accessReviewed)?'Zone with reviewed access tile':mapped.length?'Zone needs access review':candidates.length?'Matching map title only':'No linked zone or matching map title',r={key:e.key,region:e.region,area:e.area,method:e.method,species:new Set(e.rows.map(x=>x.speciesId)).size,status,zones:mapped,candidates};rows.push(r);
 const stats=regions.get(e.region)||{region:e.region,methods:0,areas:new Set(),linked:0,reviewedAccess:0,needsAccess:0,titleOnly:0,missing:0};stats.methods++;stats.areas.add(e.area);if(mapped.length){stats.linked++;if(mapped.some(z=>z.accessReviewed))stats.reviewedAccess++;else stats.needsAccess++}else if(candidates.length)stats.titleOnly++;else stats.missing++;regions.set(e.region,stats);
 }
 rows.sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area)||a.method.localeCompare(b.method));
 return {rows,regions:[...regions.values()].map(x=>({...x,areas:x.areas.size})).sort((a,b)=>a.region.localeCompare(b.region))};
}
 function audit(maps,links,T,{plots=[],sightings=[],encounters=null,routes=null}={}){
 const by=new Map(maps.map(m=>[m.id,m])),issues=[],rows=[],plotIds=new Set(plots.map(p=>p.id)),sightingIds=new Set(sightings.map(s=>s.id)),linked=new Set(),validPlots=new Map(),totals={maps:maps.length,grids:0,tiles:0,reviewed:0,unknown:0,markers:0,validConnections:0,staleConnections:0,unlinkedPortals:0,unresolvedPlots:0,unresolvedZones:0,missingSightings:0};
 const key=p=>JSON.stringify([p.mapId,p.col,p.row,p.kind,p.label,p.revision??null]);
 function issue(m,kind,label){issues.push({mapId:m?.id??null,kind,label})}
 for(const l of links){let valid=true;for(const p of [l.from,l.to])try{const q=T.portalRef(by.get(p.mapId),p);if(key(q)!==key(p))valid=false}catch{valid=false}if(valid&&!T.sectionLinkValid(l,by.get(l.from.mapId),by.get(l.to.mapId)))valid=false;if(valid){totals.validConnections++;linked.add(key(l.from));linked.add(key(l.to))}else{totals.staleConnections++;issue(by.get(l.from?.mapId),'Connection','Stale or missing transition: '+String(l.from?.label||'?')+' → '+String(l.to?.label||'?'))}}
 for(const m of maps){const r={id:m.id,region:m.region,title:m.title,tiles:0,reviewed:0,unknown:0,markers:m.markers.length,portals:0};rows.push(r);totals.markers+=r.markers;let g=m.tileGrid;if(!g){issue(m,'Grid','No reviewed tile grid');continue}try{T.validate(g)}catch(e){issue(m,'Grid','Invalid grid: '+e.message);continue}totals.grids++;r.tiles=g.cells.length;r.unknown=g.cells.filter(x=>x==='unknown').length;r.reviewed=r.tiles-r.unknown;totals.tiles+=r.tiles;totals.unknown+=r.unknown;totals.reviewed+=r.reviewed;if(r.unknown)issue(m,'Terrain',r.unknown+' unknown tiles');r.portals=g.portals.length;for(const p of g.portals){if(!linked.has(key(T.portalRef(m,p)))){totals.unlinkedPortals++;issue(m,'Portal','No current connection: '+p.label)}}
 for(const p of m.markers){if(!visualMarkerEligible(m,p,routes,T))issue(m,'Source landmark','Source interaction needs review: '+p.label);if(p.sightingId&&!sightingIds.has(p.sightingId)){totals.missingSightings++;issue(m,'Sighting','Missing saved sighting: '+p.label)}if(['Pokémon Center','Healing station','PC','Mart','Transport','Fishing access'].includes(p.kind)){const cell=T.cellAt(g,p),terrain=g.cells[cell.row*g.cols+cell.col];if(['unknown','blocked'].includes(terrain)||T.terrain[terrain]?.complex)issue(m,'Service','Interaction tile needs review: '+p.label)}}
 for(const z of m.encounterZones||[]){if(z.revision!==(g.revision??null)||encounters&&!encounters.has(z.key)){totals.unresolvedZones++;issue(m,'Encounter','Stale grid or missing encounter reference: '+z.label)}}
 for(const p of m.plotLinks||[]){if(p.revision!==(g.revision??null)||!plotIds.has(p.plotId)){totals.unresolvedPlots++;issue(m,'Plot','Stale grid or missing plot: '+p.plotId);continue}if(validPlots.has(p.plotId)){totals.unresolvedPlots++;issue(m,'Plot','Duplicate mapped plot: '+p.plotId)}else validPlots.set(p.plotId,m.id)}
 }
 return {totals,rows,issues,unmappedPlots:plots.filter(p=>!validPlots.has(p.id)).length,encounterReferencesChecked:!!encounters,encounterCoverage:encounters?encounterCoverage(maps,encounters,T):null};
}
// Distinguish source-image gaps from terrain review and prioritize connected capture areas.
function captureQueue(map,movement,T){
 const g=T.validate(map.tileGrid),q=validateReconstruction(map),coverage=q&&q.revision===(g.revision??null)?q.coverage:null,seen=new Set((movement?.observed||[]).map(p=>p.row*g.cols+p.col)),portal=new Set(g.portals.map(p=>p.row*g.cols+p.col)),classes=[],counts={};
 const near=i=>{const x=i%g.cols,y=Math.floor(i/g.cols);return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([a,b])=>a>=0&&b>=0&&a<g.cols&&b<g.rows).map(([a,b])=>b*g.cols+a)};
 for(let i=0;i<g.cells.length;i++){
  const t=g.cells[i],image=coverage?.[i],kind=seen.has(i)&&t==='blocked'?'conflict':portal.has(i)&&t==='unknown'?'portal review':seen.has(i)&&t==='unknown'?'observed review':image!==undefined&&image<1?'capture gap':t==='unknown'?'terrain review':'classified';
  classes.push(kind);counts[kind]=(counts[kind]||0)+1;
 }
 const visited=new Set(),tasks=[];
 for(let i=0;i<classes.length;i++){const kind=classes[i];if(kind==='classified'||visited.has(i))continue;const tiles=[i];visited.add(i);
  for(let j=0;j<tiles.length;j++)for(const n of near(tiles[j]))if(!visited.has(n)&&classes[n]===kind){visited.add(n);tiles.push(n)}
  const cols=tiles.map(i=>i%g.cols),rows=tiles.map(i=>Math.floor(i/g.cols)),adjacent=tiles.some(i=>near(i).some(n=>seen.has(n)||portal.has(n)));
  const sorted=tiles.slice().sort((a,b)=>a-b),spans=[];
  for(const i of sorted){const row=Math.floor(i/g.cols)+1,col=i%g.cols+1,last=spans.at(-1);if(last&&last.row===row&&last.to===col-1)last.to=col;else spans.push({row,from:col,to:col});}
  tasks.push({tileSpans:spans,kind,priority:kind==='conflict'||kind==='portal review'?1:kind==='observed review'||adjacent?2:3,count:tiles.length,left:Math.min(...cols),right:Math.max(...cols),top:Math.min(...rows),bottom:Math.max(...rows),anchor:{col:cols[0],row:rows[0]},adjacent});
 }
 tasks.sort((a,b)=>a.priority-b.priority||b.count-a.count||a.top-b.top||a.left-b.left);
 return {mapId:map.id,region:map.region||'',area:map.title||'',floor:map.floor||'',revision:g.revision??null,coordinateConvention:'tileSpans are 1-based rows and inclusive columns, origin upper-left; bounds and anchor are legacy 0-based',cols:g.cols,rows:g.rows,classes,counts,tasks,imageCoverage:coverage?'Measured calibrated image coverage':'Unknown — no matching calibrated coverage',meaning:'Capture gaps need imagery review; terrain-review tasks may be resolved with existing footage. Bounds are approximate groups, not traversal instructions.'};
}
// Human-readable targeted capture requests; never interpret candidate pixels as tiles.
function captureInstructions(kind){
 return {'conflict':'Show the existing movement conflict; walk up to the disputed tile and show whether entry succeeds.','portal review':'Show the approach, transition and destination area/floor label.','capture gap':'Show the listed missing tiles from a reachable nearby position; no need to step on every tile.','observed review':'Review existing movement footage first; only recapture if the terrain or position remains unclear.','terrain review':'Review existing imagery first; only record if terrain, access or passability remains unclear.'}[kind]||'Review existing evidence first.';
}
function captureText(q){
 const out=['PokeMMO targeted map review', [q.region,q.area,q.floor].filter(Boolean).join(' / '),'Map revision: '+(q.revision??'not recorded'),'Grid: '+q.cols+' columns × '+q.rows+' rows. Coordinates are 1-based from the upper-left.','Review existing footage first; these are review targets, not safe walking instructions.'];
 for(const t of q.tasks){out.push('', 'Priority '+t.priority+' | '+t.kind+' | '+t.count+' tiles',t.tileSpans.map(s=>'Row '+s.row+': column '+s.from+(s.to===s.from?'':'–'+s.to)).join('; '),captureInstructions(t.kind));}
 return out.join('\n');
}
function landmarkRequests(route){
 return (route.visualMapEvidence?.panelDetails||[]).flatMap(p=>(p.landmarks||[]).filter(m=>Number.isFinite(m.x)&&Number.isFinite(m.y)&&m.x>=0&&m.x<p.width&&m.y>=0&&m.y<p.height).map((m,i)=>({id:route.id+':'+p.id+':'+(i+1),region:route.region,area:route.name,floor:p.label,label:m.label,kind:m.kind,sourcePixel:{x:m.x,y:m.y,width:p.width,height:p.height},tile:null,instruction:/stairs|exit|door/i.test(m.kind)?'Show the approach, crossing if accessible, and destination area/floor.':/obstacle/i.test(m.kind)?'Show adjacent ground and whether the obstacle blocks movement; do not force access.':'Show the object and nearby ground; interact only if appropriate. Preserve one-time choices.',status:'Review existing footage first; source landmark only, game tile unverified'})));
}
// Source-relative owner review queue, separate from game completion and verified geometry.
const ownerRequests=[{"id":"U-001","route":"unova:icirrus-city","zone":"Icirrus Gym / first visit","priority":1,"action":"Before seventh badge if still available: show entrance, each puzzle turn and trainer approach, and path to leader; no full battle needed."},{"id":"U-002","route":"unova:icirrus-city","zone":"West of Pokémon Center","priority":2,"action":"Show ground and approach to source-listed Max Potion and Rare Candy area. No need to reproduce collected items."},{"id":"U-003","route":"unova:icirrus-city","zone":"Eastern cliff by windmill","priority":2,"action":"Show current-season access to cliff and nearby ground; do not assume another season is accessible."},{"id":"U-004","route":"unova:icirrus-city","zone":"Southern windmill / eastern trees","priority":2,"action":"Show terrain, tree boundary and approach to source-listed TinyMushroom area."},{"id":"U-005","route":"unova:twist-mountain","zone":"Icirrus-side entrance","priority":2,"action":"Show both sides of transition and area label; no entire mountain walk."},{"id":"U-006","route":"unova:route-7","zone":"Eastern elevated walkway","priority":3,"action":"Show entry and exit, direction toward Twist Mountain, nearby ground if accessible."},{"id":"U-007","route":"unova:celestial-tower","zone":"1F–4F and rooftop stairs","priority":3,"action":"Show unresolved stair approaches and destination labels; existing footage first, no entire floor walk."}];
ownerRequests.push({id:"U-008",route:"unova:dragonspiral-tower",zone:"Outside opening, entry bridge and eastern shore",priority:2,action:"Review the received recording for Surf departure and landing tiles; do not repeat unless exact calibration remains unresolved."},{id:"U-009",route:"unova:dragonspiral-tower",zone:"Interior floor transitions and story rooms",priority:2,action:"When naturally reached, show floor labels, stair approach and landing, story-only trainer approaches and branching paths. No need to revisit completed battles."});
// Source-listed next-story targets; independent of the already-received capture batch.
const relicCaptureTargets=[
 {id:'U-010',route:'unova:route-4',zone:'West branch toward Desert Resort',note:'Source-listed western connection; no global tile coordinates.',action:'Only if the approach is still unrecorded during natural travel, show the branch, gate or boundary and destination HUD.'},
 {id:'U-011',route:'unova:desert-resort',zone:'Narrow entrance sector and inner desert gate',note:'Supplied Desert Resort PDF p.1 describes a distinct entry sector and inner desert.',action:'Show approach and both sides of the gate, not every desert tile.'},
 {id:'U-012',route:'unova:desert-resort',zone:'Northern castle approach and western exit tower',note:'Source describes statues at the northern entrance and a separate western exit tower; event access unverified.',action:'Show the entrance you naturally use and nearby landmarks. Do not awaken statues solely to record.'},
 {id:'U-013',route:'unova:relic-castle',zone:'1F fossil giver and sand trap approaches',note:'Existing source record lists alternative fossil gifts and sand trap mechanics; in-game rules pending.',action:'If still available, show the fossil choice once and normal safe trap-edge approach. Never select the other fossil just for evidence.'},
 {id:'U-014',route:'unova:relic-castle',zone:'B1F–B5F actual floor changes and story battles',note:'New recording HUD confirms B1F–B5F, including story chamber and return to inner Desert Resort. Exact transition tiles and reusable exit path unknown.',action:'Footage already received. Review recorded landmarks and battle segments; do not request replay of completed story events.'},
 {id:'U-015',route:'unova:relic-castle',zone:'Lowest-floor maze and postgame return routes',note:'Source-listed postgame access; not part of current story recording request.',action:'Deferred until naturally unlocked; no repeat or character restart.'}
];
// Owner recordings reviewed on 2026-12-01. Text-only landmarks; no game imagery or personal identifiers.
const decemberRecordingEvidence=[{"clip":"RC-A","duration":69.766667,"area":"Relic Castle","observations":[{"at":0,"zone":"B1F","note":"Floor HUD, square stairwell opening with low surround, adjacent stair flight and sandy chamber."},{"at":10,"zone":"B2F","note":"Floor HUD, stair landing, central sand pit and two visible trainer figures."},{"at":20,"zone":"B3F","note":"Floor HUD, sand pit west of chamber, trainer near wall and visible item-like marker behind wall; exact identity unverified."},{"at":40,"zone":"B3F","note":"Additional lower sand pit and chamber boundaries visible."},{"at":50,"zone":"Battle","note":"Krokorok Lv. 37 visible; trainer identity and full roster not established by this frame."}]},{"clip":"RC-B","duration":677.666667,"area":"Relic Castle / Desert Resort","observations":[{"at":0,"zone":"B3F","note":"Sandy room, two sand-pit surfaces and trainer visible."},{"at":60,"zone":"B3F","note":"Same floor after battle; multiple sand passages and trainer positions visible."},{"at":120,"zone":"B3F","note":"Trainer dialogue before battle."},{"at":300,"zone":"B3F","note":"Floor HUD after battle; trainer near west sand pit."},{"at":310,"zone":"B4F","note":"Floor HUD establishes next basement floor."},{"at":340,"zone":"B4F","note":"Floor HUD before further story battles."},{"at":485,"zone":"B4F","note":"Floor HUD after battles."},{"at":490,"zone":"B5F","note":"Floor HUD establishes a fifth basement floor, not just four."},{"at":495,"zone":"B5F","note":"Alder dialogue in chamber with large staircase."},{"at":630,"zone":"B5F","note":"Final chamber and staircase still visible."},{"at":635,"zone":"Desert Resort (Inner)","note":"Destination HUD and Alder dialogue after story sequence; not proof of a reusable exit path."},{"at":655,"zone":"Story call","note":"Professor directs player to museum in Nacrene City."},{"at":675,"zone":"Desert Resort (Inner)","note":"Destination HUD confirms inner resort and sandstorm."}]},{"clip":"DC-A","duration":62.4,"area":"Unova Route 3 daycare","observations":[{"at":0,"zone":"Egg Incubators","note":"Three columns by four rows, five visible incubator icons, separate upper-left slot, Remove All and Fill All."},{"at":2,"zone":"Egg Incubators","note":"Fill All reports no egg in PC; no active egg, duration or pause behavior observed."},{"at":20,"zone":"PC","note":"PC storage interface visible."},{"at":30,"zone":"Route 3","note":"Daycare NPC outside building explains that two Pokémon are kept in exchange for an egg."},{"at":56,"zone":"Breeding","note":"Breeding interface opened; no completed pairing or confirmed fee."}]}];
// Sampled floor chronology is evidence for review, NOT a directional passage or collision graph.
function recordingFloorReview(routeId,clips=decemberRecordingEvidence){
 const spec={'unova:relic-castle':{ids:['RC-A','RC-B'],expected:['1F','B1F','B2F','B3F','B4F','B5F'],accept:z=>/^B[1-9][0-9]*F$|^1F$/.test(z)},'unova:desert-resort':{ids:['RC-B'],expected:['Desert Resort (Inner)'],accept:z=>z==='Desert Resort (Inner)'},'unova:route-3':{ids:['DC-A'],expected:['Route 3','Egg Incubators','PC','Breeding'],accept:z=>['Route 3','Egg Incubators','PC','Breeding'].includes(z)}}[routeId];
 if(!spec)return null;
 const rows=[],windows=[],seen=new Set();
 for(const c of clips.filter(c=>spec.ids.includes(c.clip))){
  if(seen.has(c.clip)||!Number.isFinite(c.duration)||c.duration<=0||!Array.isArray(c.observations))throw Error('Invalid recording reference');
  seen.add(c.clip);let previous=null,last=-1;
  for(const x of c.observations){
   if(!Number.isFinite(x.at)||x.at<0||x.at>c.duration||x.at<last||typeof x.zone!=='string'||typeof x.note!=='string')throw Error('Invalid recording observation');
   last=x.at;
   if(!spec.accept(x.zone))continue;
   const row={clip:c.clip,at:x.at,zone:x.zone,note:x.note,tile:null};
   rows.push(row);
   if(previous&&previous.zone!==row.zone)windows.push({clip:c.clip,from:previous.zone,to:row.zone,start:previous.at,end:row.at,kind:'Sampled change of observed zone',passageVerified:false,reverseVerified:false,tile:null});
   previous=row;
  }
 }
 const zones=[...new Set(rows.map(x=>x.zone))],coverage=[...new Set([...spec.expected,...zones])].map(zone=>{const references=rows.filter(x=>x.zone===zone);return {zone,observed:references.length>0,references,tile:null}});
 return {routeId,coverage,windows,rows,notice:'Sampled chronology only; intervening movement, battles or menus are not resolved. No passage, reverse route or exact coordinates inferred.'};
}
// Readiness for recorded zones is independent of source-list completion and routing.
function recordedZoneReadiness(routes,maps,T){
 if(!Array.isArray(routes)||!Array.isArray(maps)||!T?.validate)throw Error('Invalid readiness inputs');
 const rows=[];
 for(const r of routes){
  const review=recordingFloorReview(r.id);if(!review)continue;
  // PC, incubators, and battle interfaces are workflow evidence, not map floors.
  const zones=review.coverage.filter(z=>!['Egg Incubators','PC','Breeding'].includes(z.zone));
  for(const z of zones){
   const exact=maps.filter(m=>m.region===r.region&&m.title===r.name&&(m.floor||'')===z.zone);
   const local=exact.map(m=>{
    let tiles=0,classified=0,invalid=false;
    if(m.tileGrid)try{const g=T.validate(m.tileGrid);tiles=g.cells.length;classified=g.cells.filter(c=>c!=='unknown').length}catch{invalid=true}
    return {id:m.id,tiles,classified,invalid,localCandidate:!!m.candidateEvidence};
   });
   const status=local.length>1?'Multiple exact-label maps — review':local.length===0?(z.observed?'Recording evidence only':'Check earlier source evidence'):local[0].invalid?'Invalid grid — review':local[0].tiles===0?'Image imported — grid needed':local[0].classified<local[0].tiles?'Terrain classification pending':local[0].localCandidate?'Local surface classified — floor alignment pending':'Grid classified — verify alignment and traversal';
   const next=local.length===0?(z.observed?'Use retained source image or existing footage before requesting another recording.':'Review earlier sources before requesting a targeted capture.'):local.length>1?'Resolve map variants manually.':local[0].invalid?'Repair grid before using it.':local[0].tiles===0?'Calibrate the image grid.':local[0].classified<local[0].tiles?'Review unknown terrain cells.':'Verify collision, interaction positions and directed connections independently.';
   rows.push({routeId:r.id,area:r.name,region:r.region,zone:z.zone,observed:z.observed,samples:z.references.length,local,status,next,routeVerified:false});
  }
 }
 return {rows,summary:{zones:rows.length,observed:rows.filter(x=>x.observed).length,withMaps:rows.filter(x=>x.local.length).length,withClassifiedGrid:rows.filter(x=>x.local.length===1&&x.local[0].tiles>0&&x.local[0].classified===x.local[0].tiles).length},notice:'Exact area and zone labels only. Recorded footage, a classified grid and a verified route are different evidence levels. No automatic map association, completion, or walking link.'};
}
// Task list generated from current map evidence; no task can promote a recording to a verified route.
function recordedReviewQueue(routes,maps,T,R,checks={},links=[]){
 const readiness=recordedZoneReadiness(routes,maps,T),rows=[],byId=new Map(routes.map(r=>[r.id,r])),mapById=new Map(maps.map(m=>[m.id,m])),seen=new Set();
 const add=(r,zone,kind,key,label,extra={})=>{const id=JSON.stringify([r.id,zone,kind,key]);if(seen.has(id))return;seen.add(id);rows.push({id,routeId:r.id,area:r.name,region:r.region,zone,kind,label,...extra})};
 for(const z of readiness.rows){
  const r=byId.get(z.routeId),m=z.local.length===1?mapById.get(z.local[0].id):null;
  if(!m){add(r,z.zone,z.local.length?'resolve-map':'source-review','map',z.status,{note:z.next,mapIds:z.local.map(x=>x.id),recorded:z.observed});continue}
  if(!z.local[0].tiles||z.local[0].invalid){add(r,z.zone,'grid-review',m.id,z.status,{mapIds:[m.id],note:z.next});continue}
  const g=T.validate(m.tileGrid),spans=[];
  for(let i=0;i<g.cells.length;i++){if(g.cells[i]!=='unknown')continue;const row=Math.floor(i/g.cols)+1,col=i%g.cols+1,last=spans.at(-1);if(last&&last.row===row&&last.to===col-1)last.to=col;else spans.push({row,from:col,to:col})}
  if(spans.length)add(r,z.zone,'terrain-review',m.id,(g.cells.length-z.local[0].classified)+' unknown terrain tiles',{mapIds:[m.id],spans,revision:g.revision??null,note:'Classify using existing imagery; do not assume a traversable surface.'});
  add(r,z.zone,'alignment-review',m.id,z.local[0].localCandidate?'Verify local surface alignment':'Verify floor geometry and collision',{mapIds:[m.id],note:'Classification alone does not establish complete floor geometry or collision.'});
 }
 const covered=new Set(readiness.rows.map(z=>JSON.stringify([z.routeId,z.zone])));
 const eligible=routes.filter(r=>recordingFloorReview(r.id));
 for(const x of R.objectiveCoverage(eligible,maps,checks,T).rows){
  const c=R.checkpoint(eligible,x.key);if(!c||!covered.has(JSON.stringify([c.route.id,c.entry.floor])))continue;
  if(x.status==='Reviewed interaction tile'&&!x.conflict)continue;
  add(c.route,c.entry.floor,'objective-review',x.key,x.name,{objectiveKey:x.key,mapIds:x.mapId?[x.mapId]:[],note:x.status+(x.done?' · Checklist already complete; map evidence is independent.':'')+(x.excluded?' · Alternative choice; do not repeat the event.':'')+(x.conflict?' · Resolve alternative choice conflict.':''),identityUnknown:c.entry.identityUnknown===true});
 }
 for(const w of recordedPassageWindows(eligible,maps,T,links)){
  if(w.valid&&!w.stale)continue;
  const r=byId.get(w.routeId);
  add(r,w.from,'passage-review',JSON.stringify([w.clip,w.start,w.end,w.to]),w.from+' → '+w.to,{recording:{clip:w.clip,start:w.start,end:w.end},mapIds:[...new Set([...w.fromOptions,...w.toOptions].map(x=>x.ref.mapId))],note:(w.stale?'Previously linked evidence changed; recheck exact endpoints before using this passage.':'Review the retained interval for approach and destination. Sampled chronology is not a verified passage; do not infer reverse access.')+(w.detail?' '+w.detail.mechanism+' · '+w.detail.first+'–'+w.detail.last+'s. '+w.detail.departure+' '+w.detail.arrival:'')});
 }
 const counts={};for(const x of rows)counts[x.kind]=(counts[x.kind]||0)+1;
 return {rows,counts,notice:'Generated review tasks, not player objectives or a completion percentage. Existing footage first. No task changes map geometry, route links or game progress.'};
}
// Local review decisions do not establish route verification or game completion.
const reviewDecisionStates=['Evidence reviewed','Needs retained source','Needs in-game verification','Deferred'];
function reviewTaskSignature(task,maps){
 const local=(task.mapIds||[]).map(id=>{const m=maps.find(x=>x.id===id);if(!m)return [id,null];const g=m.tileGrid;return [id,m.region,m.title,m.floor||'',m.width??null,m.height??null,g?.revision??null,g?.cols??null,g?.rows??null,g?.cells?.join('|')??null,JSON.stringify(g?.portals||[]),JSON.stringify((m.markers||[]).map(p=>[p.kind,p.label,p.x,p.y,p.routeCheckpoint??null]))]});
 const raw=JSON.stringify([task.id,task.label,task.note,task.spans??null,task.recording??null,task.identityUnknown??false,local]);
 let h1=2166136261,h2=5381;for(let i=0;i<raw.length;i++){const c=raw.charCodeAt(i);h1=Math.imul(h1^c,16777619)>>>0;h2=(Math.imul(h2,33)^c)>>>0}
 return raw.length+':'+h1.toString(16)+':'+h2.toString(16);
}
function validateReviewDecisions(records){
 if(!Array.isArray(records)||records.length>500)throw Error('Invalid review decision collection');
 const by=new Map();for(const r of records){if(!r||typeof r.id!=='string'||!r.id||r.id.length>2000||by.has(r.id)||typeof r.signature!=='string'||!/^\d+:[0-9a-f]{1,8}:[0-9a-f]{1,8}$/.test(r.signature)||!['area','zone','label','kind'].every(k=>typeof r[k]==='string'&&r[k].trim()&&r[k].length<=500)||!reviewDecisionStates.includes(r.state)||typeof r.note!=='string'||!r.note.trim()||r.note.length>500||!Number.isFinite(r.at)||r.at<=0)throw Error('Invalid or duplicate review decision');by.set(r.id,r)}
 return by;
}
function reviewDecisionRows(queue,maps,records=[]){
 const by=validateReviewDecisions(records);
 const rows=queue.rows.map(t=>{const saved=by.get(t.id)||null,signature=reviewTaskSignature(t,maps),current=!!saved&&saved.signature===signature;return {...t,signature,saved,current,reviewState:current?saved.state:saved?'Evidence changed — review again':'Not reviewed'}});
 const active=new Set(rows.map(t=>t.id));return {rows,archived:records.filter(r=>!active.has(r.id)),current:rows.filter(t=>t.current).length,stale:rows.filter(t=>t.saved&&!t.current).length};
}
function saveReviewDecision(queue,maps,records,input,now=Date.now()){
 const review=reviewDecisionRows(queue,maps,records),task=review.rows.find(t=>t.id===input.id),note=String(input.note||'').trim();
 if(!task||input.signature!==task.signature||input.confirmed!==true||!reviewDecisionStates.includes(input.state)||!note||note.length>500||!Number.isFinite(now)||now<=0)throw Error('Review current task, choose a state and enter an evidence note');
 const next={id:task.id,signature:task.signature,state:input.state,note,at:now,area:task.area,zone:task.zone,label:task.label,kind:task.kind};
 if(records.length>=500&&!records.some(x=>x.id===task.id))throw Error('Review record limit reached; export or clear old review records first');
 return [...records.filter(x=>x.id!==task.id),next];
}
function removeArchivedReview(queue,maps,records,id,confirmed){
 const q=reviewDecisionRows(queue,maps,records);if(confirmed!==true||!q.archived.some(r=>r.id===id))throw Error('Only explicitly confirmed archived review records can be removed');
 return records.filter(r=>r.id!==id);
}
function reviewDecisionExport(queue,maps,records){
 const q=reviewDecisionRows(queue,maps,records);return {format:'pokemmo-recorded-map-review',version:1,notice:'Private review notes only; not route verification or game completion.',active:q.rows.map(({id,area,zone,kind,label,reviewState,saved})=>({id,area,zone,kind,label,reviewState,saved})),archived:q.archived};
}
// A sampled zone change is not a route. Create a link only after explicit endpoint and passage review.
// Direct re-review of original 1112 × 512 recordings, sampled every 0.5 seconds near transitions.
// Pixel anchors are approximate frame-local positions, not tile coordinates or map associations.
const relicPassageDetails=[{"clip":"RC-A","from":"B1F","to":"B2F","first":6,"last":7.5,"mechanism":"Unresolved stairwell transition","departure":"Adjacent to square stairwell opening on raised sandy platform; separate stair flight on right. Fade starts by 6.5s.","arrival":"7.5s: player beside stair flight, right of square stairwell on B2F. Exact crossing trigger not visible in sampled frames.","direction":"Not established","anchors":[]},{"clip":"RC-A","from":"B2F","to":"B3F","first":13,"last":16.5,"mechanism":"Observed sand-trap descent","departure":"13–14s: player approaches dark sand pit from screen-left in the enclosed lower chamber; 15s exclamation; B3F HUD at 16s during fade.","arrival":"16.5s: player on circular sand marking under horizontal wall, to screen-right of trainer; another pit and visible item-like object to left.","direction":"Screen-left toward pit center; cardinal direction uncalibrated","anchors":[{"at":14,"floor":"B2F","kind":"Trap center candidate","x":556,"y":262},{"at":16.5,"floor":"B3F","kind":"Landing candidate","x":556,"y":263}]},{"clip":"RC-B","from":"B3F","to":"B4F","first":303,"last":306,"mechanism":"Observed sand-trap descent","departure":"303s: player on screen-right edge of pit in left chamber; 304s exclamation over pit, trainer above/right, narrow separating wall to right. B4F HUD by 305.5s.","arrival":"306s: player on round sand marking to right of two adjacent trainers, with a separate dark pit to left and a corridor to right.","direction":"Screen-right toward pit center; cardinal direction uncalibrated","anchors":[{"at":304,"floor":"B3F","kind":"Trap center candidate","x":556,"y":262}]},{"clip":"RC-B","from":"B4F","to":"B5F","first":485,"last":490,"mechanism":"Observed sand-trap descent","departure":"485–487.5s: moves from paired trainers toward dark pit at left of chamber; 488–489s exclamation over pit. B5F HUD at 489.5s during fade.","arrival":"490s: circular sand landing mark in wide story chamber; broad stairway at left, two story figures toward rear wall.","direction":"Screen-right toward pit center; cardinal direction uncalibrated","anchors":[]}];
// Hand-traced approximate source-frame geometry. No original artwork, no rectification or tile calibration.
const relicFrameGeometry=[{"id":"rc-b1-platform","floor":"B1F","clip":"RC-A","window":[6,6],"label":"Raised stairwell platform and side stair flight","regions":[{"kind":"sand","label":"Lower chamber visible floor","points":[[0,363],[389,363],[631,359],[633,193],[804,194],[776,294],[923,294],[947,354],[954,511],[0,511]]},{"kind":"raised","label":"Raised sandy platform","points":[[421,194],[614,194],[627,350],[396,351]]},{"kind":"opening","label":"Square stairwell opening","points":[[442,232],[531,232],[518,287],[436,286]]},{"kind":"wall","label":"Stairwell rim, north","points":[[425,208],[538,208],[537,229],[419,232]]},{"kind":"wall","label":"Stairwell rim, west","points":[[425,208],[443,228],[436,288],[411,309]]},{"kind":"wall","label":"Stairwell rim, south","points":[[411,288],[536,288],[535,310],[410,310]]},{"kind":"stairs","label":"Separate staircase to screen-right","points":[[764,227],[918,148],[948,215],[903,292],[780,292]]},{"kind":"wall","label":"Back wall and west boundary","points":[[385,100],[920,100],[936,146],[805,193],[422,194],[396,351],[354,346]]},{"kind":"wall","label":"West chamber boundary","points":[[0,276],[353,275],[396,351],[0,364]]}],"marks":[{"kind":"player","label":"Player foot position on raised platform","x":556,"y":259},{"kind":"rock","label":"Visible rock; movement not tested","x":269,"y":404}]},{"id":"rc-b2-drop","floor":"B2F","clip":"RC-A","window":[13,14],"label":"Sand-trap chamber before descent","regions":[{"kind":"sand","label":"Visible sandy chamber","points":[[372,0],[540,0],[541,148],[769,148],[804,281],[306,281]]},{"kind":"wall","label":"Left chamber wall","points":[[317,0],[372,0],[306,281],[239,281]]},{"kind":"wall","label":"Interior wall","points":[[540,5],[801,45],[796,149],[541,149]]},{"kind":"wall","label":"Right chamber boundary","points":[[801,45],[873,281],[804,281],[769,148]]},{"kind":"wall","label":"Near wall edge","points":[[239,281],[873,281],[895,303],[218,303]]},{"kind":"trap","label":"Visible dark sand-pit extent; trigger tile unknown","points":[[475,176],[625,176],[655,222],[649,280],[460,280],[455,227]]}],"marks":[{"kind":"trainer","label":"Visible trainer, identity unresolved","x":378,"y":123},{"kind":"player","label":"Observed player at pit","x":556,"y":260}]},{"id":"rc-b3-landing","floor":"B3F","clip":"RC-A","window":[16.5,16.5],"label":"Landing chamber and adjacent pit","regions":[{"kind":"sand","label":"Visible landing chamber","points":[[350,222],[680,219],[730,511],[336,511],[357,394],[294,341],[159,340],[169,245],[148,222]]},{"kind":"wall","label":"Rear wall","points":[[306,130],[715,130],[684,220],[334,220]]},{"kind":"wall","label":"Right chamber boundary","points":[[715,130],[773,511],[730,511],[684,220]]},{"kind":"wall","label":"Interior barrier","points":[[283,339],[310,341],[357,394],[323,511],[263,511]]},{"kind":"trap","label":"Visible dark pit at screen-left","points":[[190,251],[315,251],[339,291],[328,340],[166,340],[164,291]]},{"kind":"landing","label":"Circular landing marking","points":[[523,242],[589,241],[619,277],[604,310],[551,333],[506,303],[495,270]]},{"kind":"trap","label":"Partially visible lower pit","points":[[386,420],[548,420],[572,453],[581,511],[359,511],[369,450]]}],"marks":[{"kind":"trainer","label":"Trainer near rear wall","x":376,"y":253},{"kind":"player","label":"Player on landing marking","x":556,"y":260},{"kind":"item","label":"Visible item-like object; identity unresolved","x":243,"y":460}]},{"id":"rc-b3-drop","floor":"B3F","clip":"RC-B","window":[303,304],"label":"West trap chamber and separated corridor","regions":[{"kind":"sand","label":"West chamber floor","points":[[300,140],[644,140],[670,280],[205,280]]},{"kind":"wall","label":"West chamber wall","points":[[279,43],[326,139],[205,280],[170,280]]},{"kind":"wall","label":"Rear wall","points":[[278,38],[650,39],[644,142],[301,142]]},{"kind":"wall","label":"Divider / void boundary","points":[[680,125],[758,125],[808,281],[690,281]]},{"kind":"wall","label":"Near wall edge","points":[[170,280],[690,280],[713,300],[152,300]]},{"kind":"trap","label":"Dark pit used in descent","points":[[475,176],[626,176],[650,225],[650,280],[459,280],[452,230]]},{"kind":"sand","label":"Separate eastern visible corridor","points":[[777,74],[946,74],[866,230],[901,280],[808,280]]},{"kind":"landing","label":"Round sand marking at screen-right","points":[[993,89],[1051,87],[1093,123],[1073,154],[1010,150],[978,122]]}],"marks":[{"kind":"rock","label":"Visible rock","x":317,"y":159},{"kind":"trainer","label":"Trainer above pit","x":594,"y":180},{"kind":"trainer","label":"Trainer in eastern corridor","x":850,"y":150},{"kind":"player","label":"Player at trap center","x":556,"y":260}]},{"id":"rc-b4-landing","floor":"B4F","clip":"RC-B","window":[306,306],"label":"Landing chamber with paired trainers","regions":[{"kind":"sand","label":"Visible chamber floor","points":[[262,191],[662,193],[680,339],[211,339]]},{"kind":"wall","label":"Back wall","points":[[222,112],[679,110],[662,192],[259,192]]},{"kind":"wall","label":"Left wall","points":[[222,112],[259,192],[211,339],[155,339]]},{"kind":"wall","label":"Right boundary / raised wall edge","points":[[662,193],[678,193],[693,339],[680,339]]},{"kind":"trap","label":"Separate dark sand pit","points":[[267,220],[397,220],[421,270],[407,339],[230,339],[229,285]]},{"kind":"landing","label":"Circular landing mark","points":[[522,241],[588,241],[619,274],[605,311],[553,332],[506,306],[495,272]]},{"kind":"sand","label":"Visible eastern passage","points":[[684,65],[803,66],[854,192],[942,194],[951,339],[694,339],[678,193]]},{"kind":"wall","label":"Near wall edge","points":[[155,339],[951,339],[951,357],[141,357]]}],"marks":[{"kind":"trainer","label":"First adjacent trainer","x":451,"y":224},{"kind":"trainer","label":"Second adjacent trainer","x":486,"y":224},{"kind":"player","label":"Player on landing marking","x":556,"y":260},{"kind":"item","label":"Visible item-like object in upper corridor","x":736,"y":107}]},{"id":"rc-b4-drop","floor":"B4F","clip":"RC-B","window":[488,489],"label":"Dark pit west of paired trainers","regions":[{"kind":"sand","label":"Visible sandy chamber","points":[[459,145],[889,145],[953,281],[440,281]]},{"kind":"wall","label":"Rear chamber wall","points":[[437,42],[946,43],[889,145],[459,145]]},{"kind":"wall","label":"Left wall","points":[[429,43],[459,145],[440,281],[407,281]]},{"kind":"wall","label":"Near wall edge","points":[[407,281],[953,281],[954,303],[389,303]]},{"kind":"trap","label":"Dark pit used for descent","points":[[477,176],[624,176],[651,223],[652,281],[459,281],[455,227]]},{"kind":"landing","label":"Separate circular sand marking","points":[[770,191],[826,190],[856,220],[854,251],[807,273],[759,249],[751,221]]}],"marks":[{"kind":"player","label":"Player in dark pit","x":556,"y":260},{"kind":"trainer","label":"First adjacent trainer","x":679,"y":237},{"kind":"trainer","label":"Second adjacent trainer","x":719,"y":237}]},{"id":"rc-b5-story","floor":"B5F","clip":"RC-B","window":[490,490],"label":"Story chamber with broad staircase","regions":[{"kind":"sand","label":"Visible story chamber floor","points":[[385,137],[889,137],[955,278],[1016,382],[1062,418],[193,418],[271,138]]},{"kind":"wall","label":"Back wall","points":[[415,0],[969,0],[888,138],[426,138]]},{"kind":"wall","label":"Left wall","points":[[212,0],[271,0],[271,137],[193,418],[48,418]]},{"kind":"wall","label":"Right wall","points":[[969,0],[1111,196],[1111,419],[1062,418],[889,137]]},{"kind":"stairs","label":"Broad staircase","points":[[270,0],[410,0],[426,135],[271,137]]},{"kind":"stone","label":"Visible stone strip at base of staircase","points":[[270,137],[382,137],[391,170],[349,215],[338,264],[298,309],[257,351],[218,418],[193,418]]},{"kind":"landing","label":"Circular sand landing mark","points":[[523,241],[589,241],[619,277],[604,310],[551,333],[506,303],[495,270]]},{"kind":"wall","label":"Near chamber boundary","points":[[48,418],[1062,418],[1104,447],[22,447]]}],"marks":[{"kind":"npc","label":"Story figure near rear wall","x":554,"y":130},{"kind":"npc","label":"Second story figure near rear wall","x":651,"y":150},{"kind":"player","label":"Player on landing marking","x":556,"y":260}]}];
const geometryKinds={sand:'#c6a16a',raised:'#dfc58a',wall:'#5c493b',opening:'#23272b',stairs:'#9b8467',trap:'#9e6b35',landing:'#d6aa54',stone:'#aaa59a',player:'#38bdf8',trainer:'#ef4444',npc:'#a78bfa',item:'#f97316',rock:'#666666'};
function recordedGeometry(routeId){
 if(routeId!=='unova:relic-castle')return [];
 const valid=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<1112&&y>=0&&y<512;
 return relicFrameGeometry.map(f=>{
  if(!/^B[1-5]F$/.test(f.floor)||!f.regions.every(p=>Object.hasOwn(geometryKinds,p.kind)&&p.points.length>=3&&p.points.every(([x,y])=>valid(x,y)))||!f.marks.every(p=>Object.hasOwn(geometryKinds,p.kind)&&valid(p.x,p.y)))throw Error('Invalid source-frame trace');
  return {...f,width:1112,height:512,coordinateSpace:'source-frame pixels',tileVerified:false,globalCoordinates:null,walkable:false};
 });
}
// Supplemental 2026-12-01 owner footage. Only derived observations and
// hand-traced screen coordinates; no screenshots, video or player identifiers.
function relicSupplementalEvidence(routeId){
 if(routeId!=='unova:relic-castle')return null;
 const clips=[{id:'RC-C',duration:404.233333,width:1112,height:512,fps:30},{id:'RC-D',duration:357.866667,width:1112,height:512,fps:30}];
 const observations=[
  {id:'rc-c-entry',clip:'RC-C',floor:'1F',start:6,end:6,kind:'geometry',label:'Entrance chamber',note:'Sand pit and entrance stair visible.'},
  {id:'rc-c-descent',clip:'RC-C',floor:'B1F',start:27,end:30,kind:'transition',label:'1F to B1F',note:'1F pit scene followed by B1F landing scene. Exact trigger and landing tiles unresolved.'},
  {id:'rc-c-revive',clip:'RC-C',floor:'B1F',start:30,end:40,kind:'item',label:'Revive',note:'Visible item at 30s; acquisition message at 37–38s and Medicine Case message at 40s.',quantity:1,acquisitionObserved:true},
  {id:'rc-c-fossil',clip:'RC-C',floor:'1F',start:165,end:220,kind:'choice',label:'Fossil backpacker',note:'Cover Fossil and Plume Fossil offered in menu; Plume Fossil acquisition at 217–218s and Key Items Case message at 219–220s.',options:['Cover Fossil','Plume Fossil'],observedChoice:'Plume Fossil',acquisitionObserved:true},
  {id:'rc-c-plasma',clip:'RC-C',floor:'B1F',start:240,end:250,kind:'trainer',label:'Lower chamber encounter approach',note:'Two non-player-looking figures, stairs and pit visible. Individual identities and sight ranges unresolved.'},
  {id:'rc-c-hyper',clip:'RC-C',floor:'B2F',start:395,end:400,kind:'item',label:'Hyper Potion',note:'Found message at 397–399s; Medicine Case message at 400s. Exact pickup tile unresolved.',quantity:1,acquisitionObserved:true},
  {id:'rc-d-grunt-a',clip:'RC-D',floor:'B2F',start:39,end:102,kind:'battle',label:'Team Plasma Grunt encounter A',note:'Dialogue then Watchog and Scraggy battle; win screen at 102s.',species:['Watchog','Scraggy']},
  {id:'rc-d-grunt-b',clip:'RC-D',floor:'B2F',start:110,end:195,kind:'battle',label:'Team Plasma Grunt encounter B',note:'Separate dialogue and challenge screen at 115s; Garbodor observed and win screen at 195s.',species:['Garbodor']},
  {id:'rc-d-fire-spin',clip:'RC-D',floor:'B2F',start:201,end:204,kind:'item',label:'TM - Fire Spin',note:'Visible Poké Ball item at 201s; acquisition message at 204s.',quantity:1,acquisitionObserved:true},
  {id:'rc-d-cofagrigus',clip:'RC-D',floor:'B2F',start:265,end:265,kind:'encounter',label:'Wild Cofagrigus',note:'Wild encounter observed; winter table separately recorded at 270s.'}
 ];
 const frames=[
  {id:'rc-c-1f-fossil',clip:'RC-C',floor:'1F',at:135,window:[135,135],label:'Entrance floor: paired sand pits and stair opening',regions:[
   {kind:'sand',label:'Approximate visible left chamber',points:[[282,122],[443,122],[441,197],[410,344],[181,344]]},
   {kind:'sand',label:'Approximate visible right chamber',points:[[530,122],[837,117],[947,98],[947,362],[530,362]]},
   {kind:'trap',label:'Left pit silhouette',points:[[309,157],[399,153],[435,180],[424,241],[394,270],[279,258],[273,215]]},
   {kind:'trap',label:'Right pit silhouette',points:[[634,170],[743,169],[779,208],[800,280],[756,309],[642,298],[619,253]]},
   {kind:'opening',label:'Stair opening',points:[[315,361],[410,361],[410,444],[289,444]]},
   {kind:'wall',label:'Central separating wall',points:[[443,198],[527,198],[525,362],[490,362],[483,510],[414,510]]}
  ],marks:[{kind:'player',label:'Player approximate foot position',x:556,y:260},{kind:'npc',label:'Backpacker candidate beside central wall',x:427,y:285}]},
  {id:'rc-c-b1-revive',clip:'RC-C',floor:'B1F',at:30,window:[30,30],label:'Revive chamber and two circular markings',regions:[
   {kind:'sand',label:'Visible lower chamber',points:[[296,173],[602,173],[775,169],[804,222],[778,287],[810,375],[178,385]]},
   {kind:'landing',label:'Left circular marking',points:[[328,230],[359,214],[396,218],[420,246],[412,275],[374,287],[340,274]]},
   {kind:'landing',label:'Central circular marking',points:[[513,250],[548,239],[584,247],[605,276],[587,309],[551,320],[514,299]]},
   {kind:'opening',label:'Raised stairwell opening',points:[[617,83],[685,83],[685,120],[620,120]]}
  ],marks:[{kind:'rock',label:'Upper rock',x:519,y:199},{kind:'rock',label:'Lower-left rock',x:263,y:352},{kind:'player',label:'Player at central marking',x:555,y:260},{kind:'item',label:'Revive candidate before pickup',x:705,y:281}]},
  {id:'rc-c-b1-lower',clip:'RC-C',floor:'B1F',at:240,window:[240,240],label:'Lower chamber with stairs and pit',regions:[
   {kind:'sand',label:'Visible lower chamber floor',points:[[490,229],[586,229],[704,258],[699,121],[826,116],[944,363],[358,363],[492,328]]},
   {kind:'stairs',label:'Left stair silhouette',points:[[352,179],[491,251],[492,329],[339,241]]},
   {kind:'trap',label:'Visible pit silhouette',points:[[720,158],[793,149],[838,184],[858,253],[817,273],[724,259],[700,223]]}
  ],marks:[{kind:'player',label:'Player beside figure',x:555,y:261},{kind:'npc',label:'Nearby figure; role unconfirmed',x:597,y:261},{kind:'trainer',label:'Right figure; encounter identity unconfirmed',x:879,y:293}]},
  {id:'rc-d-b2-fire-spin',clip:'RC-D',floor:'B2F',at:201,window:[201,201],label:'Fire Spin chamber and southern pit',regions:[
   {kind:'sand',label:'Visible L-shaped floor around wall',points:[[275,55],[377,88],[365,141],[383,226],[624,226],[640,375],[151,412]]},
   {kind:'trap',label:'Southern pit silhouette',points:[[321,263],[430,257],[468,289],[480,361],[459,398],[306,402],[290,355]]},
   {kind:'wall',label:'Central wall and occluded interior',points:[[378,89],[734,90],[777,314],[650,314],[621,138],[366,138]]},
   {kind:'landing',label:'Eastern circular marking',points:[[765,153],[798,137],[832,145],[850,173],[838,196],[802,203],[775,185]]}
  ],marks:[{kind:'trainer',label:'Figure left of wall; identity unconfirmed',x:337,y:203},{kind:'player',label:'Player near visible item',x:555,y:262},{kind:'item',label:'TM - Fire Spin candidate before pickup',x:595,y:259}]}
 ].map(f=>({...f,width:1112,height:512,coordinateSpace:'source-frame pixels',tileVerified:false,globalCoordinates:null,walkable:false}));
 const encounter={clip:'RC-D',at:270,floor:'B2F',season:'Winter',rows:[
  {species:'Sandslash',method:'Cave',levels:'36–38',morning:10,day:10,night:5},
  {species:'Krokorok',method:'Cave',levels:'36–38',morning:35,day:35,night:10},
  {species:'Cofagrigus',method:'Cave',levels:'36–38',morning:50,day:50,night:80},
  {species:'Steelix',method:'Cave',levels:'41',condition:'Lure'},
  {species:'Sandslash',method:'Cave (horde icon)',levels:'34–35',rate:2.5},
  {species:'Krokorok',method:'Cave (horde icon)',levels:'34–35',rate:2.5},
  {species:'Crustle',method:'Rocks',levels:'39–41',rate:100}
 ],notice:'Transcribed from in-game Winter table; other seasons and horde size not inferred. Ordinary cave rows total 95% by time band; do not renormalize.'};
 return {clips,observations:observations.map(o=>({...o,tile:null,routeEnabled:false})),frames,encounter,notice:'Supplemental sampled evidence and approximate frame traces. Acquisition and battle evidence describes the recorded run only, not current profile progress. No global map, collision or exact tile positions inferred.'};
}
function recordedGeometrySvg(f){
 // Numbered marks refer to the accompanying legend. Coordinates validated by recordedGeometry().
 const svg=f.regions.map(p=>'<polygon points="'+p.points.map(q=>q.join(',')).join(' ')+'" fill="'+geometryKinds[p.kind]+'" stroke="#282828" stroke-width="2" opacity=".85"/>').join('')+
 f.marks.map((m,i)=>'<g><circle cx="'+m.x+'" cy="'+m.y+'" r="12" fill="'+geometryKinds[m.kind]+'" stroke="#fff" stroke-width="2"/><text x="'+m.x+'" y="'+(m.y+4)+'" text-anchor="middle" font-size="12" font-weight="bold" fill="#111">'+(i+1)+'</text></g>').join('');
 return '<svg viewBox="0 0 1112 512" role="img" aria-label="Approximate perspective frame trace; not a tile map" style="width:100%;height:auto;background:#181818;border-radius:6px">'+svg+'</svg>';
}
// Ground-plane quadrilaterals read from wall/floor intersections in the original trap frames.
// These are approximate rectangular patches, not full floors or verified tile extents.
const relicGroundPatches=[
 {id:'rc-b1-platform-ground',frame:'rc-b1-platform',at:6,elevation:'raised platform',corners:[[419,194],[616,194],[628,350],[397,350]],kinds:['raised'],masks:[{label:'Stairwell opening and rim; projected silhouette only',points:[[423,208],[538,208],[537,311],[410,311]]}],note:'Separate raised ground plane only; the opening and rim are masked, not assumed walkable. Lower chamber and side stairs excluded.'},
 {id:'rc-b2-drop-ground',frame:'rc-b2-drop',at:14,corners:[[347,146],[769,146],[802,280],[307,280]],note:'Between the near wall edge and rear interior wall base; western boundary follows wall/floor seam.'},
 {id:'rc-b3-drop-ground',frame:'rc-b3-drop',at:304,corners:[[300,145],[676,145],[669,278],[264,278]],note:'Western trap chamber only; the separate eastern corridor is excluded.'},
 {id:'rc-b4-landing-ground',frame:'rc-b4-landing',at:306,corners:[[259,194],[661,194],[678,339],[211,339]],note:'West landing chamber only; eastern corridor and its separate sand marking excluded.'},
 {id:'rc-b4-drop-ground',frame:'rc-b4-drop',at:488,corners:[[459,145],[889,145],[950,280],[441,280]],note:'Trap and paired trainer chamber; eastern corridor and raised walls excluded.'},
 {id:'rc-b5-story-ground',frame:'rc-b5-story',at:490,corners:[[270,138],[889,138],[1062,418],[151,418]],note:'Visible story chamber floor. Upper staircase and wall faces excluded; near-edge controls obscure some source imagery.',groundOverride:[{kind:'sand',label:'Approximate visible story chamber ground',points:[[270,138],[889,138],[1062,418],[151,418]]},{kind:'stone',label:'Stone strip beside staircase',points:[[270,138],[380,138],[391,174],[374,203],[341,215],[335,256],[316,289],[282,320],[250,360],[216,418],[151,418]]},{kind:'landing',label:'Circular landing marking',points:[[526,241],[588,241],[616,268],[602,308],[554,333],[507,307],[494,269]]}]}
];
// Solve eight homography coefficients by pivoted Gaussian elimination.
function planeTransform(corners){
 if(!Array.isArray(corners)||corners.length!==4||corners.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)))throw Error('Invalid ground-plane corners');
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
 if(corners.some((p,i)=>cross(p,corners[(i+1)%4],corners[(i+2)%4])<=1e-6))throw Error('Corners must form a convex clockwise ground patch');
 const targets=[[0,0],[1,0],[1,1],[0,1]],m=[];
 for(let i=0;i<4;i++){const [x,y]=corners[i],[u,v]=targets[i];m.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])}
 for(let c=0;c<8;c++){let k=c;for(let i=c+1;i<8;i++)if(Math.abs(m[i][c])>Math.abs(m[k][c]))k=i;if(Math.abs(m[k][c])<1e-10)throw Error('Degenerate perspective patch');[m[c],m[k]]=[m[k],m[c]];const d=m[c][c];m[c]=m[c].map(v=>v/d);for(let i=0;i<8;i++)if(i!==c){const f=m[i][c];m[i]=m[i].map((v,j)=>v-f*m[c][j])}}
 const h=m.map(x=>x[8]);return ([x,y])=>{const d=h[6]*x+h[7]*y+1;if(Math.abs(d)<1e-10)throw Error('Point outside projection domain');return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]};
}
function clipGroundPolygon(points,corners){
 let out=points.map(p=>p.slice());
 for(let i=0;i<4;i++){
  const a=corners[i],b=corners[(i+1)%4],side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),prev=out;out=[];
  for(let j=0;j<prev.length;j++){const p=prev[(j+prev.length-1)%prev.length],q=prev[j],sp=side(p),sq=side(q);if((sp>=-1e-8)!==(sq>=-1e-8)){const t=sp/(sp-sq);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}if(sq>=-1e-8)out.push(q)}
 }
 return out;
}
// Separate approximate planar review windows from the supplemental frames.
// These are cropped quadrilaterals, not measured tile intersections.
const relicSupplementalGroundPatches=[
 {id:'rc-c-1f-west-ground',frame:'rc-c-1f-fossil',at:135,corners:[[284,125],[442,125],[421,339],[210,339]],note:'West entrance chamber; stairs below the crop excluded.'},
 {id:'rc-c-1f-east-ground',frame:'rc-c-1f-fossil',at:135,corners:[[535,125],[920,125],[945,360],[530,360]],note:'East entrance chamber; central wall and interface excluded.'},
 {id:'rc-c-b1-revive-ground',frame:'rc-c-b1-revive',at:30,corners:[[299,173],[746,173],[785,375],[184,375]],masks:[{label:'Touch controls',points:[[179,288],[334,288],[334,392],[179,392]]}],note:'Lower landing floor and Revive; upper raised staircase excluded.'},
 {id:'rc-c-b1-lower-ground',frame:'rc-c-b1-lower',at:240,corners:[[500,220],[852,220],[940,364],[493,364]],masks:[{label:'Central wall face',points:[[620,210],[705,210],[692,262],[620,262]]}],note:'Southern lower chamber; pit only partially within crop.'},
 {id:'rc-d-b2-fire-spin-ground',frame:'rc-d-b2-fire-spin',at:201,corners:[[385,227],[620,227],[627,412],[280,412]],masks:[{label:'Touch controls',points:[[179,288],[334,288],[334,416],[179,416]]},{label:'Dowsing interface',points:[[485,375],[669,375],[669,512],[485,512]]}],note:'Southern floor below central wall, including visible item and partial pit.'}
];
function recordedGroundGeometry(routeId){
 const frames=[...recordedGeometry(routeId),...(relicSupplementalEvidence(routeId)?.frames||[])];if(!frames.length)return [];
 const clamp=x=>Math.max(0,Math.min(1,x));
 return [...relicGroundPatches,...relicSupplementalGroundPatches].map(p=>{
  const f=frames.find(f=>f.id===p.frame),project=planeTransform(p.corners);
  const regions=(p.groundOverride||f.regions).filter(r=>(p.kinds||['sand','trap','landing','stone']).includes(r.kind)).flatMap(r=>{const poly=clipGroundPolygon(r.points,p.corners);return poly.length>=3?[{...r,points:poly.map(q=>project(q).map(clamp))}]:[]});
  const marks=f.marks.filter(m=>['player','trainer','npc','item','rock'].includes(m.kind)).flatMap(m=>{const [x,y]=project([m.x,m.y]);return x>=0&&x<=1&&y>=0&&y<=1?[{...m,x,y,positionStatus:'Approximate projected foot / ground position'}]:[]});
  const masks=(p.masks||[]).map(m=>({...m,points:clipGroundPolygon(m.points,p.corners).map(q=>project(q).map(clamp))}));
  return {...p,floor:f.floor,clip:f.clip,regions,marks,masks,elevation:p.elevation||'chamber ground',coordinateSpace:'normalized local ground plane',aspectRatioVerified:false,tileScale:null,globalCoordinates:null,tileVerified:false,walkable:false};
 });
}
function recordedGroundSvg(f){
 const regions=f.regions.map(p=>'<polygon points="'+p.points.map(([x,y])=>[x*600,y*300].join(',')).join(' ')+'" fill="'+geometryKinds[p.kind]+'" stroke="#282828" stroke-width="2" opacity=".85"/>').join('');
 const marks=f.marks.map((m,i)=>'<g><circle cx="'+m.x*600+'" cy="'+m.y*300+'" r="10" fill="'+geometryKinds[m.kind]+'" stroke="#fff" stroke-width="2"/><text x="'+m.x*600+'" y="'+(m.y*300+4)+'" text-anchor="middle" font-size="12" fill="#111">'+(i+1)+'</text></g>').join('');
 const masks=(f.masks||[]).map(m=>'<polygon points="'+m.points.map(([x,y])=>[x*600,y*300].join(',')).join(' ')+'" fill="#252525" stroke="#ddd" stroke-dasharray="5 4" stroke-width="2"/>').join('');
 return '<svg viewBox="0 0 600 300" role="img" aria-label="Normalized local ground plane, illustrative aspect ratio, not a tile map" style="width:100%;height:auto;background:#181818;border-radius:6px">'+regions+masks+marks+'</svg>';
}
// Candidate same-room correspondences from B4F frames at 306s and 488s.
// Static markings are stronger anchors than mobile trainers. No fit or stitching is performed.
function recordedGroundComparison(routeId){
 if(routeId!=='unova:relic-castle')return [];
 const patches=recordedGroundGeometry(routeId),a=patches.find(p=>p.id==='rc-b4-landing-ground'),b=patches.find(p=>p.id==='rc-b4-drop-ground'),pa=planeTransform(a.corners),pb=planeTransform(b.corners);
 const anchors=[
 {label:'Dark pit center candidate',kind:'static candidate',first:[344,311],second:[556,263]},
 {label:'Round sand marking center candidate',kind:'static candidate',first:[556,281],second:[807,235]},
 {label:'Left trainer foot position',kind:'movable',first:[451,227],second:[679,237]},
 {label:'Right trainer foot position',kind:'movable',first:[486,227],second:[719,237]}].map(x=>{const first=pa(x.first),second=pb(x.second);return {...x,firstProjected:first,secondProjected:second,delta:Math.hypot(first[0]-second[0],first[1]-second[1])}});
 return [{floor:'B4F',first:a.id,second:b.id,anchors,staticCount:2,alignmentVerified:false,stitched:false,globalCoordinates:null,note:'Same-chamber candidate only. Two static markings are insufficient to establish an independent alignment, and mobile trainer positions disagree. Compare original frames before fitting an overlap.'}];
}
// Fit a candidate affine registration of two independently rectified ground planes.
// A separate check anchor is mandatory. This is a diagnostic, not calibrated geometry.
function groundAlignmentReview(first,second,anchors){
 if(!first||!second||first.id===second.id||first.floor!==second.floor||first.elevation!==second.elevation)throw Error('Choose distinct views of the same floor and elevation');
 if(!Array.isArray(anchors)||anchors.length<4||anchors.length>30)throw Error('Supply 3 or more stationary fit anchors and at least 1 independent check anchor');
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
 if(anchors.some(x=>!x||!['fit','check'].includes(x.role)||x.kind!=='stationary'||!point(x.first)||!point(x.second)))throw Error('Use stationary ground landmarks with normalized coordinates from 0 to 1');
 if(['first','second'].some(k=>new Set(anchors.map(x=>JSON.stringify(x[k]))).size!==anchors.length))throw Error('Duplicate landmark positions cannot provide independent evidence');
 const fit=anchors.filter(x=>x.role==='fit'),check=anchors.filter(x=>x.role==='check');
 if(fit.length<3||!check.length)throw Error('At least three fit anchors and one independent check are required');
 const mean=(rows,k)=>[0,1].map(i=>rows.reduce((s,x)=>s+x[k][i],0)/rows.length),m=mean(fit,'second'),n=mean(fit,'first');
 let xx=0,xy=0,yy=0,xu=0,yu=0,xv=0,yv=0;
 for(const q of fit){const x=q.second[0]-m[0],y=q.second[1]-m[1],u=q.first[0]-n[0],v=q.first[1]-n[1];xx+=x*x;xy+=x*y;yy+=y*y;xu+=x*u;yu+=y*u;xv+=x*v;yv+=y*v}
 const det=xx*yy-xy*xy;
 if(xx+yy<1e-5||det/((xx+yy)**2)<1e-4)throw Error('Landmarks are too concentrated or nearly collinear; choose well-separated ground points');
 const A=(yy*xu-xy*yu)/det,B=(xx*yu-xy*xu)/det,C=(yy*xv-xy*yv)/det,D=(xx*yv-xy*xv)/det,E=n[0]-A*m[0]-B*m[1],F=n[1]-C*m[0]-D*m[1],orientation=A*D-B*C;
 if(![A,B,C,D,E,F].every(Number.isFinite)||orientation<=.01||orientation>100||Math.max(Math.abs(A),Math.abs(B),Math.abs(C),Math.abs(D))>10)throw Error('Mirrored, collapsed or implausibly scaled alignment');
 const transform=q=>[A*q[0]+B*q[1]+E,C*q[0]+D*q[1]+F];
 const residuals=anchors.map(q=>{const projected=transform(q.second);return {...q,projected,error:Math.hypot(projected[0]-q.first[0],projected[1]-q.first[1])}});
 const max=role=>Math.max(...residuals.filter(q=>q.role===role).map(q=>q.error));
 const fitMax=max('fit'),checkMax=max('check'),tolerance=.03;
 return {firstId:first.id,secondId:second.id,coefficients:[A,B,C,D,E,F],residuals,fitMax,checkMax,tolerance,passesDiagnostic:fitMax<=tolerance&&checkMax<=tolerance,alignmentVerified:false,stitched:false,walkable:false,globalCoordinates:null,note:'3% of normalized coordinates is a provisional diagnostic threshold, not a tile accuracy claim. Source identity, orientation, scale and collision still require verification.'};
}
// Compare the two existing stationary candidate centers with a restricted
// similarity model. No additional independent landmark is implied by this fit.
function recordedGroundOverlapDiagnostic(routeId,resolution=32){
 if(![16,32,64].includes(resolution))throw Error('Choose 16, 32 or 64 overlap samples per axis');
 const pair=recordedGroundComparison(routeId)[0];if(!pair)return null;
 const patches=recordedGroundGeometry(routeId),a=patches.find(p=>p.id===pair.first),b=patches.find(p=>p.id===pair.second),anchors=pair.anchors.filter(p=>p.kind==='static candidate');
 const [p,q]=anchors,dx=q.secondProjected[0]-p.secondProjected[0],dy=q.secondProjected[1]-p.secondProjected[1],ux=q.firstProjected[0]-p.firstProjected[0],uy=q.firstProjected[1]-p.firstProjected[1],den=dx*dx+dy*dy;
 if(den<1e-8)throw Error('Stationary center candidates are too close');
 const c=(ux*dx+uy*dy)/den,s=(uy*dx-ux*dy)/den,tx=p.firstProjected[0]-c*p.secondProjected[0]+s*p.secondProjected[1],ty=p.firstProjected[1]-s*p.secondProjected[0]-c*p.secondProjected[1],scale=Math.hypot(c,s);
 const models=[{id:'identity',label:'Unadjusted normalized views',coefficients:[1,0,0,1,0,0]},{id:'similarity',label:'Two-center similarity hypothesis',coefficients:[c,-s,s,c,tx,ty]}];
 const contains=(polygon,x,y)=>{let inside=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const [xi,yi]=polygon[i],[xj,yj]=polygon[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;}return inside;};
 const kinds=['trap','landing'],n=resolution;
 const rows=models.map(model=>{
  const [A,B,C,D,E,F]=model.coefficients,det=A*D-B*C,forward=([x,y])=>[A*x+B*y+E,C*x+D*y+F],inverse=([x,y])=>[(D*(x-E)-B*(y-F))/det,(-C*(x-E)+A*(y-F))/det];
  const regions=kinds.map(kind=>({kind,first:a.regions.filter(r=>r.kind===kind).map(r=>r.points),second:b.regions.filter(r=>r.kind===kind).map(r=>r.points),both:0,firstOnly:0,secondOnly:0}));
  let shared=0;
  for(let row=0;row<n;row++)for(let col=0;col<n;col++){
   const x=(col+.5)/n,y=(row+.5)/n,[u,v]=inverse([x,y]);if(u<0||u>1||v<0||v>1)continue;shared++;
   for(const z of regions){const f=z.first.some(p=>contains(p,x,y)),g=z.second.some(p=>contains(p,u,v));if(f&&g)z.both++;else if(f)z.firstOnly++;else if(g)z.secondOnly++;}
  }
  return {...model,shared,referenceSampleCount:n*n,sharedFraction:shared/(n*n),anchorResiduals:anchors.map(p=>Math.hypot(...forward(p.secondProjected).map((v,i)=>v-p.firstProjected[i]))),shapes:regions.map(z=>{const union=z.both+z.firstOnly+z.secondOnly;return {kind:z.kind,both:z.both,firstOnly:z.firstOnly,secondOnly:z.secondOnly,union,iou:union?z.both/union:null};}),transformedFootprint:[[0,0],[1,0],[1,1],[0,1]].map(forward),verified:false};
 });
 return {first:a.id,second:b.id,floor:pair.floor,resolution,rows,scale,rotationDegrees:Math.atan2(s,c)*180/Math.PI,fitAnchors:2,independentAnchors:0,alignmentVerified:false,stitched:false,walkable:false,globalCoordinates:null,notice:'Two candidate centers determine a conditional similarity fit exactly. Shape agreement is sampled only inside the shared local footprint; outlines are approximate and come from the same source views as the centers. Neither a high overlap nor zero fit residual is independent validation. Local normalized axes need not have matching physical aspect ratios. No stitching or tile routing is enabled.'};
}
function recordedGroundOverlapSvg(routeId,modelId='similarity'){
 const q=recordedGroundOverlapDiagnostic(routeId);if(!q)return '';
 const model=q.rows.find(r=>r.id===modelId);if(!model)throw Error('Choose an overlap model');
 const patches=recordedGroundGeometry(routeId),a=patches.find(p=>p.id===q.first),b=patches.find(p=>p.id===q.second),[A,B,C,D,E,F]=model.coefficients,project=([x,y])=>[A*x+B*y+E,C*x+D*y+F],points=p=>p.map(([x,y])=>[x*600,y*300].join(',')).join(' ');
 const polys=(patch,transform,color,dash)=>patch.regions.filter(r=>['trap','landing'].includes(r.kind)).map(r=>'<polygon points="'+points(r.points.map(transform))+'" fill="'+color+'" fill-opacity=".14" stroke="'+color+'" stroke-width="2" '+(dash?'stroke-dasharray="6 4"':'')+'/>').join('');
 return '<svg viewBox="-60 -30 720 360" role="img" aria-label="Conditional B4F outline overlap, not a stitched map" style="width:100%;height:auto;background:#181818"><rect width="600" height="300" fill="none" stroke="#ddd"/><polygon points="'+points(model.transformedFootprint)+'" fill="none" stroke="#65d9ed" stroke-dasharray="6 4"/>'+polys(a,p=>p,'#e9a34c',false)+polys(b,project,'#65d9ed',true)+'</svg>';
}
function recordedOverlapReadiness(routeId){
 return recordedGroundComparison(routeId).map(c=>({...c,neededFit:Math.max(0,3-c.staticCount),neededCheck:1,status:'Insufficient independent stationary anchors — no registration computed'}));
}
// Calibrate a rectangular patch using measured ground positions at known tile intersections.
// Two separate axis measurements and an independent intersection check are required.
// RC-A original 1112×512, 30 fps, sampled at 0.1s. Three independently tracked
// fixed templates (normalized grayscale correlation); offsets relative to 0.0s.
// The near and far edges shift differently under perspective. These are screen offsets,
// not proven single-tile movement, physical scale, or world coordinates.
const relicMotionSamples=[
 {at:0,offsets:[[0,0,1],[0,0,1],[0,0,1]]},
 {at:.5,offsets:[[0,0,.997],[0,0,.996],[0,0,.994]]},
 {at:.9,offsets:[[-43,0,.989],[-42,0,.963],[-37,0,.979]]},
 {at:1.8,offsets:[[-43,0,.989],[-42,0,.963],[-37,0,.978]]},
 {at:2.2,offsets:[[-44,-37,.983],[-35,-34,.913],[-38,-26,.966]]},
 {at:4.1,offsets:[[-44,-37,.983],[-35,-34,.912],[-38,-26,.965]]},
 {at:4.5,offsets:[[-3,-37,.982],[5,-34,.911],[-2,-26,.970]]},
 {at:5.4,offsets:[[-3,-37,.983],[5,-34,.911],[-2,-26,.970]]},
 {at:5.8,offsets:[[0,0,.996],[0,0,.995],[0,0,.993]]},
 {at:6,offsets:[[0,0,.996],[0,0,.995],[0,0,.993]]}
];
function recordedMotionScale(routeId){
 if(routeId!=='unova:relic-castle')return null;
 const features=[{label:'Near raised-platform right corner',box:[600,330,646,367]},{label:'Near stairwell left rim',box:[401,277,445,320]},{label:'Far platform right edge',box:[600,185,645,221]}];
 const intervals=[[.5,.9,'horizontal'],[1.8,2.2,'vertical'],[4.1,4.5,'horizontal'],[5.4,5.8,'vertical']];
 const rows=intervals.map(([first,last,axis])=>{
  const a=relicMotionSamples.find(x=>x.at===first),b=relicMotionSamples.find(x=>x.at===last);
  const offsets=a.offsets.map((x,i)=>({feature:features[i].label,dx:b.offsets[i][0]-x[0],dy:b.offsets[i][1]-x[1],minCorrelation:Math.min(x[2],b.offsets[i][2])}));
  const abs=offsets.map(x=>Math.abs(axis==='horizontal'?x.dx:x.dy));
  return {first,last,axis,offsets,minPixels:Math.min(...abs),maxPixels:Math.max(...abs),tileCount:null};
 });
 return {clip:'RC-A',floor:'B1F',frameWidth:1112,frameHeight:512,fps:30,features,samples:relicMotionSamples.map(x=>({...x,offsets:x.offsets.map(v=>v.slice())})),rows,closurePixels:relicMotionSamples.at(-1).offsets.map(x=>Math.hypot(x[0],x[1])),verifiedTileScale:false,worldCoordinates:null,note:'Observed stationary-feature camera offsets in a closed movement sequence. Correlation measures template similarity, not certainty of tile count. Perspective, movement count and ground calibration remain unresolved; do not use these offsets as tile dimensions.'};
}
// Original RC-A decoded at the stated times, four 31×31 grayscale templates,
// ±90px search, normalized correlation. Ground corner positions are approximate;
// fixed screen foot reference [556,259] is an estimate, not a measured tile center.
const relicPlatformCornerTracks=[{"at":0,"corners":[[419,194],[616,194],[628,350],[397,350]],"scores":[1,1,1,1]},{"at":0.5,"corners":[[419,194],[616,194],[628,350],[397,350]],"scores":[0.99,0.992,0.996,0.993]},{"at":0.9,"corners":[[381,194],[579,194],[585,350],[353,350]],"scores":[0.858,0.987,0.987,0.933]},{"at":1.8,"corners":[[381,194],[579,194],[585,350],[353,350]],"scores":[0.856,0.986,0.987,0.932]},{"at":2.2,"corners":[[387,167],[578,168],[584,313],[361,312]],"scores":[0.853,0.96,0.981,0.919]},{"at":4.1,"corners":[[387,167],[578,168],[584,313],[361,312]],"scores":[0.853,0.96,0.981,0.919]},{"at":4.5,"corners":[[424,167],[614,168],[625,313],[403,313]],"scores":[0.907,0.968,0.981,0.939]},{"at":5.4,"corners":[[424,167],[614,168],[625,313],[403,313]],"scores":[0.907,0.968,0.982,0.94]},{"at":5.8,"corners":[[419,194],[616,194],[628,350],[397,350]],"scores":[0.989,0.991,0.995,0.992]},{"at":6,"corners":[[419,194],[616,194],[628,350],[397,350]],"scores":[0.988,0.991,0.995,0.991]}];
function recordedPlatformMovement(routeId,footOffset=[0,0]){
 if(routeId!=='unova:relic-castle')return null;
 if(!Array.isArray(footOffset)||footOffset.length!==2||!footOffset.every(v=>Number.isFinite(v)&&Math.abs(v)<=10))throw Error('Foot reference offset must be within 10 source pixels on each axis');
 const foot=[556+footOffset[0],259+footOffset[1]],samples=relicPlatformCornerTracks.map(s=>({...s,corners:s.corners.map(p=>p.slice()),scores:s.scores.slice(),projected:planeTransform(s.corners)(foot)}));
 const intervals=[[.5,.9,0],[1.8,2.2,1],[4.1,4.5,0],[5.4,5.8,1]];
 const legs=intervals.map(([first,last,axis])=>{const a=samples.find(s=>s.at===first),b=samples.find(s=>s.at===last),delta=b.projected.map((p,i)=>p-a.projected[i]);return {first,last,axis:axis===0?'horizontal':'vertical',delta,spacing:Math.abs(delta[axis]),crossAxis:Math.abs(delta[1-axis]),tileCount:null,minCorrelation:Math.min(...a.scores,...b.scores)}});
 const mean=axis=>legs.filter(l=>l.axis===axis).reduce((s,l)=>s+l.spacing,0)/2,dx=mean('horizontal'),dy=mean('vertical');
 const hypotheses=[1,2,3].map(n=>({assumedTilesPerLeg:n,estimatedPlatformColumns:n/dx,estimatedPlatformRows:n/dy,verified:false}));
 const closure=Math.hypot(...samples.at(-1).projected.map((v,i)=>v-samples[0].projected[i]));
 return {clip:'RC-A',floor:'B1F',frameWidth:1112,frameHeight:512,foot,samples,legs,dx,dy,closure,hypotheses,tileScale:null,tileVerified:false,walkable:false,note:'Measured camera-corner registration with an approximate fixed foot reference. The closed loop does not prove the number of tiles traversed or exact platform extents. Each tile-count hypothesis is conditional; no grid is created.'};
}
// Conditional movement lattice. Start-foot phase and step counts are hypotheses,
// never accepted as measured tile intersections or usable route geometry.
function platformLatticeCandidate(routeId,horizontalSteps,verticalSteps,footOffset=[0,0]){
 const m=recordedPlatformMovement(routeId,footOffset);if(!m)return null;
 if(![horizontalSteps,verticalSteps].every(n=>Number.isInteger(n)&&n>=1&&n<=3))throw Error('Choose a conditional movement count from 1 to 3 on each axis');
 const patch=recordedGroundGeometry(routeId).find(x=>x.id==='rc-b1-platform-ground'),origin=m.samples[0].projected.slice(),dx=m.dx/horizontalSteps,dy=m.dy/verticalSteps;
 const range=(o,d)=>[Math.ceil(-o/d-.5),Math.floor((1-o)/d+.5)];
 const [left,right]=range(origin[0],dx),[top,bottom]=range(origin[1],dy),cells=[];
 const area=p=>Math.abs(p.reduce((n,q,i)=>{const v=p[(i+1)%p.length];return n+q[0]*v[1]-q[1]*v[0]},0))/2;
 for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
  const x=origin[0]+col*dx,y=origin[1]+row*dy,raw=[x-dx/2,y-dy/2,x+dx/2,y+dy/2],bounds=[Math.max(0,raw[0]),Math.max(0,raw[1]),Math.min(1,raw[2]),Math.min(1,raw[3])];
  if(bounds[0]>=bounds[2]||bounds[1]>=bounds[3])continue;
  const [l,t,r,b]=bounds,rect=[[l,t],[r,t],[r,b],[l,b]],masked=patch.masks.some(p=>area(clipGroundPolygon(p.points,rect))>1e-8),partial=raw.some((v,i)=>v!==bounds[i]);
  cells.push({col,row,bounds,masked,partial,classification:masked?'Mask overlap':partial?'Partial boundary':'Unverified surface',terrain:'unknown'});
 }
 const samples=m.samples.map(s=>{const x=(s.projected[0]-origin[0])/dx,y=(s.projected[1]-origin[1])/dy,col=Math.round(x),row=Math.round(y);return {at:s.at,projected:s.projected.slice(),col,row,residual:Math.hypot(x-col,y-row)}});
 const maxResidual=Math.max(...samples.map(s=>s.residual)),observedCells=[...new Set(samples.map(s=>s.col+','+s.row))];
 return {patchId:patch.id,clip:m.clip,horizontalSteps,verticalSteps,footOffset:footOffset.slice(),origin,dx,dy,cells,samples,maxResidual,observedCells,phaseVerified:false,tileVerified:false,walkable:false,notice:'Conditional lattice: assumes a fixed foot reference at a tile center and the chosen number of steps per leg. Residuals reuse the fitting observations and do not independently verify tile counts. Mask overlaps are conservative silhouettes. No route grid is produced.'};
}
// Compare every conditional axis count without selecting a winner from fitting data.
function platformLatticeComparison(routeId){
 if(!recordedPlatformMovement(routeId))return null;
 const rows=[];
 for(let horizontal=1;horizontal<=3;horizontal++)for(let vertical=1;vertical<=3;vertical++){
  const q=platformLatticeCandidate(routeId,horizontal,vertical),byCell=new Map(q.cells.map(c=>[c.col+','+c.row,c]));
  const sampleCells=q.observedCells.map(key=>{
   const c=byCell.get(key);
   return {key,status:!c?'Outside patch':c.masked?'Mask overlap':c.partial?'Partial boundary':'Unverified surface',masked:!!c?.masked,partial:!!c?.partial};
  });
  rows.push({horizontal,vertical,total:q.cells.length,masked:q.cells.filter(c=>c.masked).length,partial:q.cells.filter(c=>c.partial).length,interior:q.cells.filter(c=>!c.masked&&!c.partial).length,observed:sampleCells.length,observedMasked:sampleCells.filter(c=>c.masked).length,observedPartial:sampleCells.filter(c=>c.partial).length,observedOutside:sampleCells.filter(c=>c.status==='Outside patch').length,sampleCells,maxResidual:q.maxResidual,verified:false});
 }
 return {rows,preferred:null,tileVerified:false,walkable:false,notice:'Compare all nine hypotheses. Mask and boundary counts can overlap; an unmasked interior cell is not verified walkable. Sample residuals reuse fitted data and cannot establish the true step count. No preferred hypothesis or route grid is selected.'};
}
// Deterministic perturbation of the estimated source-screen foot reference.
// This is a sensitivity experiment, not a confidence interval or new observation.
function platformLatticeSensitivity(routeId,horizontal,vertical,pixels=5){
 if(!recordedPlatformMovement(routeId))return null;
 if(![2,5,10].includes(pixels))throw Error('Choose a 2, 5 or 10 pixel illustrative offset');
 const cases=[];
 for(const y of [-pixels,0,pixels])for(const x of [-pixels,0,pixels]){
  const q=platformLatticeCandidate(routeId,horizontal,vertical,[x,y]),by=new Map(q.cells.map(c=>[c.col+','+c.row,c]));
  const states=q.observedCells.map(k=>{const c=by.get(k);return !c?'outside':c.masked?'mask':c.partial?'edge':'interior'});
  cases.push({x,y,dx:q.dx,dy:q.dy,total:q.cells.length,masked:q.cells.filter(c=>c.masked).length,observedMasked:states.filter(s=>s==='mask').length,observedEdge:states.filter(s=>s==='edge').length,observedOutside:states.filter(s=>s==='outside').length,residual:q.maxResidual});
 }
 const range=key=>[Math.min(...cases.map(c=>c[key])),Math.max(...cases.map(c=>c[key]))];
 return {horizontal,vertical,pixels,cases,maskRange:range('observedMasked'),edgeRange:range('observedEdge'),outsideRange:range('observedOutside'),residualRange:range('residual'),tileCountRange:range('total'),conflictCases:cases.filter(c=>c.observedMasked||c.observedEdge||c.observedOutside).length,verified:false,walkable:false,notice:'Nine illustrative screen-foot offsets, including the nominal reference. The pixel radius is a diagnostic assumption, not a measured error bound; fixed corners and silhouette masks remain approximate. No case verifies tile scale or collision.'};
}
// Inspect the intermediate cells implied by a conditional integer movement count.
// Observed endpoints are sampled; intervening cells are hypotheses, not evidence.
function platformLatticeLegReview(routeId,horizontal,vertical){
 const q=platformLatticeCandidate(routeId,horizontal,vertical);if(!q)return null;
 const m=recordedPlatformMovement(routeId),by=new Map(q.cells.map(c=>[c.col+','+c.row,c])),rows=m.legs.map(l=>{
  const a=q.samples.find(s=>s.at===l.first),b=q.samples.find(s=>s.at===l.last),dc=b.col-a.col,dr=b.row-a.row,expected=l.axis==='horizontal'?horizontal:vertical;
  const consistent=l.axis==='horizontal'?dr===0&&Math.abs(dc)===expected:dc===0&&Math.abs(dr)===expected;
  const cells=[];
  if(consistent)for(let i=0;i<=expected;i++){const col=a.col+i*Math.sign(dc),row=a.row+i*Math.sign(dr),c=by.get(col+','+row);cells.push({col,row,role:i===0||i===expected?'Sample endpoint':'Implied intermediate',status:!c?'Outside patch':c.masked?'Mask overlap':c.partial?'Partial boundary':'Unverified surface',terrain:'unknown'});}
  return {first:l.first,last:l.last,axis:l.axis,expected,consistent,cells,conflicts:cells.filter(c=>c.status!=='Unverified surface').length};
 });
 return {rows,verified:false,walkable:false,notice:'Intermediate cells follow the assumed straight cardinal movement between recorded endpoints; they are not independently observed and cannot establish passage or collision.'};
}
function platformLatticeSvg(q){
 const patch=recordedGroundGeometry('unova:relic-castle').find(p=>p.id===q.patchId),base=recordedGroundSvg(patch);
 const cells=q.cells.map(c=>{const [l,t,r,b]=c.bounds;return '<rect x="'+l*600+'" y="'+t*300+'" width="'+(r-l)*600+'" height="'+(b-t)*300+'" fill="'+(c.masked?'#555':c.partial?'#c58a36':'none')+'" fill-opacity=".18" stroke="#fff" stroke-opacity=".75" stroke-width="1"/>'}).join('');
 const track='<polyline points="'+q.samples.map(s=>[s.projected[0]*600,s.projected[1]*300].join(',')).join(' ')+'" stroke="#38bdf8" stroke-width="3" fill="none"/>'+q.samples.map(s=>'<circle cx="'+s.projected[0]*600+'" cy="'+s.projected[1]*300+'" r="3" fill="#38bdf8"/>').join('');
 return base.replace('</svg>',cells+track+'</svg>');
}
function groundTileCalibration(patch,input,T){
 if(!patch||patch.coordinateSpace!=='normalized local ground plane'||input.confirmed!==true)throw Error('Review the exact ground patch and confirm observed tile intersections');
 const cols=Number(input.cols),rows=Number(input.rows);T.create(cols,rows);
 const origin=input.origin,alongX=input.alongX,alongY=input.alongY,check=input.check;
 const pos=p=>Array.isArray(p)&&p.length===2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
 if(![origin,alongX,alongY,check?.point].every(pos)||!Number.isInteger(check.col)||!Number.isInteger(check.row)||check.col<=0||check.col>=cols||check.row<=0||check.row>=rows)throw Error('Enter normalized measured corners and an independent interior tile intersection');
 const dx=(alongX[0]-origin[0])/cols,dy=(alongY[1]-origin[1])/rows;
 if(dx<=0||dy<=0||Math.abs(alongX[1]-origin[1])>dy*.15||Math.abs(alongY[0]-origin[0])>dx*.15||origin[0]+cols*dx>1+1e-8||origin[1]+rows*dy>1+1e-8)throw Error('Grid must be axis aligned with the rectified patch; correct the projection first');
 const expected=[origin[0]+check.col*dx,origin[1]+check.row*dy],error=Math.hypot((check.point[0]-expected[0])/dx,(check.point[1]-expected[1])/dy);
 if(error>.15)throw Error('Independent intersection differs by more than 0.15 tile; recalibrate');
 return {patchId:patch.id,cols,rows,origin:origin.slice(),dx,dy,checkError:error,aspectRatio:cols/rows,confirmed:true,tileVerified:false,walkable:false};
}
// Rasterize each traced local plane into review bins, not assumed game tiles.
// Coverage is measured against the recorded polygon silhouettes, not collision.
function groundSurfaceReview(routeId,resolution=16){
 if(![8,16,32].includes(resolution))throw Error('Choose an 8, 16 or 32-bin review resolution');
 const patches=recordedGroundGeometry(routeId),n=resolution,area=p=>Math.abs(p.reduce((s,q,i)=>{const v=p[(i+1)%p.length];return s+q[0]*v[1]-q[1]*v[0]},0))/2;
 const layers=['sand','raised','stone','landing','trap','mask'];
 return {resolution:n,patches:patches.map(p=>{
  const cells=[],polys=[...p.regions,...p.masks.map(m=>({...m,kind:'mask'}))],summary={mask:0,trap:0,landing:0,stone:0,raised:0,sand:0,mixed:0,untraced:0};
  for(let row=0;row<n;row++)for(let col=0;col<n;col++){
   const l=col/n,t=row/n,r=(col+1)/n,b=(row+1)/n,rect=[[l,t],[r,t],[r,b],[l,b]],coverage=Object.fromEntries(layers.map(k=>[k,0]));
   for(const poly of polys){if(!layers.includes(poly.kind)||poly.points.length<3)continue;const fraction=Math.min(1,area(clipGroundPolygon(poly.points,rect))*n*n);coverage[poly.kind]=Math.max(coverage[poly.kind],fraction);}
   const kind=coverage.mask>1e-6?'mask':coverage.trap>1e-6?'trap':coverage.landing>.999?'landing':coverage.stone>.999?'stone':coverage.raised>.999?'raised':coverage.sand>.999&&coverage.landing<=1e-6&&coverage.stone<=1e-6?'sand':layers.some(k=>coverage[k]>1e-6)?'mixed':'untraced';
   const marks=p.marks.filter(m=>Math.min(n-1,Math.floor(m.x*n))===col&&Math.min(n-1,Math.floor(m.y*n))===row).map(m=>({kind:m.kind,label:m.label,x:m.x,y:m.y,positionVerified:false}));
   summary[kind]++;cells.push({col,row,kind,coverage,marks,terrain:'unknown'});
  }
  return {patchId:p.id,floor:p.floor,clip:p.clip,at:p.at,elevation:p.elevation,resolution:n,summary,cells,tileVerified:false,walkable:false,globalCoordinates:null};
 }),tileVerified:false,walkable:false,notice:'Uniform normalized review bins rasterize already traced source silhouettes. They are not game tiles, and patch dimensions are independent. Coverage values are maximum individual polygon overlap per kind, not a union or probability. Trap outlines are not trigger tiles, and untraced cells are not walls. No route grid or connections are generated.'};
}
function groundSurfaceReviewSvg(p,q){
 if(!p||!q||p.id!==q.patchId||![8,16,32].includes(q.resolution))throw Error('Choose the matching ground review patch');
 const n=q.resolution,colors={mask:'#525252',trap:'#df902f',landing:'#65a8d6',stone:'#a5a5a5',raised:'#d3b078',sand:'#d9b36b',mixed:'#ba82ba',untraced:'#262626'},rects=q.cells.map(c=>'<rect x="'+c.col*600/n+'" y="'+c.row*300/n+'" width="'+600/n+'" height="'+300/n+'" fill="'+colors[c.kind]+'" stroke="#fff" stroke-opacity=".18" stroke-width=".7"/>').join('');
 const marks=p.marks.map((m,i)=>'<g><circle cx="'+m.x*600+'" cy="'+m.y*300+'" r="6" fill="#111" stroke="#fff"/><text x="'+m.x*600+'" y="'+(m.y*300+3)+'" text-anchor="middle" font-size="8" fill="#fff">'+(i+1)+'</text></g>').join('');
 return '<svg viewBox="0 0 600 300" role="img" aria-label="Normalized ground review bins, not game tiles" style="width:100%;height:auto;background:#181818">'+rects+marks+'</svg>';
}
function groundTileDraft(patch,c,T){
 if(!patch||c?.patchId!==patch.id||c.confirmed!==true||!Array.isArray(c.origin)||c.origin.length!==2||!c.origin.every(Number.isFinite)||!Number.isFinite(c.dx)||!Number.isFinite(c.dy)||c.dx<=0||c.dy<=0||c.origin[0]<0||c.origin[1]<0||c.origin[0]+c.cols*c.dx>1+1e-8||c.origin[1]+c.rows*c.dy>1+1e-8)throw Error('Invalid calibration draft');
 const g=T.create(c.cols,c.rows);
 // Polygon intersection via convex clipping of each tile. Any hazard/mask intersection takes priority.
 const area=p=>Math.abs(p.reduce((n,q,i)=>{const v=p[(i+1)%p.length];return n+q[0]*v[1]-q[1]*v[0]},0))/2;
 const overlap=(p,rect)=>area(clipGroundPolygon(p,rect))/(c.dx*c.dy);
 const cells=g.cells.map((_,i)=>{
  const col=i%g.cols,row=Math.floor(i/g.cols),x=c.origin[0]+col*c.dx,y=c.origin[1]+row*c.dy,rect=[[x,y],[x+c.dx,y],[x+c.dx,y+c.dy],[x,y+c.dy]];
  const masks=(patch.masks||[]).some(p=>overlap(p.points,rect)>1e-6);
  const traps=patch.regions.filter(p=>p.kind==='trap').some(p=>overlap(p.points,rect)>1e-6);
  const full=patch.regions.filter(p=>['sand','raised','stone','landing'].includes(p.kind)&&overlap(p.points,rect)>.999).map(p=>p.kind);
  return {col,row,suggestion:masks?'Masked / occluded':traps?'Sand pit overlap — trigger unknown':full.length?'Visible surface — collision unverified':'Unresolved boundary',surface:full};
 });
 return {patchId:patch.id,calibration:c,grid:g,cells,walkable:false,notice:'All cells remain unknown in the route grid. Visible terrain suggestions are not collision or trap-trigger verification.'};
}
// Diagnostic registration of two individually measured local tile calibrations.
// Never resample, rotate, overwrite or activate a routing grid.
function groundTileSectionReview(first,second,firstInput,secondInput,anchors,T){
 const a=groundTileCalibration(first,firstInput,T),b=groundTileCalibration(second,secondInput,T),fit=groundAlignmentReview(first,second,anchors);
 const [A,B,C,D,E,F]=fit.coefficients,project=([x,y])=>[A*x+B*y+E,C*x+D*y+F],units=([x,y])=>[(x-a.origin[0])/a.dx,(y-a.origin[1])/a.dy];
 const origin=units(project(b.origin)),offset=origin.map(Math.round),corners=[[0,0],[b.cols,0],[b.cols,b.rows],[0,b.rows]],errors=corners.map(([col,row])=>{
  const actual=units(project([b.origin[0]+col*b.dx,b.origin[1]+row*b.dy])),expected=[offset[0]+col,offset[1]+row];
  return {col,row,actual,expected,error:Math.hypot(actual[0]-expected[0],actual[1]-expected[1])};
 });
 const anchorErrors=fit.residuals.map(r=>({...r,tileError:Math.hypot((r.projected[0]-r.first[0])/a.dx,(r.projected[1]-r.first[1])/a.dy)}));
 const tolerance=.15,maxCornerError=Math.max(...errors.map(x=>x.error)),maxAnchorError=Math.max(...anchorErrors.map(x=>x.tileError));
 const overlap={left:Math.max(0,offset[0]),top:Math.max(0,offset[1]),right:Math.min(a.cols,offset[0]+b.cols),bottom:Math.min(a.rows,offset[1]+b.rows)};
 const overlapCount=Math.max(0,overlap.right-overlap.left)*Math.max(0,overlap.bottom-overlap.top),bounds={left:Math.min(0,offset[0]),top:Math.min(0,offset[1]),right:Math.max(a.cols,offset[0]+b.cols),bottom:Math.max(a.rows,offset[1]+b.rows)};
 const passesDiagnostic=fit.passesDiagnostic&&maxCornerError<=tolerance&&maxAnchorError<=tolerance&&overlapCount>0,rows=[];
 if(passesDiagnostic){
  const ad=groundTileDraft(first,a,T),bd=groundTileDraft(second,b,T);
  for(let row=overlap.top;row<overlap.bottom;row++)for(let col=overlap.left;col<overlap.right;col++){
   const x=ad.cells[row*a.cols+col],y=bd.cells[(row-offset[1])*b.cols+col-offset[0]],same=x.suggestion===y.suggestion&&JSON.stringify(x.surface.slice().sort())===JSON.stringify(y.surface.slice().sort());
   rows.push({col,row,first:{col:x.col,row:x.row,suggestion:x.suggestion,surface:x.surface},second:{col:y.col,row:y.row,suggestion:y.suggestion,surface:y.surface},status:same?'Matching suggestion':'Needs terrain review',terrain:'unknown'});
  }
 }
 return {firstId:first.id,secondId:second.id,offset,origin,errors,anchorErrors,tolerance,maxCornerError,maxAnchorError,overlapCount,bounds,overlap,rows,conflicts:rows.filter(x=>x.status==='Needs terrain review').length,passesDiagnostic,alignmentVerified:false,stitched:false,walkable:false,globalCoordinates:null,notice:'Measured calibration inputs and stationary anchor pairs are reviewed in reference tile units. A 0.15-tile diagnostic limit applies to all fitted corners and all anchors. A passing preview only suggests a translation-compatible overlap, not verified collision, map continuity or a merged grid. Every comparison cell remains unknown.'};
}
// Assemble a conditional review canvas from compatible calibrated sections.
// Source observations remain distinct; this deliberately has no router grid shape.
function groundTileAssembly(first,second,firstInput,secondInput,anchors,T){
 const review=groundTileSectionReview(first,second,firstInput,secondInput,anchors,T);
 if(!review.passesDiagnostic)throw Error('Tile section alignment must pass before assembly preview');
 const sources=[{patch:first,cal:groundTileCalibration(first,firstInput,T),offset:[0,0]},{patch:second,cal:groundTileCalibration(second,secondInput,T),offset:review.offset}];
 return buildGroundAssembly(sources,review.bounds,{offset:review.offset,maxCornerError:review.maxCornerError,maxAnchorError:review.maxAnchorError,tolerance:review.tolerance,anchors:anchors.map(x=>({kind:x.kind,role:x.role,first:x.first.slice(),second:x.second.slice()}))},T);
}
function buildGroundAssembly(sources,bounds,registration,T){
 const first=sources[0].patch,cols=bounds.right-bounds.left,rows=bounds.bottom-bounds.top;
 if(cols>400||rows>400||cols*rows>40000)throw Error('Combined review canvas exceeds preview limits');
 const cells=Array.from({length:cols*rows},(_,i)=>({col:i%cols,row:Math.floor(i/cols),observations:[],status:'Uncovered',terrain:'unknown'})),marks=[];
 for(const {patch,cal,offset} of sources){
  const draft=groundTileDraft(patch,cal,T);
  for(const c of draft.cells){
   const x=c.col+offset[0]-bounds.left,y=c.row+offset[1]-bounds.top;
   cells[y*cols+x].observations.push({patchId:patch.id,clip:patch.clip,at:patch.at,localCol:c.col,localRow:c.row,suggestion:c.suggestion,surface:c.surface.slice()});
  }
  for(const [index,m] of (patch.marks||[]).entries()){
   const x=(m.x-cal.origin[0])/cal.dx,y=(m.y-cal.origin[1])/cal.dy,inCalibration=x>=0&&y>=0&&x<cal.cols&&y<cal.rows;
   marks.push({patchId:patch.id,clip:patch.clip,at:patch.at,index,kind:m.kind,label:m.label,sourcePoint:[m.x,m.y],canvasPoint:inCalibration?[x+offset[0]-bounds.left,y+offset[1]-bounds.top]:null,cell:inCalibration?{col:Math.floor(x)+offset[0]-bounds.left,row:Math.floor(y)+offset[1]-bounds.top}:null,positionVerified:false});
  }
 }
 const counts={uncovered:0,single:0,matching:0,conflicts:0};
 for(const c of cells){const [x,...others]=c.observations;if(!x){counts.uncovered++;continue;}if(!others.length){c.status='Single source';counts.single++;continue;}const same=others.every(y=>x.suggestion===y.suggestion&&JSON.stringify(x.surface.slice().sort())===JSON.stringify(y.surface.slice().sort()));c.status=same?'Matching suggestions':'Conflicting suggestions';counts[same?'matching':'conflicts']++;}
 return {format:'pokemmo-v5-ground-assembly-review',version:1,floor:first.floor,elevation:first.elevation,canvas:{cols,rows,referenceOrigin:[bounds.left,bounds.top]},sections:sources.map(({patch,cal,offset})=>({patchId:patch.id,clip:patch.clip,at:patch.at,cols:cal.cols,rows:cal.rows,offset:offset.slice(),calibration:cal})),registration,cells,marks,counts,alignmentVerified:false,stitched:false,walkable:false,globalCoordinates:null,notice:'Conditional continuous review canvas. Single-source observations, matching suggestions, conflicts and uncovered cells remain distinct. Source marker observations are retained separately, even if they share a label or cell. No collision, item, trainer, entrance or route is activated; all terrain is unknown.'};
}
// Recompute each edge from source calibrations and independent anchor inputs.
// All integer offsets must agree, including edges closing a loop. No disconnected
// or contradictory graph is silently accepted. Offsets are only draft coordinates.
function groundTileMultiAssembly(sections,links,T){
 if(!Array.isArray(sections)||sections.length<2||sections.length>12||!Array.isArray(links)||links.length<sections.length-1||links.length>66)throw Error('Supply 2–12 calibrated sections and a connected alignment graph');
 const first=sections[0]?.patch,by=new Map(),edges=[],seen=new Set();
 if(!first||typeof first.floor!=='string'||typeof first.elevation!=='string')throw Error('Missing source floor or elevation');
 let total=0;
 for(const section of sections){
  const p=section?.patch;if(!p||typeof p.id!=='string'||!p.id||by.has(p.id)||p.floor!==first.floor||p.elevation!==first.elevation)throw Error('Sections must have distinct identities on the same floor and elevation');
  const cal=groundTileCalibration(p,section.input,T);total+=cal.cols*cal.rows;if(total>120000)throw Error('Source review cell limit exceeded');
  by.set(p.id,{patch:p,input:section.input,cal,offset:null,neighbors:[]});
 }
 for(const l of links){
  const a=by.get(l?.firstId),b=by.get(l?.secondId);if(!a||!b||a===b)throw Error('Invalid alignment edge endpoints');
  const key=JSON.stringify([l.firstId,l.secondId].sort());if(seen.has(key))throw Error('Duplicate alignment edge');seen.add(key);
  const q=groundTileSectionReview(a.patch,b.patch,a.input,b.input,l.anchors,T);
  if(!q.passesDiagnostic)throw Error('Alignment edge failed: '+l.firstId+' / '+l.secondId);
  const [x,y]=q.offset;a.neighbors.push({id:l.secondId,delta:[x,y]});b.neighbors.push({id:l.firstId,delta:[-x,-y]});
  edges.push({firstId:l.firstId,secondId:l.secondId,offset:q.offset.slice(),overlapCount:q.overlapCount,maxCornerError:q.maxCornerError,maxAnchorError:q.maxAnchorError,tolerance:q.tolerance,anchors:l.anchors.map(v=>({kind:v.kind,role:v.role,first:v.first.slice(),second:v.second.slice()}))});
 }
 const root=by.get(first.id);root.offset=[0,0];const queue=[root];
 for(let i=0;i<queue.length;i++)for(const n of queue[i].neighbors){
  const next=by.get(n.id),expected=queue[i].offset.map((v,j)=>v+n.delta[j]);
  if(next.offset){if(next.offset.some((v,j)=>v!==expected[j]))throw Error('Inconsistent alignment loop at '+n.id);}
  else{next.offset=expected;queue.push(next);}
 }
 if(queue.length!==by.size)throw Error('Disconnected alignment graph; every section must connect to the reference');
 const sources=[...by.values()],bounds={left:Math.min(...sources.map(s=>s.offset[0])),top:Math.min(...sources.map(s=>s.offset[1])),right:Math.max(...sources.map(s=>s.offset[0]+s.cal.cols)),bottom:Math.max(...sources.map(s=>s.offset[1]+s.cal.rows))};
 const q=buildGroundAssembly(sources,bounds,{referenceId:first.id,edges,independentLoops:edges.length-sources.length+1,loopOffsetsConsistent:true},T);
 return {...q,notice:q.notice+' Multi-section offsets agree across the supplied graph only; a consistent loop does not independently establish real game geometry.'};
}
// Compact, source-bound workspace: store only input evidence, never derived routing data.
function groundWorkspaceSource(p){
 return JSON.stringify([p.id,p.floor,p.elevation,p.clip,p.at,p.corners,p.regions,p.masks,p.marks]);
}
function groundWorkspaceValidate(routeId,raw,T){
 const patches=recordedGroundGeometry(routeId),by=new Map(patches.map(p=>[p.id,p]));
 if(!patches.length||!raw||raw.format!=='pokemmo-v5-ground-workspace'||raw.version!==1||raw.routeId!==routeId||!Array.isArray(raw.calibrations)||raw.calibrations.length>12||!Array.isArray(raw.links)||raw.links.length>66)throw Error('Invalid ground workspace format or area');
 const calibrations=[],links=[],seen=new Set(),pairs=new Set();
 for(const x of raw.calibrations){
  const p=by.get(x?.patchId),i=x?.input;if(!p||seen.has(p.id)||x.source!==groundWorkspaceSource(p)||!i)throw Error('Duplicate, missing or changed calibration source');
  const point=v=>{if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))throw Error('Invalid workspace coordinate');return v.slice();};
  const input={cols:i.cols,rows:i.rows,origin:point(i.origin),alongX:point(i.alongX),alongY:point(i.alongY),check:{col:i.check?.col,row:i.check?.row,point:point(i.check?.point)},confirmed:i.confirmed};
  if(!Number.isInteger(input.cols)||!Number.isInteger(input.rows))throw Error('Invalid workspace tile dimensions');
  groundTileCalibration(p,input,T);seen.add(p.id);calibrations.push({patchId:p.id,source:groundWorkspaceSource(p),input});
 }
 for(const x of raw.links){
  const a=by.get(x?.firstId),b=by.get(x?.secondId);
  if(!a||!b||a===b||x.firstSource!==groundWorkspaceSource(a)||x.secondSource!==groundWorkspaceSource(b))throw Error('Missing or changed alignment source');
  const key=JSON.stringify([a.id,b.id].sort());if(pairs.has(key))throw Error('Duplicate alignment edge');pairs.add(key);
  const fit=groundAlignmentReview(a,b,x.anchors),anchors=fit.residuals.map(z=>({kind:z.kind,role:z.role,first:z.first.slice(),second:z.second.slice()}));
  links.push({firstId:a.id,secondId:b.id,firstSource:groundWorkspaceSource(a),secondSource:groundWorkspaceSource(b),anchors});
 }
 return {format:'pokemmo-v5-ground-workspace',version:1,routeId,calibrations,links};
}
function groundWorkspaceRecord(routeId,inputs,links,T){
 const by=new Map(recordedGroundGeometry(routeId).map(p=>[p.id,p]));
 if(!Array.isArray(inputs)||!Array.isArray(links))throw Error('Invalid workspace collections');
 const source=id=>{const p=by.get(id);if(!p)throw Error('Unknown ground workspace patch');return groundWorkspaceSource(p);};
 return groundWorkspaceValidate(routeId,{format:'pokemmo-v5-ground-workspace',version:1,routeId,calibrations:inputs.map(x=>({patchId:x.patchId,source:source(x.patchId),input:{...x.input,cols:Number(x.input.cols),rows:Number(x.input.rows)}})),links:links.map(x=>({firstId:x.firstId,secondId:x.secondId,firstSource:source(x.firstId),secondSource:source(x.secondId),anchors:x.anchors}))},T);
}
// Review tasks refer to source observations, not mutable map positions.
function groundAssemblyReview(q){
 if(q?.format!=='pokemmo-v5-ground-assembly-review'||!Array.isArray(q.cells)||!Array.isArray(q.marks))throw Error('Choose a current ground assembly review');
 const keyOf=(kind,values)=>JSON.stringify([kind,...values]),sig=o=>[o.patchId,o.clip,o.at,o.localCol,o.localRow,o.suggestion,o.surface.slice().sort()],point=m=>[m.patchId,m.clip,m.at,m.index,m.kind,m.label,m.sourcePoint,m.canvasPoint];
 const conflicts=q.cells.filter(c=>c.status==='Conflicting suggestions').map(c=>{
  const observations=c.observations.slice().sort((a,b)=>a.patchId.localeCompare(b.patchId));
  const hazard=observations.some(o=>o.suggestion.startsWith('Sand pit')||o.suggestion.startsWith('Masked'));
  return {key:keyOf('terrain',observations.map(sig)),col:c.col,row:c.row,priority:hazard?'Hazard or occlusion':'Surface disagreement',observations,terrain:'unknown'};
 });
 const candidates=[],marks=q.marks.filter(m=>m.canvasPoint&&['trainer','npc','item','rock','entrance','exit','portal'].includes(m.kind));
 for(let i=0;i<marks.length;i++)for(let j=i+1;j<marks.length;j++){
  const a=marks[i],b=marks[j];if(a.patchId===b.patchId||a.kind!==b.kind)continue;
  const distance=Math.hypot(a.canvasPoint[0]-b.canvasPoint[0],a.canvasPoint[1]-b.canvasPoint[1]),sameLabel=a.label.trim().toLowerCase()===b.label.trim().toLowerCase();
  if(!sameLabel&&distance>1.5)continue;
  const pair=[a,b].sort((x,y)=>x.patchId.localeCompare(y.patchId)||x.index-y.index);
  candidates.push({key:keyOf('marker',pair.map(point)),kind:a.kind,first:pair[0],second:pair[1],distance,sameLabel,reason:sameLabel&&distance<=1.5?'Label and proximity':sameLabel?'Label only — position differs':'Proximity only — identity unknown',identityVerified:false});
 }
 candidates.sort((a,b)=>Number(b.sameLabel)-Number(a.sameLabel)||a.distance-b.distance||a.key.localeCompare(b.key));
 return {conflicts,candidates,unplaced:q.marks.filter(m=>!m.canvasPoint),hazardCount:conflicts.filter(x=>x.priority==='Hazard or occlusion').length,notice:'Terrain suggestions and marker pairs are review tasks, not collision or identity evidence. The 1.5-tile proximity threshold is provisional. Moving characters can change location; never deduplicate automatically.'};
}
function groundAssemblyDecisions(q,raw=[]){
 if(!Array.isArray(raw)||raw.length>40000)throw Error('Invalid assembly review decisions');
 const review=groundAssemblyReview(q),tasks=new Map([...review.conflicts.map(x=>[x.key,{type:'terrain',task:x}]),...review.candidates.map(x=>[x.key,{type:'marker',task:x}])]),seen=new Set(),current=[],stale=[];
 for(const d of raw){
  if(!d||typeof d.key!=='string'||d.key.length>16000||seen.has(d.key)||!['terrain','marker'].includes(d.type)||typeof d.note!=='string'||d.note.trim().length<1||d.note.length>500)throw Error('Invalid or duplicate review decision');
  const actions=d.type==='terrain'?['defer','prefer-source']:['defer','possible-match','keep-separate'];
  if(!actions.includes(d.action)||d.action==='prefer-source'&&(typeof d.source!=='string'||!d.source)||d.action!=='prefer-source'&&d.source!==null)throw Error('Invalid assembly review action');
  seen.add(d.key);const found=tasks.get(d.key),record={key:d.key,type:d.type,action:d.action,source:d.source,note:d.note.trim()};
  if(!found||found.type!==d.type||d.action==='prefer-source'&&!found.task.observations.some(x=>x.patchId===d.source))stale.push(record);else current.push(record);
 }
 return {current,stale,unreviewed:tasks.size-current.length,review,walkable:false,notice:'Decisions record a review preference or identity hypothesis only. They never change terrain, remove observations, create markers or enable routing.'};
}
function groundAssemblySaveDecision(q,raw,input){
 const previous=groundAssemblyDecisions(q,raw),next=groundAssemblyDecisions(q,[...previous.current.filter(x=>x.key!==input.key),...previous.stale.filter(x=>x.key!==input.key),input]);
 if(!next.current.some(x=>x.key===input.key))throw Error('Review task changed; refresh before recording a decision');
 return [...next.current,...next.stale];
}
// Explicit field observations are separate from silhouette preferences. Bind each
// record to the complete assembly registration, measured grids and source cell.
function groundFieldContext(q){
 if(q?.format!=='pokemmo-v5-ground-assembly-review'||!Array.isArray(q.sections)||!Array.isArray(q.cells))throw Error('Choose a current assembly');
 return JSON.stringify([q.floor,q.elevation,q.canvas,q.sections,q.registration]);
}
function groundFieldModes(T){
 return [{id:'walk-observed',label:'Observed ordinary movement',types:['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water']},{id:'blocked-observed',label:'Observed physical obstruction',types:['blocked']},{id:'ability-observed',label:'Observed field ability requirement',types:Object.keys(T.terrain).filter(k=>T.terrain[k].requires?.length)},{id:'special-observed',label:'Observed special terrain (not ordinary movement)',types:Object.keys(T.terrain).filter(k=>T.terrain[k].complex)},{id:'direction-observed',label:'Observed directional restriction',types:['north','east','south','west']}];
}
function groundFieldCell(q,col,row){
 if(!Number.isInteger(col)||!Number.isInteger(row)||col<0||row<0||col>=q.canvas.cols||row>=q.canvas.rows)throw Error('Choose a cell inside the assembly');
 const c=q.cells[row*q.canvas.cols+col];if(!c?.observations?.length)throw Error('Uncovered cell needs a calibrated source before classification');
 return c;
}
function groundFieldSignature(q,c){
 return JSON.stringify([c.col,c.row,c.observations.map(o=>[o.patchId,o.clip,o.at,o.localCol,o.localRow,o.suggestion,o.surface.slice().sort()])]);
}
function groundFieldRecord(q,input,T){
 const c=groundFieldCell(q,input.col,input.row),mode=groundFieldModes(T).find(x=>x.id===input.mode);
 if(input.confirmed!==true||!mode?.types.includes(input.terrain)||!T.types.includes(input.terrain)||typeof input.note!=='string'||!input.note.trim()||input.note.length>500||typeof input.evidence!=='string'||!input.evidence.trim()||input.evidence.length>200)throw Error('Confirm a direct field observation, matching terrain type, evidence reference and explanatory note');
 const o=c.observations.find(x=>x.patchId===input.patchId);
 if(!o)throw Error('Choose the calibrated source containing the observed cell');
 return {context:groundFieldContext(q),signature:groundFieldSignature(q,c),col:c.col,row:c.row,patchId:o.patchId,mode:mode.id,terrain:input.terrain,evidence:input.evidence.trim(),note:input.note.trim(),confirmed:true};
}
function groundFieldReview(q,records,T){
 if(!Array.isArray(records)||records.length>2000)throw Error('Invalid field observation collection');
 const context=groundFieldContext(q),current=[],stale=[],seen=new Set();
 for(const x of records){
  if(!x||typeof x.context!=='string'||x.context.length>200000||typeof x.signature!=='string'||x.signature.length>16000||!Number.isInteger(x.col)||!Number.isInteger(x.row)||!groundFieldModes(T).some(m=>m.id===x.mode&&m.types.includes(x.terrain))||x.confirmed!==true||typeof x.patchId!=='string'||typeof x.evidence!=='string'||!x.evidence.trim()||x.evidence.length>200||typeof x.note!=='string'||!x.note.trim()||x.note.length>500)throw Error('Invalid field observation');
  const key=JSON.stringify([x.context,x.signature,x.patchId]);if(seen.has(key))throw Error('Duplicate field observation');seen.add(key);
  let c;try{c=groundFieldCell(q,x.col,x.row)}catch{}
  if(x.context!==context||!c||x.signature!==groundFieldSignature(q,c)||!c.observations.some(o=>o.patchId===x.patchId)){stale.push(x);continue;}
  current.push(x);
 }
 const by=new Map();for(const x of current){const key=x.col+','+x.row;if(!by.has(key))by.set(key,[]);by.get(key).push(x);}
 const cells=q.cells.map(c=>{const observations=by.get(c.col+','+c.row)||[],types=[...new Set(observations.map(x=>x.terrain))];return {col:c.col,row:c.row,terrain:types.length===1?types[0]:'unknown',status:types.length>1?'Conflicting field evidence':types.length===1?'User-reviewed field evidence':'Unknown',observations};});
 return {current,stale,cells,reviewed:cells.filter(c=>c.status==='User-reviewed field evidence').length,conflicts:cells.filter(c=>c.status==='Conflicting field evidence').length,walkable:false,notice:'User-attested direct field observations only. Conflicts and all unobserved cells remain unknown. This review layer is not an active route grid and does not prove the underlying alignment or automatic movement.'};
}
function groundFieldSave(q,records,input,T){
 groundFieldReview(q,records,T);const x=groundFieldRecord(q,input,T),next=[...records.filter(r=>r.context!==x.context||r.signature!==x.signature||r.patchId!==x.patchId),x];groundFieldReview(q,next,T);return next;
}
function groundFieldSaveAt(assemblies,records,input,T){
 if(!Array.isArray(assemblies)||assemblies.length>24)throw Error('Choose current review assemblies');
 const matches=assemblies.filter(q=>groundFieldContext(q)===input.context);if(matches.length!==1)throw Error('Selected canvas changed or is ambiguous; inspect the tile again');
 const q=matches[0],c=groundFieldCell(q,input.col,input.row);
 if(input.signature!==groundFieldSignature(q,c))throw Error('Selected source evidence changed; inspect the tile again');
 return groundFieldSave(q,records,input,T);
}
function groundFieldExport(q,records,T){
 const review=groundFieldReview(q,records,T),grid=T.create(q.canvas.cols,q.canvas.rows);
 // Deliberately export an inactive candidate with explicit source evidence.
 grid.cells=review.cells.map(c=>c.terrain);T.validate(grid);
 return {format:'pokemmo-v5-field-review-candidate',version:1,context:groundFieldContext(q),candidateGrid:grid,current:review.current,stale:review.stale,reviewed:review.reviewed,conflicts:review.conflicts,alignmentVerified:false,walkable:false,notice:review.notice};
}
// Object observations retain the actor position and separately observed interaction
// position. Labels alone never establish identity or an active portal connection.
const groundObjectKinds=['trainer','npc','item','hidden-item','rock','tree','entrance','exit','stairs','ladder','portal','berry-plot'];
// Candidate handoff is confined to the assembled canvas and exact source cell.
function groundObjectSuggestions(q){
 if(q?.format!=='pokemmo-v5-ground-assembly-review')throw Error('Choose current ground assembly');
 return q.marks.filter(m=>['item','npc','trainer','rock','tree'].includes(m.kind)).map(m=>{
  const p=m.cell,c=p&&q.cells[p.row*q.canvas.cols+p.col],o=c?.observations.find(x=>x.patchId===m.patchId),status=!o?'Outside calibrated extent':o.suggestion==='Masked / occluded'?'Occluded source tile':c.status==='Conflicting suggestions'?'Conflicting source suggestions':'Candidate — verify exact position';
  return {patchId:m.patchId,index:m.index,kind:m.kind,label:m.label,clip:m.clip,at:m.at,cell:p?{...p}:null,status,canPrepare:!!o&&o.suggestion!=='Masked / occluded'&&c.status!=='Conflicting suggestions',positionVerified:false,routeEnabled:false};
 });
}
// A matching observation must still be current and tied to the exact source,
// not merely share a name with another NPC or item.
function groundObjectSuggestionReview(q,records,fields,T){
 const review=groundObjectReview(q,records,fields,T),rows=groundObjectSuggestions(q).map((m,index)=>{
  const evidence=m.clip+' @ '+m.at+'s · '+m.patchId,matches=review.current.filter(x=>x.patchId===m.patchId&&x.kind===m.kind&&x.label===m.label&&x.evidence===evidence),same=matches.filter(x=>m.cell&&x.col===m.cell.col&&x.row===m.cell.row);
  let state='Unreviewed';
  if(matches.length>1)state='Multiple matching observations — compare';
  else if(matches.length===1)state=same.length?'Source position reviewed':'Different position reviewed — compare';
  else if(!m.canPrepare)state='Candidate blocked';
  const object=matches.length===1?matches[0]:null;
  const pending=object?[...(!object.interaction?['Interaction position']:object.interactionStatus==='Terrain unresolved'?['Interaction terrain']:[]),...(object.kind==='trainer'?(object.facing==='unknown'?['Trainer facing','Trainer range']:object.range===null?['Trainer range']:[]):[])]:[];
  return {...m,index,evidence,state,recordKeys:matches.map(x=>x.key),pending,canPrepare:m.canPrepare&&matches.length===0};
 });
 return {rows,reviewed:rows.filter(x=>x.state==='Source position reviewed').length,unreviewed:rows.filter(x=>x.state==='Unreviewed').length,compare:rows.filter(x=>x.state.endsWith('— compare')).length,blocked:rows.filter(x=>x.state==='Candidate blocked').length,notice:'Current same-source observation matches only. A reviewed source position does not establish object identity, completion or live routing.'};
}
function groundObjectRecord(q,input){
 const c=groundFieldCell(q,input.col,input.row),kind=input.kind,label=typeof input.label==='string'?input.label.trim():'',evidence=typeof input.evidence==='string'?input.evidence.trim():'',note=typeof input.note==='string'?input.note.trim():'';
 if(input.confirmed!==true||!groundObjectKinds.includes(kind)||!label||label.length>120||!evidence||evidence.length>200||!note||note.length>500||!c.observations.some(o=>o.patchId===input.patchId))throw Error('Confirm a named object, exact calibrated source cell and direct evidence');
 const facing=input.facing??'unknown',range=input.range??null;
 if(!['unknown','north','east','south','west'].includes(facing)||range!==null&&(!Number.isInteger(range)||range<0||range>20)||kind!=='trainer'&&(facing!=='unknown'||range!==null)||facing==='unknown'&&range!==null)throw Error('Trainer facing and observed range must be valid; leave unknown measurements blank');
 let interaction=null,interactionSignature=null;
 if(input.interaction!=null){
  const p=input.interaction,ic=groundFieldCell(q,p.col,p.row),distance=Math.abs(p.col-c.col)+Math.abs(p.row-c.row);
  if(!ic.observations.some(o=>o.patchId===input.patchId)||distance>1||['trainer','npc','rock','tree','berry-plot'].includes(kind)&&distance!==1)throw Error('Interaction cell must be directly observed in the same source and appropriately adjacent');
  interaction={col:p.col,row:p.row};interactionSignature=groundFieldSignature(q,ic);
 }
 const destination=typeof input.destination==='string'?input.destination.trim():'';
 if(destination.length>120||destination&&!['entrance','exit','stairs','ladder','portal'].includes(kind))throw Error('Destination hint is only for transition observations');
 const context=groundFieldContext(q),signature=groundFieldSignature(q,c),key=JSON.stringify([input.patchId,kind,label,c.col,c.row,evidence,facing,range,interaction,destination]);
 return {key,context,signature,interactionSignature,col:c.col,row:c.row,patchId:input.patchId,kind,label,facing,range,interaction,destination,evidence,note,confirmed:true};
}
function groundObjectReview(q,records,fieldRecords,T){
 if(!Array.isArray(records)||records.length>1000)throw Error('Invalid object observation collection');
 const context=groundFieldContext(q),field=groundFieldReview(q,fieldRecords,T),current=[],stale=[],seen=new Set();
 for(const x of records){
  if(!x||typeof x.key!=='string'||x.key.length>2000||typeof x.context!=='string'||x.context.length>200000||typeof x.signature!=='string'||x.signature.length>16000||x.interactionSignature!==null&&(typeof x.interactionSignature!=='string'||x.interactionSignature.length>16000)||!Number.isInteger(x.col)||!Number.isInteger(x.row)||typeof x.patchId!=='string'||!groundObjectKinds.includes(x.kind)||typeof x.label!=='string'||!x.label.trim()||x.label.length>120||typeof x.evidence!=='string'||!x.evidence.trim()||x.evidence.length>200||typeof x.note!=='string'||!x.note.trim()||x.note.length>500||x.confirmed!==true||!['unknown','north','east','south','west'].includes(x.facing)||x.range!==null&&(!Number.isInteger(x.range)||x.range<0||x.range>20)||x.kind!=='trainer'&&(x.facing!=='unknown'||x.range!==null)||x.facing==='unknown'&&x.range!==null||x.interaction!==null&&(!Number.isInteger(x.interaction?.col)||!Number.isInteger(x.interaction?.row))||typeof x.destination!=='string'||x.destination.length>120||x.destination&&!['entrance','exit','stairs','ladder','portal'].includes(x.kind))throw Error('Invalid object observation');
  const id=JSON.stringify([x.context,x.key]);if(seen.has(id))throw Error('Duplicate object observation');seen.add(id);
  let rebuilt;try{rebuilt=groundObjectRecord(q,x)}catch{}
  if(x.context!==context||!rebuilt||rebuilt.key!==x.key||rebuilt.signature!==x.signature||rebuilt.interactionSignature!==x.interactionSignature){stale.push(x);continue;}
  const terrain=x.interaction?field.cells[x.interaction.row*q.canvas.cols+x.interaction.col]?.terrain:null;
  const interactionStatus=!x.interaction?'Not recorded':terrain==='unknown'?'Terrain unresolved':T.canTraverse(terrain,new Set())?'Ordinary terrain observed':'Restricted or special terrain';
  current.push({...rebuilt,interactionStatus,identityVerified:false,routeEnabled:false});
 }
 return {current,stale,trainers:current.filter(x=>x.kind==='trainer').length,transitions:current.filter(x=>['entrance','exit','stairs','ladder','portal'].includes(x.kind)).length,walkable:false,notice:'Direct user-attested object observations, not verified identities, trainer sight lines or connected portals. Multiple poses and sources remain separate. Interaction terrain status is diagnostic; no route or map marker is activated.'};
}
function groundObjectSave(q,records,input,fieldRecords,T){
 groundObjectReview(q,records,fieldRecords,T);const x=groundObjectRecord(q,input),next=[...records.filter(r=>r.context!==x.context||r.key!==x.key),x];groundObjectReview(q,next,fieldRecords,T);return next;
}
function groundObjectReplace(q,records,input,fieldRecords,T){
 const review=groundObjectReview(q,records,fieldRecords,T),old=review.current.find(x=>x.key===input.replaceKey);
 if(!old||input.replaceContext!==old.context)throw Error('Original object observation changed; reopen current review');
 if(input.patchId!==old.patchId||input.evidence!==old.evidence)throw Error('Keep the original source and evidence reference; record separate observations for other footage');
 const next=groundObjectRecord(q,input);
 if(records.some(x=>x.context===next.context&&x.key===next.key&&x.key!==old.key))throw Error('Replacement duplicates another existing observation');
 const result=records.map(x=>x.context===old.context&&x.key===old.key?next:x);groundObjectReview(q,result,fieldRecords,T);return result;
}
function groundObjectExport(q,records,fieldRecords,T){
 const review=groundObjectReview(q,records,fieldRecords,T);
 return {format:'pokemmo-v5-object-review-candidate',version:1,context:groundFieldContext(q),...review,alignmentVerified:false};
}
// A single calibrated patch is sufficient for a local review; no artificial
// second patch or alignment edge is required for other floors.
function groundTileSingleAssembly(patch,input,T){
 const cal=groundTileCalibration(patch,input,T);
 return buildGroundAssembly([{patch,cal,offset:[0,0]}],{left:0,top:0,right:cal.cols,bottom:cal.rows},{referenceId:patch.id,edges:[],independentLoops:0,loopOffsetsConsistent:true},T);
}
function groundTrainerRiskReview(q,records,fieldRecords,T){
 const objects=groundObjectReview(q,records,fieldRecords,T),field=groundFieldReview(q,fieldRecords,T),dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]},poses=[],by=new Map();
 function mark(col,row,kind,key){const i=row*q.canvas.cols+col,entry=by.get(i)||{col,row,occupied:false,potential:false,uncertain:false,poses:[]};entry[kind]=true;if(!entry.poses.includes(key))entry.poses.push(key);by.set(i,entry);}
 for(const p of objects.current.filter(x=>x.kind==='trainer')){
  mark(p.col,p.row,'occupied',p.key);
  const d=dirs[p.facing],cells=[];let stop='Observed range limit',uncertain=false;
  if(!d||p.range===null)stop='Facing or range unknown';
  else for(let n=1;n<=p.range;n++){
   const col=p.col+d[0]*n,row=p.row+d[1]*n;
   if(col<0||row<0||col>=q.canvas.cols||row>=q.canvas.rows){stop='Canvas edge';break;}
   const c=field.cells[row*q.canvas.cols+col];
   if(c.terrain==='blocked'){stop='Observed blocked terrain — sight obstruction unverified';uncertain=true;cells.push({col,row,status:'Uncertain beyond obstruction'});mark(col,row,'uncertain',p.key);continue;}
   if(c.terrain==='unknown'||T.terrain[c.terrain]?.complex||T.terrain[c.terrain]?.requires?.length)uncertain=true;
   const kind=uncertain?'uncertain':'potential';mark(col,row,kind,p.key);cells.push({col,row,status:uncertain?'Uncertain sight line':'Potential sight line'});
  }
  poses.push({key:p.key,label:p.label,col:p.col,row:p.row,facing:p.facing,range:p.range,cells,stop,verified:false});
 }
 const cells=[...by.values()];
 return {poses,cells,occupied:cells.filter(x=>x.occupied).length,potential:cells.filter(x=>x.potential).length,uncertain:cells.filter(x=>x.uncertain).length,unknownRange:poses.filter(p=>p.range===null||p.facing==='unknown').length,walkable:false,notice:'Conditional trainer risk preview only. Unknown range is never invented. Uncertain terrain or physical obstruction makes the remaining ray uncertain, not safe; collision does not prove vision blocking. Multiple poses are combined without deduplicating trainers or assuming defeat state.'};
}
// Supplemental chronology is intentionally separate from the original
// four passage windows so saved source references remain stable.
function groundPassageWindows(routeId){
 const original=recordingFloorReview(routeId)?.windows||[];
 if(routeId!=='unova:relic-castle')return original;
 return [...original,{clip:'RC-C',from:'1F',to:'B1F',start:27,end:30,kind:'Sampled change of observed zone',passageVerified:false,reverseVerified:false,tile:null,supplemental:true,reviewOnly:true}];
}
function groundPassageReadiness(routeId,assemblies,records,fieldRecords,T){
 if(!Array.isArray(assemblies)||assemblies.length>24)throw Error('Choose up to 24 current review assemblies');
 const windows=groundPassageWindows(routeId),seen=new Set(),by=new Map();
 for(const q of assemblies){
  const context=groundFieldContext(q);if(seen.has(context))throw Error('Duplicate assembly');seen.add(context);
  const objects=groundObjectReview(q,records,fieldRecords,T),field=groundFieldReview(q,fieldRecords,T);
  const endpoints=objects.current.filter(x=>['entrance','exit','stairs','ladder','portal'].includes(x.kind)).map(x=>({key:x.key,label:x.label,kind:x.kind,patchId:x.patchId,col:x.col,row:x.row,destination:x.destination,terrain:field.cells[x.row*q.canvas.cols+x.col].terrain,interaction:x.interaction,interactionStatus:x.interactionStatus,context,routeEnabled:false}));
  if(!by.has(q.floor))by.set(q.floor,[]);by.get(q.floor).push({context,endpoints});
 }
 return windows.map(w=>{
  const from=by.get(w.from)||[],to=by.get(w.to)||[],departures=from.flatMap(x=>x.endpoints),arrivals=to.flatMap(x=>x.endpoints);
  return {...w,detail:recordedPassageDetail(w),fromAssemblies:from.length,toAssemblies:to.length,departures,arrivals,status:w.reviewOnly?'Observed floor change — mechanism and exact endpoints unresolved':!from.length||!to.length?'Calibrated floor review missing':!departures.length||!arrivals.length?'Direct endpoint observation missing':'Endpoint candidates present — exact passage pairing and access review required',paired:false,reverseVerified:false,routeEnabled:false};
 });
}
// Directed candidate pairings, tied to exact recorded window and current
// endpoint/terrain evidence. A review is never a live passage or reverse edge.
function groundPassageKey(w){return JSON.stringify([w.clip,w.from,w.to,w.start,w.end]);}
function groundPassageEndpointRef(x){return JSON.stringify([x.context,x.key,x.patchId,x.col,x.row,x.terrain,x.interactionStatus]);}
function groundPassagePairRecord(routeId,assemblies,objects,fields,input,T){
 const w=groundPassageReadiness(routeId,assemblies,objects,fields,T).find(w=>groundPassageKey(w)===input.window);
 if(!w||!w.detail||input.confirmed!==true||typeof input.note!=='string'||!input.note.trim()||input.note.length>500||!Number.isFinite(input.first)||!Number.isFinite(input.last)||input.first<w.start||input.last>w.end||input.first>=input.last||input.first>w.detail.last||input.last<w.detail.first)throw Error('Confirm exact departure and arrival evidence inside the recorded passage window');
 const a=w.departures.find(x=>groundPassageEndpointRef(x)===input.from),b=w.arrivals.find(x=>groundPassageEndpointRef(x)===input.to);
 if(!a||!b)throw Error('Select current departure and arrival observations from the correct floors');
 const sand=w.detail.mechanism==='Observed sand-trap descent',allowed=sand?['Sand trap drop']:['Stairs down','Ladder down','Other reviewed floor passage'];
 if(!allowed.includes(input.type))throw Error('Passage type conflicts with recorded mechanism');
 if(sand&&(a.terrain!=='sand-trap'||!['walk','sand','safe-sand','cave-floor'].includes(b.terrain)))throw Error('Sand drop requires reviewed trap-center departure and ordinary landing terrain');
 if(!sand&&(!T.canTraverse(a.terrain,new Set(T.fieldAbilities.map(x=>x.toLowerCase())))||!T.canTraverse(b.terrain,new Set(T.fieldAbilities.map(x=>x.toLowerCase())))))throw Error('Both passage endpoint terrains must be reviewed and ordinarily traversable');
 if(input.type==='Stairs down'&&a.kind!=='stairs'||input.type==='Ladder down'&&a.kind!=='ladder')throw Error('Departure object type must match the passage');
 if(!['unknown','repeatable','state-dependent'].includes(input.access))throw Error('Choose observed access status or leave unknown');
 if(input.approachConfirmed===true&&(!sand||!a.interaction||Math.abs(a.interaction.col-a.col)+Math.abs(a.interaction.row-a.row)!==1))throw Error('Confirm the actual adjacent sand-trap entry cell, not a guessed approach');
 return {window:input.window,from:input.from,to:input.to,type:input.type,first:input.first,last:input.last,access:input.access,approachConfirmed:input.approachConfirmed===true,note:input.note.trim(),confirmed:true,direction:'forward-only',reverseVerified:false,routeEnabled:false};
}
function groundPassagePairReview(routeId,assemblies,objects,fields,records,T){
 if(!Array.isArray(records)||records.length>100)throw Error('Invalid directed passage review collection');
 const seen=new Set(),current=[],stale=[];
 for(const x of records){
  if(!x||typeof x.window!=='string'||typeof x.from!=='string'||typeof x.to!=='string'||x.from.length>220000||x.to.length>220000||typeof x.note!=='string'||!x.note.trim()||x.note.length>500||x.confirmed!==true||!Number.isFinite(x.first)||!Number.isFinite(x.last)||x.first>=x.last||!['unknown','repeatable','state-dependent'].includes(x.access)||!['Sand trap drop','Stairs down','Ladder down','Other reviewed floor passage'].includes(x.type))throw Error('Invalid passage review record');
  if(seen.has(x.window))throw Error('Duplicate passage window review');seen.add(x.window);
  try{current.push(groundPassagePairRecord(routeId,assemblies,objects,fields,x,T));}catch(err){stale.push({record:x,reason:err.message});}
 }
 return {current,stale,walkable:false,notice:'Directed user-attested passage candidates only. Reverse travel, repeat access and state-independent traversal are not inferred. No active map or route connection is created.'};
}
function groundPassagePairSave(routeId,assemblies,objects,fields,records,input,T){
 groundPassagePairReview(routeId,assemblies,objects,fields,records,T);
 const x=groundPassagePairRecord(routeId,assemblies,objects,fields,input,T),next=[...records.filter(r=>r.window!==x.window),x];groundPassagePairReview(routeId,assemblies,objects,fields,next,T);return next;
}
// Compose a read-only navigation review from current evidence, never from an
// exported candidate grid. Each canvas keeps its own coordinates.
function groundNavigationCandidate(routeId,assemblies,objects,fields,passages,T){
 const readiness=groundPassageReadiness(routeId,assemblies,objects,fields,T),paired=groundPassagePairReview(routeId,assemblies,objects,fields,passages,T);
 const canvases=assemblies.map((q,i)=>{
  const field=groundFieldReview(q,fields,T),object=groundObjectReview(q,objects,fields,T),risk=groundTrainerRiskReview(q,objects,fields,T),riskBy=new Map(risk.cells.map(c=>[c.row*q.canvas.cols+c.col,c])),occupied=new Set(object.current.filter(x=>{const terrain=field.cells[x.row*q.canvas.cols+x.col].terrain;return ['trainer','npc'].includes(x.kind)||x.kind==='rock'&&terrain!=='smash-rock'||x.kind==='tree'&&terrain!=='cut-tree';}).map(x=>x.row*q.canvas.cols+x.col));
  const cells=field.cells.map((c,j)=>({col:c.col,row:c.row,terrain:c.terrain,fieldStatus:c.status,sourceStatus:q.cells[j].status,sourceObservations:q.cells[j].observations.map(o=>({...o,surface:o.surface.slice()})),sourceSignature:groundFieldSignature(q,q.cells[j]),fieldObservations:c.observations.map(o=>({patchId:o.patchId,terrain:o.terrain,evidence:o.evidence,note:o.note})),requires:(T.terrain[c.terrain]?.requires||[]).slice(),special:!!T.terrain[c.terrain]?.complex,encounter:!!T.terrain[c.terrain]?.encounter,occupied:occupied.has(j),trainerRisk:riskBy.has(j)?{potential:riskBy.get(j).potential,uncertain:riskBy.get(j).uncertain}:null}));
  const objectives=object.current.filter(x=>!['entrance','exit','stairs','ladder','portal'].includes(x.kind)).map(x=>({key:x.key,label:x.label,kind:x.kind,point:x.interaction,terrain:x.interaction?cells[x.interaction.row*q.canvas.cols+x.interaction.col].terrain:null,status:x.interactionStatus,routeEnabled:false}));
  const blockers=['Alignment and movement not independently verified'];
  if(field.reviewed<cells.length)blockers.push('Unclassified or conflicting terrain');
  if(risk.unknownRange)blockers.push('Trainer facing or range unresolved');
  if(objectives.some(x=>!x.point||x.terrain==='unknown'))blockers.push('Objective interaction evidence incomplete');
  return {id:'review-'+(i+1),context:groundFieldContext(q),floor:q.floor,elevation:q.elevation,patches:q.sections.map(s=>s.patchId),canvas:q.canvas,cells,objectives,objects:object.current,landmarkCandidates:groundObjectSuggestionReview(q,objects,fields,T).rows.map(({recordKeys,...m})=>m),risk,counts:{reviewed:field.reviewed,unknown:cells.length-field.reviewed,conflicts:field.conflicts,objectObservations:object.current.length,objectives:objectives.length},blockers,alignmentVerified:false,routeEnabled:false};
 });
 const by=new Map(canvases.map(x=>[x.context,x.id])),links=paired.current.map(p=>{
  const w=readiness.find(x=>groundPassageKey(x)===p.window),a=w.departures.find(x=>groundPassageEndpointRef(x)===p.from),b=w.arrivals.find(x=>groundPassageEndpointRef(x)===p.to);
  return {window:p.window,from:{canvasId:by.get(a.context),floor:w.from,col:a.col,row:a.row},to:{canvasId:by.get(b.context),floor:w.to,col:b.col,row:b.row},type:p.type,access:p.access,approach:p.approachConfirmed&&a.interaction?{canvasId:by.get(a.context),floor:w.from,...a.interaction}:null,direction:'forward-only',routeEnabled:false,reverseVerified:false};
 });
 const floors=[...new Set(recordedGroundGeometry(routeId).map(p=>p.floor))];
 return {format:'pokemmo-v5-navigation-review',version:1,routeId,canvases,links,missingFloors:floors.filter(f=>!canvases.some(c=>c.floor===f)),pendingPassages:readiness.filter(w=>!paired.current.some(p=>p.window===groundPassageKey(w))).map(w=>({from:w.from,to:w.to,status:w.status})),stalePassages:paired.stale.length,walkable:false,routeEnabled:false,notice:'Inactive navigation evidence bundle. Alternative canvases can overlap and must not be counted as distinct game tiles. No active routing or cross-canvas connection is created.'};
}
// Local hypothetical path only: existing router semantics, no guessed steps or
// special transitions. Unknown trainer ranges block avoidance-mode claims.
function groundNavigationLocalPreview(routeId,assemblies,objects,fields,passages,input,T){
 const q=groundNavigationCandidate(routeId,assemblies,objects,fields,passages,T),c=q.canvases.find(x=>x.id===input.canvasId);
 if(!c||input.context!==undefined&&input.context!==c.context)throw Error('Choose a current review canvas; calibration reference changed');
 if(!Array.isArray(input.abilities)||input.abilities.some(a=>!T.fieldAbilities.includes(a))||typeof input.avoidTrainers!=='boolean'||typeof input.avoidEncounters!=='boolean')throw Error('Choose explicit preview field abilities and avoidance options');
 const grid=T.create(c.canvas.cols,c.canvas.rows),validatePoint=p=>{if(!p||!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=grid.cols||p.row>=grid.rows)throw Error('Choose a point within the review canvas');return {col:p.col,row:p.row};};
 grid.start=validatePoint(input.start);grid.end=validatePoint(input.end);
 const base={canvasId:c.id,steps:[],actions:[],routeEnabled:false,walkable:false,notice:'Hypothetical path on user-attested local evidence only; no actual navigation or safety guarantee.'};
 if(input.avoidTrainers&&c.risk.unknownRange)return {...base,status:'Trainer avoidance unresolved — unknown facing or range'};
 grid.cells=c.cells.map(x=>x.occupied||input.avoidTrainers&&x.trainerRisk&&(x.trainerRisk.potential||x.trainerRisk.uncertain)?'blocked':x.terrain);
 const result=T.find(grid,false,false,input.abilities,input.avoidEncounters),steps=result.steps,actions=steps.slice(1).flatMap(p=>{const x=c.cells[p.row*grid.cols+p.col];return x.requires.length?[{...p,requires:x.requires,terrain:x.terrain}]:[];});
 return {...base,status:result.status==='Connected'?'Conditional local path':result.status,steps,actions};
}
// Conditional graph search, kept separate from live atlas routes. Sand traps
// are never ordinary walkable nodes; an explicitly attested adjacent entry
// becomes a directed composite step to the landing, not a reverse edge.
function groundNavigationMultiPreview(routeId,assemblies,objects,fields,passages,input,T){
 const q=groundNavigationCandidate(routeId,assemblies,objects,fields,passages,T);
 return groundNavigationSearch(q,input,T);
}
function groundNavigationSearch(q,input,T){
 if(!Array.isArray(input.abilities)||input.abilities.some(a=>!T.fieldAbilities.includes(a))||typeof input.avoidTrainers!=='boolean'||typeof input.avoidEncounters!=='boolean')throw Error('Choose explicit field abilities and avoidance options');
 const by=new Map(),entries=[];let size=0;
 for(const c of q.canvases){by.set(c.id,{c,offset:size});entries.push({c,offset:size});size+=c.cells.length;}
 if(size>200000)throw Error('Combined preview exceeds 200,000 cells');
 const resolve=p=>{const m=by.get(p?.canvasId);if(!m||p.context!==undefined&&p.context!==m.c.context||!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=m.c.canvas.cols||p.row>=m.c.canvas.rows)throw Error('Choose a current canvas and valid tile');const i=p.row*m.c.canvas.cols+p.col;return {m,i,id:m.offset+i};};
 const start=resolve(input.start),end=resolve(input.end),abilities=new Set(input.abilities.map(a=>a.toLowerCase())),dirs=[[0,-1,'north'],[1,0,'east'],[0,1,'south'],[-1,0,'west']],riskOK=(m,x)=>!x.occupied&&(!input.avoidTrainers||!m.c.risk.unknownRange&&!x.trainerRisk?.potential&&!x.trainerRisk?.uncertain),pass=(m,i)=>riskOK(m,m.c.cells[i])&&T.canTraverse(m.c.cells[i].terrain,abilities,input.avoidEncounters),adj=new Map(),gated=[];
 for(const l of q.links){
  const a=resolve(l.from),b=resolve(l.to),sand=l.type==='Sand trap drop';let src=a,reason='';
  if(l.access!=='repeatable')reason='Repeat access not established';
  else if(sand){
   if(!l.approach)reason='Actual adjacent trap entry not confirmed';
   else{src=resolve(l.approach);const dx=l.from.col-l.approach.col,dy=l.from.row-l.approach.row,d=dirs.find(v=>v[0]===dx&&v[1]===dy),t=src.m.c.cells[src.i].terrain;if(src.m!==a.m||!d||dirs.some(v=>v[2]===t)&&t!==d[2]||!pass(src.m,src.i)||!riskOK(a.m,a.m.c.cells[a.i])||input.avoidEncounters&&a.m.c.cells[a.i].encounter)reason='Trap entry restricted by terrain or avoidance';}
  }else if(!pass(a.m,a.i))reason='Departure terrain restricted';
  if(!reason&&!pass(b.m,b.i))reason='Arrival terrain restricted';
  if(reason){gated.push({window:l.window,reason});continue;}
  if(!adj.has(src.id))adj.set(src.id,[]);adj.get(src.id).push({id:b.id,link:l});
 }
 const base={steps:[],actions:[],crossings:[],directions:[],gated,routeEnabled:false,walkable:false,notice:'Conditional route review only. Crossings require user-attested repeat access; sand drops require a separately confirmed adjacent entry. No reverse routes, same-floor joins or real-world game verification are inferred.'};
 if(!pass(start.m,start.i)||!pass(end.m,end.i))return {...base,status:'Start or destination restricted'};
 const prev=new Int32Array(size);prev.fill(-2);prev[start.id]=-1;const queue=[start.id],crossAt=new Map(),loc=id=>{const m=entries.findLast(x=>x.offset<=id),i=id-m.offset;return {m,i};};
 for(let n=0;n<queue.length;n++){
  const id=queue[n];if(id===end.id)break;
  const {m,i}=loc(id),x=m.c.cells[i];
  const visit=(next,link)=>{if(prev[next]!==-2)return;prev[next]=id;queue.push(next);if(link)crossAt.set(next,link);};
  for(const [dx,dy,d] of dirs){if(dirs.some(v=>v[2]===x.terrain)&&x.terrain!==d)continue;const col=x.col+dx,row=x.row+dy;if(col<0||row<0||col>=m.c.canvas.cols||row>=m.c.canvas.rows)continue;const j=row*m.c.canvas.cols+col;if(pass(m,j))visit(m.offset+j);}
  for(const edge of adj.get(id)||[])visit(edge.id,edge.link);
 }
 if(prev[end.id]===-2)return {...base,status:'No conditional multi-floor path'};
 const ids=[];for(let id=end.id;id>=0;id=prev[id])ids.push(id);ids.reverse();
 const steps=ids.map(id=>{const {m,i}=loc(id),x=m.c.cells[i];return {mapId:m.c.id,floor:m.c.floor,col:x.col,row:x.row};}),crossings=[],actions=[];
 ids.slice(1).forEach((id,i)=>{const l=crossAt.get(id),p=steps[i+1],{m,i:j}=loc(id),x=m.c.cells[j];if(l)crossings.push({step:i+1,kind:l.type,note:l.type==='Sand trap drop'?'Enter confirmed adjacent trap center ('+l.from.col+', '+l.from.row+') and descend to '+l.to.floor:'Use reviewed directed passage to '+l.to.floor,requires:[...new Set([...(by.get(l.from.canvasId).c.cells[l.from.row*by.get(l.from.canvasId).c.canvas.cols+l.from.col].requires),...x.requires])],window:l.window,entry:l.approach,trigger:l.from});else if(x.requires.length)actions.push({...p,terrain:x.terrain,requires:x.requires.slice()});});
 return {...base,status:'Conditional multi-floor path',steps,actions,crossings,directions:T.directions(steps,crossings,actions)};
}
// Ordered story/objective preview. Required stops are checked before any
// optional detour. An optional visit must preserve reachability to the next
// required stop (or finish). Never mark an interaction as completed.
function groundNavigationObjectivePreview(routeId,assemblies,objects,fields,passages,input,T){
 const q=groundNavigationCandidate(routeId,assemblies,objects,fields,passages,T);
 return groundNavigationObjectiveSearch(q,input,T);
}
function groundNavigationObjectiveSearch(q,input,T){
 if(!Array.isArray(input.objectives)||input.objectives.length>12)throw Error('Choose up to 12 ordered objective observations');
 const by=new Map(q.canvases.map(c=>[c.id,c])),seen=new Set(),targets=input.objectives.map(x=>{
  const c=by.get(x?.canvasId),o=c?.objectives.find(y=>y.key===x.key);
  if(!c||x.context!==c.context||!o||typeof x.required!=='boolean')throw Error('Choose a current source-bound objective observation');
  const id=JSON.stringify([c.id,o.key]);if(seen.has(id))throw Error('Duplicate objective selection');seen.add(id);
  return {id,label:o.label,kind:o.kind,required:x.required,canvasId:c.id,floor:c.floor,point:o.point?{canvasId:c.id,context:c.context,...o.point}:null};
 });
 const base={steps:[],crossings:[],actions:[],legs:[],visits:[],omitted:[],routeEnabled:false,walkable:false,notice:'Ordered conditional route; visits indicate reaching an observed interaction tile, not item collection, battle completion or story progression. Optional stops are considered in supplied order, not globally optimized.'};
 const cache=new Map(),route=(start,end)=>{const key=JSON.stringify([start,end]);if(!cache.has(key))cache.set(key,groundNavigationSearch(q,{...input,start,end},T));return cache.get(key);},ok=r=>r.steps.length>0;
 const required=targets.filter(x=>x.required),check=[...required,{label:'Final destination',point:input.end,required:true}],blocked=[];
 // Validate start and finish even when a required stop has no interaction tile.
 route(input.start,input.end);
 let previous=input.start;
 for(const x of check){
  if(!x.point){blocked.push({label:x.label,reason:'Interaction tile not observed'});continue;}
  if(!ok(route(previous,x.point)))blocked.push({label:x.label,reason:'Required leg has no conditional path'});
  previous=x.point;
 }
 if(blocked.length)return {...base,status:'Required sequence unresolved',blocked,omitted:targets.map(x=>({...x,reason:'Required sequence unresolved'}))};
 let current=input.start;const result={...base,blocked:[],status:'Conditional objective route'};
 function append(r,target){
  const offset=Math.max(0,result.steps.length-1);
  result.steps.push(...(result.steps.length?r.steps.slice(1):r.steps));
  result.crossings.push(...r.crossings.map(x=>({...x,step:x.step+offset})));
  result.actions.push(...r.actions);
  result.legs.push({label:target.label,steps:r.steps.length-1,directions:r.directions,objectiveId:target.id||null});
  if(target.id)result.visits.push({id:target.id,label:target.label,kind:target.kind,floor:target.floor,point:target.point,required:target.required,step:result.steps.length-1,interactionCompleted:false});
  current=target.point;
 }
 for(let i=0;i<targets.length;i++){
  const t=targets[i],next=targets.slice(i+1).find(x=>x.required)?.point||input.end;
  if(!t.point){result.omitted.push({...t,reason:'Interaction tile not observed'});continue;}
  const leg=route(current,t.point);
  if(!ok(leg)||!t.required&&!ok(route(t.point,next))){
   if(t.required)return {...base,status:'Required sequence unresolved',blocked:[{label:t.label,reason:'Required leg has no conditional path'}]};
   result.omitted.push({...t,reason:!ok(leg)?'No conditional path to stop':'Would prevent reaching next required stop or destination'});continue;
  }
  append(leg,t);
 }
 const finish=route(current,input.end);
 if(!ok(finish))return {...base,status:'Required sequence unresolved',blocked:[{label:'Final destination',reason:'No conditional path'}]};
 append(finish,{label:'Final destination',point:input.end});
 if(result.omitted.length)result.status='Conditional route with optional stops omitted';
 return result;
}
// Compare explicit policies using the same current evidence and ordered stops.
// Metrics are graph visits, not encounter probabilities or real walking time.
function groundNavigationCompare(routeId,assemblies,objects,fields,passages,input,T){
 const q=groundNavigationCandidate(routeId,assemblies,objects,fields,passages,T),by=new Map(q.canvases.map(c=>[c.id,c])),policies=[['direct',false,false],['trainer-avoidance',true,false],['encounter-avoidance',false,true],['both',true,true]];
 const variants=policies.map(([id,avoidTrainers,avoidEncounters])=>{
  const opts={...input,avoidTrainers,avoidEncounters},r=input.objectives?.length?groundNavigationObjectiveSearch(q,opts,T):groundNavigationSearch(q,opts,T);
  const points=r.steps.map(p=>({c:by.get(p.mapId),p})),risk=(c,p)=>c.cells[p.row*c.canvas.cols+p.col].trainerRisk,enc=(c,p)=>c.cells[p.row*c.canvas.cols+p.col].encounter;
  const trigger=r.crossings.filter(x=>x.kind==='Sand trap drop').map(x=>({c:by.get(x.trigger.canvasId),p:x.trigger}));
  const exposures=[...points,...trigger],unknownCanvases=[...new Set(points.filter(({c})=>c.risk.unknownRange).map(({c})=>c.id))];
  return {id,avoidTrainers,avoidEncounters,status:r.status,available:r.steps.length>0,graphSteps:r.steps.length? r.steps.length-1:null,crossings:r.crossings.length,fieldActions:r.actions.length,encounterVisits:[...points.slice(1),...trigger].filter(({c,p})=>enc(c,p)).length,potentialRiskVisits:exposures.filter(({c,p})=>risk(c,p)?.potential).length,uncertainRiskVisits:exposures.filter(({c,p})=>risk(c,p)?.uncertain).length,unknownTrainerCanvases:unknownCanvases,visitedObjectives:r.visits?.length||0,omitted:r.omitted||[],route:r};
 });
 return {variants,routeEnabled:false,walkable:false,notice:'Four conditional routing policies, with identical requested stops and abilities. Counts are visits to reviewed cells, not encounter odds, actual trainer safety or travel time. Optional objectives can differ between policies. No policy is activated.'};
}
function groundObjectiveProgressReview(q,records){
 if(q?.format!=='pokemmo-v5-navigation-review'||!Array.isArray(q.canvases)||!Array.isArray(records)||records.length>2000)throw Error('Invalid objective progress collection');
 const identity=(context,key)=>JSON.stringify([context,key]),options=q.canvases.flatMap(c=>c.objectives.map(o=>({context:c.context,key:o.key,canvasId:c.id,floor:c.floor,label:o.label,kind:o.kind,point:o.point}))),by=new Map(options.map(o=>[identity(o.context,o.key),o])),seen=new Set(),current=[],stale=[];
 for(const x of records){
  if(!x||typeof x.context!=='string'||x.context.length>200000||typeof x.key!=='string'||!x.key||x.key.length>2000||!['completed','pending'].includes(x.status)||typeof x.note!=='string'||!x.note.trim()||x.note.length>500||!Number.isFinite(x.at)||x.at<0||x.confirmed!==true)throw Error('Invalid manual objective progress');
  const id=identity(x.context,x.key);if(seen.has(id))throw Error('Duplicate objective progress');seen.add(id);
  const record={context:x.context,key:x.key,status:x.status,note:x.note.trim(),at:x.at,confirmed:true},o=by.get(id);
  if(o)current.push(record);else stale.push(record);
 }
 const states=new Map(current.map(x=>[identity(x.context,x.key),x])),rows=options.map(o=>({...o,progress:states.get(identity(o.context,o.key))||null}));
 return {rows,current,stale,completed:current.filter(x=>x.status==='completed').length,total:rows.length,notice:'Manual progress applies to this exact observed objective and canvas only. Duplicate labels, other characters, alternate canvases and changed calibrations do not inherit completion. No route, battle state or item inventory is modified.'};
}
function groundObjectiveProgressSave(q,records,input,now=Date.now()){
 const review=groundObjectiveProgressReview(q,records),o=review.rows.find(x=>x.context===input.context&&x.key===input.key);
 if(!o)throw Error('Objective reference changed; reopen checklist');
 const x={context:o.context,key:o.key,status:input.status,note:input.note,at:now,confirmed:input.confirmed},next=[...records.filter(r=>r.context!==x.context||r.key!==x.key),x];
 groundObjectiveProgressReview(q,next);return next;
}
// Save itinerary intent, never a cached path. Canvas identity is its full
// calibration context, not its temporary display index.
function groundItineraryIntent(q,input,T){
 if(q?.format!=='pokemmo-v5-navigation-review'||!Array.isArray(input.objectives)||input.objectives.length>12||!Array.isArray(input.abilities)||input.abilities.some(a=>!T.fieldAbilities.includes(a))||typeof input.avoidTrainers!=='boolean'||typeof input.avoidEncounters!=='boolean'||typeof input.skipCompleted!=='boolean')throw Error('Invalid itinerary options');
 const lookup=x=>{const c=q.canvases.find(c=>c.context===x?.context);if(!c)throw Error('Saved canvas calibration no longer available');return c;};
 const point=x=>{const c=lookup(x);if(!Number.isInteger(x.col)||!Number.isInteger(x.row)||x.col<0||x.row<0||x.col>=c.canvas.cols||x.row>=c.canvas.rows)throw Error('Itinerary tile outside calibrated canvas');return {context:c.context,col:x.col,row:x.row};};
 const seen=new Set(),objectives=input.objectives.map(x=>{const c=lookup(x),o=c.objectives.find(o=>o.key===x.key),key=JSON.stringify([x.context,x.key]);if(!o||seen.has(key)||typeof x.required!=='boolean')throw Error('Saved objective missing, changed or duplicate');seen.add(key);return {context:c.context,key:o.key,required:x.required};});
 return {start:point(input.start),end:point(input.end),objectives,abilities:[...new Set(input.abilities)],avoidTrainers:input.avoidTrainers,avoidEncounters:input.avoidEncounters,skipCompleted:input.skipCompleted,compare:input.compare===true};
}
function groundItinerarySave(q,input,T,now=Date.now()){
 if(!Number.isFinite(now)||now<0)throw Error('Invalid itinerary timestamp');
 return {format:'pokemmo-v5-itinerary',version:1,routeId:q.routeId,savedAt:now,intent:groundItineraryIntent(q,input,T),checkpoint:null};
}
function groundItineraryValidate(q,raw,T){
 if(!raw||raw.format!=='pokemmo-v5-itinerary'||raw.version!==1||raw.routeId!==q.routeId||!Number.isFinite(raw.savedAt)||raw.savedAt<0)throw Error('Invalid saved itinerary');
 const intent=groundItineraryIntent(q,raw.intent,T);let checkpoint=null;
 if(raw.checkpoint!==null){
  const x=raw.checkpoint;if(!x||x.confirmed!==true||typeof x.note!=='string'||!x.note.trim()||x.note.length>500||!Number.isFinite(x.at)||x.at<0)throw Error('Invalid manual checkpoint');
  const c=q.canvases.find(c=>c.context===x.context);
  if(!c||!Number.isInteger(x.col)||!Number.isInteger(x.row)||x.col<0||x.row<0||x.col>=c.canvas.cols||x.row>=c.canvas.rows)throw Error('Saved checkpoint calibration unavailable');
  checkpoint={context:c.context,col:x.col,row:x.row,at:x.at,note:x.note.trim(),confirmed:true};
 }
 return {format:raw.format,version:1,routeId:q.routeId,savedAt:raw.savedAt,intent,checkpoint};
}
function groundItineraryCheckpoint(q,raw,input,T,now=Date.now()){
 const x=groundItineraryValidate(q,raw,T);
 return groundItineraryValidate(q,{...x,checkpoint:{context:input.context,col:input.col,row:input.row,note:input.note,confirmed:input.confirmed,at:now}},T);
}
function groundItineraryPrepare(q,input,progress,T){
 const intent=groundItineraryIntent(q,input,T),review=groundObjectiveProgressReview(q,progress),by=new Map(q.canvases.map(c=>[c.context,c])),bind=p=>({...p,canvasId:by.get(p.context).id}),skipped=[],objectives=[];
 for(const o of intent.objectives){const row=review.rows.find(x=>x.context===o.context&&x.key===o.key);if(intent.skipCompleted&&row.progress?.status==='completed')skipped.push({label:row.label,kind:row.kind,floor:row.floor,required:o.required,key:o.key,context:o.context});else objectives.push(bind(o));}
 return {input:{...intent,start:bind(intent.start),end:bind(intent.end),objectives},skipped,notice:'Only manually confirmed current objective records are excluded. No state changes, items or completed interactions are inferred.'};
}
function groundItineraryResume(q,raw,progress,T){
 const saved=groundItineraryValidate(q,raw,T);
 if(!saved.checkpoint)throw Error('Confirm current player tile before resuming; a preview is not a location observation');
 const {context,col,row}=saved.checkpoint;
 return groundItineraryPrepare(q,{...saved.intent,start:{context,col,row}},progress,T);
}
// Rebuild all usable review canvases from saved inputs. Incomplete graph
// staging is retained but does not generate a combined canvas.
function groundWorkspaceAssemblies(routeId,workspace,T){
 const w=groundWorkspaceValidate(routeId,workspace,T),patches=recordedGroundGeometry(routeId),by=new Map(w.calibrations.map(x=>[x.patchId,x.input])),assemblies=patches.filter(p=>by.has(p.id)).map(p=>groundTileSingleAssembly(p,by.get(p.id),T)),components=[],issues=[],remaining=w.links.slice();
 // Each connected component has an independent origin. Invalid or incomplete
 // components do not suppress valid assemblies on other floors.
 while(remaining.length){
  const edges=[remaining.shift()],ids=new Set([edges[0].firstId,edges[0].secondId]);
  for(let changed=true;changed;){changed=false;for(let i=0;i<remaining.length;){const e=remaining[i];if(!ids.has(e.firstId)&&!ids.has(e.secondId)){i++;continue;}edges.push(e);ids.add(e.firstId);ids.add(e.secondId);remaining.splice(i,1);changed=true;}}
  const ordered=[...new Set(w.links.filter(e=>edges.includes(e)).flatMap(e=>[e.firstId,e.secondId]))],key=JSON.stringify([...ids].sort()),component={key,patchIds:ordered,floor:patches.find(p=>p.id===ordered[0])?.floor,assembly:null,issue:null};
  try{if(ordered.some(id=>!by.has(id)))throw Error('Staged graph needs more calibrations');component.assembly=groundTileMultiAssembly(ordered.map(id=>({patch:patches.find(p=>p.id===id),input:by.get(id)})),w.links.filter(e=>edges.includes(e)),T);assemblies.push(component.assembly);}catch(err){component.issue=err.message;issues.push(component.floor+': '+err.message);}
  components.push(component);
 }
 return {workspace:w,assemblies,components,graphIssue:issues.join(' · ')||null};
}
// Floor summaries show independent review canvases, never a geographic
// arrangement. Same-frame disjoint views and unlinked chambers are not joined.
function groundFloorOverview(routeId,workspace,fields,objects,passages,T){
 const {assemblies,components,graphIssue}=groundWorkspaceAssemblies(routeId,workspace,T),patches=recordedGroundGeometry(routeId),nav=groundNavigationCandidate(routeId,assemblies,objects,fields,passages,T),by=new Map(nav.canvases.map(c=>[c.context,c])),candidate=recordedGroundComparison(routeId);
 const floors=[...new Set(patches.map(p=>p.floor))].sort((a,b)=>a==='1F'?-1:b==='1F'?1:Number(a.slice(1,-1))-Number(b.slice(1,-1))).map(floor=>{
  const pp=patches.filter(p=>p.floor===floor),cs=assemblies.filter(q=>q.floor===floor),groups=components.filter(c=>c.floor===floor),covered=new Set(cs.filter(q=>q.sections.length===1).map(q=>q.sections[0].patchId));
  return {floor,patches:pp.map(p=>({id:p.id,clip:p.clip,at:p.at,elevation:p.elevation,calibrated:covered.has(p.id),markers:p.marks.length})),canvases:cs.map(q=>{const c=by.get(groundFieldContext(q));return {id:c.id,patchIds:c.patches,cols:c.canvas.cols,rows:c.canvas.rows,reviewed:c.counts.reviewed,unknown:c.counts.unknown,conflicts:c.counts.conflicts,objects:c.counts.objectObservations,combined:q.sections.length>1,routeEnabled:false};}),components:groups.map(g=>({key:g.key,patchIds:g.patchIds,issue:g.issue,assembled:!!g.assembly})),candidateOverlaps:candidate.filter(c=>c.floor===floor).map(c=>({first:c.first,second:c.second,staticCount:c.staticCount,verified:false})),calibrated:covered.size,total:pp.length,complete:false};
 });
 return {floors,graphIssue,passages:nav.pendingPassages,paired:nav.links,walkable:false,notice:'Independent floor review catalog; section order is not a spatial layout. Combined canvases are conditional registrations and may overlap their individual source canvases. Cell counts must not be added as unique game tiles.'};
}
function groundReviewBackupValidate(routeId,raw,T){
 if(!raw||raw.format!=='pokemmo-v5-ground-review-backup'||raw.version!==1||raw.routeId!==routeId)throw Error('Invalid mapping review backup');
 const {workspace,assemblies,graphIssue}=groundWorkspaceAssemblies(routeId,raw.workspace,T),pick=(x,keys)=>Object.fromEntries(keys.map(k=>[k,x[k]])),fields=['context','signature','col','row','patchId','mode','terrain','evidence','note','confirmed'],objects=['key','context','signature','interactionSignature','col','row','patchId','kind','label','facing','range','interaction','destination','evidence','note','confirmed'],passages=['window','from','to','type','first','last','access','approachConfirmed','note','confirmed'],decisions=['key','type','action','source','note'];
 const normalize=(v,keys,limit)=>{if(!Array.isArray(v)||v.length>limit||v.some(x=>!x||typeof x!=='object'||Array.isArray(x)))throw Error('Invalid backup record collection');return v.map(x=>pick(x,keys));};
 const f=normalize(raw.fields,fields,2000),o=normalize(raw.objects,objects,1000).map(x=>({...x,interaction:x.interaction===null?null:pick(x.interaction||{},['col','row'])})),p=normalize(raw.passages,passages,100).map(x=>({...x,approachConfirmed:x.approachConfirmed===true})),d=normalize(raw.decisions,decisions,40000);
 // Empty sentinel validates record structure even if no calibrated canvas exists.
 const empty={format:'pokemmo-v5-ground-assembly-review',floor:'',elevation:'',canvas:{cols:0,rows:0},sections:[],registration:{},cells:[],marks:[]},currentF=new Set(),currentO=new Set(),currentD=new Set();
 for(const q of assemblies.length?assemblies:[empty]){
  const fr=groundFieldReview(q,f,T),ob=groundObjectReview(q,o,f,T),dr=groundAssemblyDecisions(q,d);
  fr.current.forEach(x=>currentF.add(JSON.stringify([x.context,x.signature,x.patchId])));ob.current.forEach(x=>currentO.add(JSON.stringify([x.context,x.key])));dr.current.forEach(x=>currentD.add(x.key));
 }
 const passageReview=groundPassagePairReview(routeId,assemblies,o,f,p,T),nav=groundNavigationCandidate(routeId,assemblies,o,f,p,T),progress=groundObjectiveProgressReview(nav,raw.progress),itinerary=raw.itinerary===null?null:groundItineraryValidate(nav,raw.itinerary,T);
 return {backup:{format:raw.format,version:1,routeId,workspace,fields:f,objects:o,passages:p,decisions:d,progress:[...progress.current,...progress.stale],itinerary},summary:{calibrations:workspace.calibrations.length,alignmentEdges:workspace.links.length,canvases:assemblies.length,graphIssue,fields:f.length,objects:o.length,passages:p.length,decisions:d.length,progress:raw.progress.length,itinerary:!!itinerary,staleFields:f.length-currentF.size,staleObjects:o.length-currentO.size,staleDecisions:d.length-currentD.size,stalePassages:passageReview.stale.length,staleProgress:progress.stale.length},routeEnabled:false};
}
// Best-effort rollback for synchronous browser storage failures. No writes
// occur until the caller has fully validated the proposed backup.
function groundReviewStorageReplace(storage,entries){
 if(!Array.isArray(entries)||entries.length>10||new Set(entries.map(x=>x[0])).size!==entries.length||entries.some(x=>!Array.isArray(x)||typeof x[0]!=='string'||typeof x[1]!=='string'))throw Error('Invalid backup storage transaction');
 const old=entries.map(([k])=>[k,storage.getItem(k)]),written=[];
 try{for(const [k,v] of entries){storage.setItem(k,v);written.push(k);}}catch(err){
  let failed=false;for(const k of written.reverse()){const v=old.find(x=>x[0]===k)[1];try{if(v===null)storage.removeItem(k);else storage.setItem(k,v);}catch{failed=true;}}
  if(failed)throw Error('Storage write failed and rollback incomplete; restore your previous backup');throw err;
 }
}
// Accept source-frame pixel measurements directly, without making the
// reviewer calculate homographies or normalized coordinates by hand.
function groundPixelCalibration(patch,input,T){
 if(!patch||input.confirmed!==true||input.clip!==patch.clip||input.at!==patch.at)throw Error('Confirm measurements on the exact recorded source frame');
 const project=planeTransform(patch.corners),point=p=>{
  if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||p[0]<0||p[0]>=1112||p[1]<0||p[1]>=512)throw Error('Enter source-frame pixel coordinates within 1112 × 512');
  const q=project(p);if(!q.every(v=>Number.isFinite(v)&&v>=-1e-8&&v<=1+1e-8))throw Error('Measured intersection lies outside the traced ground plane');
  return q.map(v=>Math.max(0,Math.min(1,v)));
 };
 const normalized={cols:Number(input.cols),rows:Number(input.rows),origin:point(input.origin),alongX:point(input.alongX),alongY:point(input.alongY),check:{col:Number(input.check?.col),row:Number(input.check?.row),point:point(input.check?.point)},confirmed:true};
 if(new Set([input.origin,input.alongX,input.alongY,input.check.point].map(JSON.stringify)).size!==4)throw Error('Use four distinct measured intersections');
 const calibration=groundTileCalibration(patch,normalized,T);
 return {normalized,calibration,source:{clip:patch.clip,at:patch.at,frameWidth:1112,frameHeight:512},tileVerified:false,walkable:false};
}
function groundCalibrationQueue(routeId,workspace,T){
 const {workspace:w,assemblies,graphIssue}=groundWorkspaceAssemblies(routeId,workspace,T),patches=recordedGroundGeometry(routeId),windows=groundPassageWindows(routeId),cal=new Map(w.calibrations.map(x=>[x.patchId,x.input]));
 const rows=patches.map(p=>{
  const refs=windows.flatMap(x=>{const d=recordedPassageDetail(x);if(!d)return [];return d.anchors.filter(a=>a.floor===p.floor&&a.at===p.at&&d.clip===p.clip).map(a=>({kind:a.kind,pixel:[a.x,a.y],projected:planeTransform(p.corners)([a.x,a.y]),tile:null,verified:false}));});
  const related=windows.filter(x=>x.from===p.floor||x.to===p.floor).map(x=>({from:x.from,to:x.to,clip:x.clip,start:x.start,end:x.end}));
  const calibrated=cal.has(p.id),c=calibrated?groundTileCalibration(p,cal.get(p.id),T):null;
  return {id:p.id,floor:p.floor,clip:p.clip,at:p.at,corners:p.corners.map(x=>x.slice()),references:refs,related,marks:p.marks.map(x=>({kind:x.kind,label:x.label,point:[x.x,x.y],verified:false})),calibrated,checkError:c?.checkError??null,status:calibrated?'Measured draft supplied — independent gameplay verification pending':'Needs four measured tile intersections and tile counts',priority:calibrated?0:related.length+refs.length+Number(p.floor==='B1F'),tileVerified:false};
 });
 rows.sort((a,b)=>Number(a.calibrated)-Number(b.calibrated)||b.priority-a.priority);
 return {rows,calibrated:rows.filter(x=>x.calibrated).length,total:rows.length,graphIssue,overlap:recordedOverlapReadiness(routeId),passages:windows.map(x=>({from:x.from,to:x.to,clip:x.clip,departureCalibrated:rows.some(p=>p.floor===x.from&&p.calibrated),arrivalCalibrated:rows.some(p=>p.floor===x.to&&p.calibrated)})),walkable:false,notice:'Source-frame references and approximate markers are review aids, not tile intersections or collision evidence. Priority ranks missing calibrations by related passages, exact-frame anchor availability and the existing B1F motion study.'};
}
// Project a bounded source-pixel neighborhood, not a statistical confidence
// interval. Conservative bounding cells include any intersected tile.
function groundMarkerCandidates(patch,input,pixel,radius,T){
 const cal=groundTileCalibration(patch,input,T);
 if(!Array.isArray(pixel)||pixel.length!==2||!pixel.every(Number.isFinite)||pixel[0]<0||pixel[0]>=1112||pixel[1]<0||pixel[1]>=512||![2,5,10].includes(radius))throw Error('Choose source pixel and a 2, 5 or 10 pixel review radius');
 const project=planeTransform(patch.corners),unit=p=>{const [x,y]=project(p);return [(x-cal.origin[0])/cal.dx,(y-cal.origin[1])/cal.dy];};
 const [x,y]=pixel,box=[[x-radius,y-radius],[x+radius,y-radius],[x+radius,y+radius],[x-radius,y+radius]],clipped=clipGroundPolygon(box,patch.corners),center=unit(pixel);
 const points=clipped.map(unit),bounds=points.length?[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))]:null;
 const cells=[];if(bounds){const [l,t,r,b]=bounds;for(let row=Math.max(0,Math.floor(t));row<=Math.min(cal.rows-1,Math.floor(b));row++)for(let col=Math.max(0,Math.floor(l));col<=Math.min(cal.cols-1,Math.floor(r));col++)cells.push({col,row});}
 const centerInside=center[0]>=0&&center[1]>=0&&center[0]<cal.cols&&center[1]<cal.rows,partial=box.some(p=>{const [u,v]=unit(p);return u<0||v<0||u>=cal.cols||v>=cal.rows;});
 return {pixel:pixel.slice(),radius,center,centerCell:centerInside?{col:Math.floor(center[0]),row:Math.floor(center[1])}:null,cells,partial,status:!cells.length?'Outside calibrated extent':partial?'Extent boundary — review required':cells.length===1?'One candidate cell':'Multiple candidate cells',positionVerified:false,walkable:false};
}
function groundRecordedMarkerReview(routeId,patchId,input,radius,T){
 const patch=recordedGroundGeometry(routeId).find(p=>p.id===patchId);if(!patch)throw Error('Choose a recorded patch');
 const frame=[...recordedGeometry(routeId),...(relicSupplementalEvidence(routeId)?.frames||[])].find(f=>f.id===patch.frame),refs=(recordingFloorReview(routeId)?.windows||[]).flatMap(w=>{const d=recordedPassageDetail(w);return (d?.anchors||[]).filter(a=>a.floor===patch.floor&&a.at===patch.at&&d.clip===patch.clip).map(a=>({kind:'passage',label:a.kind,pixel:[a.x,a.y]}));});
 const marks=frame.marks.filter(m=>patch.marks.some(p=>p.kind===m.kind&&p.label===m.label)).map(m=>({kind:m.kind,label:m.label,pixel:[m.x,m.y]}));
 const draft=groundTileDraft(patch,groundTileCalibration(patch,input,T),T),known=routeId==='unova:relic-castle'?{'rc-c-b1-revive':{'Revive candidate before pickup':'rc-c-revive'},'rc-d-b2-fire-spin':{'TM - Fire Spin candidate before pickup':'rc-d-fire-spin'},'rc-c-1f-fossil':{'Backpacker candidate beside central wall':'rc-c-fossil'}}:{};
 const rows=[...refs,...marks].map(m=>{const r=groundMarkerCandidates(patch,input,m.pixel,radius,T),cells=r.cells.map(c=>({...c,suggestion:draft.cells[c.row*draft.grid.cols+c.col].suggestion})),masked=cells.filter(c=>c.suggestion==='Masked / occluded').length,observationId=known[patch.frame]?.[m.label]||null;return {...m,...r,cells,masked,unmasked:cells.length-masked,observationId,status:masked?'Masked candidate area — review required':r.status,clip:patch.clip,at:patch.at}});
 return {patchId,radius,rows,single:rows.filter(x=>x.status==='One candidate cell').length,ambiguous:rows.filter(x=>x.status!=='One candidate cell').length,walkable:false,notice:'Pixel-radius sensitivity only; traced marker positions and calibration are approximate. Occluded candidate cells require review. An associated recording observation does not establish an exact tile or create an active marker.'};
}
// Build contiguous same-source review runs, with hazards first. No terrain
// classification is inferred from shape or color.
function groundTerrainReviewQueue(q,records,T){
 const review=groundFieldReview(q,records,T),runs=[],completed=new Set(review.current.map(x=>JSON.stringify([x.patchId,x.col,x.row]))),priority=(c,o)=>c.status==='Conflicting suggestions'?0:o.suggestion.startsWith('Sand pit')||o.suggestion.startsWith('Masked')?1:o.suggestion==='Unresolved boundary'?2:3;
 for(const section of q.sections){
  for(let row=0;row<q.canvas.rows;row++){
   let run=null;
   for(let col=0;col<q.canvas.cols;col++){
    const c=q.cells[row*q.canvas.cols+col],o=c.observations.find(x=>x.patchId===section.patchId),done=completed.has(JSON.stringify([section.patchId,col,row]));
    if(!o||done){run=null;continue;}
    const rank=priority(c,o),key=JSON.stringify([rank,o.suggestion,o.surface.slice().sort()]);
    if(!run||run.group!==key){run={patchId:section.patchId,clip:o.clip,at:o.at,row,firstCol:col,lastCol:col,count:1,priority:rank,suggestion:o.suggestion,surface:o.surface.slice(),group:key};runs.push(run);}
    else{run.lastCol=col;run.count++;}
   }
  }
 }
 runs.sort((a,b)=>a.priority-b.priority||a.patchId.localeCompare(b.patchId)||a.row-b.row||a.firstCol-b.firstCol);
 return {runs,remainingObservations:runs.reduce((n,x)=>n+x.count,0),reviewed:review.reviewed,conflicts:review.conflicts,walkable:false,notice:'Review groups share a source and visual suggestion, not proven terrain. Each tile still requires direct field evidence; unknown and conflicting classifications remain inactive.'};
}
function groundFieldSaveRun(q,records,input,T){
 if(input.confirmed!==true||!Number.isInteger(input.row)||!Number.isInteger(input.firstCol)||!Number.isInteger(input.lastCol)||input.lastCol<input.firstCol||input.lastCol-input.firstCol>=50)throw Error('Confirm a directly observed run of 1–50 adjacent cells');
 const queue=groundTerrainReviewQueue(q,records,T);
 if(!queue.runs.some(r=>r.patchId===input.patchId&&r.row===input.row&&r.firstCol<=input.firstCol&&r.lastCol>=input.lastCol))throw Error('Run must lie within one current unreviewed source group');
 const additions=[];for(let col=input.firstCol;col<=input.lastCol;col++)additions.push(groundFieldRecord(q,{...input,col},T));
 const next=[...records,...additions];groundFieldReview(q,next,T);return next;
}
// Source-level evidence readiness, deliberately independent of profile completion.
// Match independently recorded pickups to existing checklist records by exact floor
// and item name. Do not resolve duplicate identities or mark player completion.
function relicRecordedObjectReferences(route){
 if(route?.id!=='unova:relic-castle'||!Array.isArray(route.items))return [];
 const e=relicSupplementalEvidence(route.id),rows=[];
 for(const o of e.observations.filter(x=>x.kind==='item'||x.kind==='choice'||x.kind==='battle')){
  const names=o.kind==='choice'?o.options:o.kind==='item'?[o.label]:[];
  const items=names.map(name=>{const candidates=route.items.filter(i=>i.name===name&&i.floor===o.floor);
   const match=candidates.length===1&&typeof candidates[0].id==='string'?candidates[0]:null;
   return {name,itemId:match?.id||null,status:match?'Exact name and floor reference':candidates.length>1?'Ambiguous item reference':'Reference unavailable',choiceGroup:match?.choiceGroup||null,observedAcquisition:o.acquisitionObserved===true&&(o.kind!=='choice'||o.observedChoice===name),profileCompleted:false,locationVerified:false};
  });
  if(o.kind==='choice'&&(items.some(i=>!i.choiceGroup)||new Set(items.map(i=>i.choiceGroup)).size!==1))for(const i of items){i.itemId=null;i.status='Choice group unresolved'}
  rows.push({observationId:o.id,floor:o.floor,clip:o.clip,start:o.start,end:o.end,label:o.label,items,trainerCandidates:o.kind==='battle'?(route.trainers||[]).filter(t=>t.floor===o.floor&&t.name==='Team Plasma Grunt').map(t=>t.id):[],trainerIdentityVerified:false,species:o.species?.slice()||[],profileCompleted:false,locationVerified:false,routeEnabled:false});
 }
 return rows;
}
function relicSupplementalReadiness(routeId,workspace,T){
 const evidence=relicSupplementalEvidence(routeId);if(!evidence)return null;
 const {workspace:w}=groundWorkspaceAssemblies(routeId,workspace,T),calibrated=new Set(w.calibrations.map(x=>x.patchId)),patches=recordedGroundGeometry(routeId),links={'rc-c-revive':['rc-c-b1-revive-ground'],'rc-c-fossil':['rc-c-1f-west-ground'],'rc-d-fire-spin':['rc-d-b2-fire-spin-ground'],'rc-c-descent':['rc-c-1f-west-ground','rc-c-1f-east-ground','rc-c-b1-revive-ground'],'rc-c-plasma':['rc-c-b1-lower-ground']};
 const rows=evidence.observations.map(o=>{const exact=(links[o.id]||[]).map(id=>patches.find(p=>p.id===id)).filter(Boolean).map(p=>({patchId:p.id,calibrated:calibrated.has(p.id)}));return {...o,patches:exact,status:!exact.length?'Recorded evidence only — no source patch linked':exact.every(p=>p.calibrated)?'Calibration draft available — exact location review pending':'Source patch available — calibration needed',profileCompleted:false,locationVerified:false};});
 return {rows,linked:rows.filter(x=>x.patches.length).length,acquisitions:rows.filter(x=>x.acquisitionObserved).length,encounter:evidence.encounter,routeEnabled:false,notice:'Source references only. Linking a trace does not establish a trigger, item position, trainer identity or completion for a current profile.'};
}
// Layered display is diagnostic only. Each canvas keeps its own aspect ratio
// and coordinate system. Unresolved terrain is never given a walkable color.
// Viewport geometry stays in tile units; no changes to calibration or source.
function groundMapViewport(c,input={}){
 const {cols,rows}=c.canvas,zoom=input.zoom??1;if(![1,2,4,8].includes(zoom))throw Error('Choose 1, 2, 4 or 8 times zoom');
 const width=cols/zoom,height=rows/zoom,x=input.x??(cols-width)/2,y=input.y??(rows-height)/2;
 if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Invalid map viewport position');
 return {zoom,x:Math.max(0,Math.min(cols-width,x)),y:Math.max(0,Math.min(rows-height,y)),width,height};
}
function groundTileInspect(bundle,canvasId,point,progress=[]){
 if(bundle?.format!=='pokemmo-v5-navigation-review')throw Error('Choose current review evidence');
 const c=bundle.canvases.find(x=>x.id===canvasId);
 if(!c||point?.context!==c.context||!Number.isInteger(point.col)||!Number.isInteger(point.row)||point.col<0||point.row<0||point.col>=c.canvas.cols||point.row>=c.canvas.rows)throw Error('Select a tile from the current calibrated canvas');
 const same=p=>p&&p.col===point.col&&p.row===point.row,cell=c.cells[point.row*c.canvas.cols+point.col],review=groundObjectiveProgressReview(bundle,progress),statuses=new Map(review.rows.filter(o=>o.context===c.context).map(o=>[o.key,o.progress?.status||'pending']));
 const objects=c.objects.filter(o=>same(o)||same(o.interaction)).map(o=>({...o,atMarker:!!same(o),atInteraction:!!same(o.interaction),progress:statuses.get(o.key)||null}));
 const risk=c.risk.cells.find(same)||null,passages=bundle.links.flatMap(l=>[['departure',l.from],['arrival',l.to],['approach',l.approach]].filter(([,p])=>p?.canvasId===c.id&&same(p)).map(([role])=>({role,type:l.type,access:l.access,window:l.window,routeEnabled:false})));
 return {context:c.context,canvasId:c.id,col:point.col,row:point.row,cell,objects,landmarkCandidates:(c.landmarkCandidates||[]).filter(m=>same(m.cell)),risk,passages,unknownTrainerRanges:c.risk.unknownRange,walkable:false,routeEnabled:false,notice:'Tile inspection is source-bound review evidence; no actual movement, interaction completion or collision verification is inferred.'};
}
function groundLayeredMap(bundle,canvasId,layers,T,view={}){
 if(bundle?.format!=='pokemmo-v5-navigation-review'||!Array.isArray(layers)||layers.some(x=>!['terrain','uncertainty','objects','interaction','trainers','passages','landmarks','surface-evidence'].includes(x)))throw Error('Invalid map review layers');
 const c=bundle.canvases.find(x=>x.id===canvasId);if(!c)throw Error('Choose current review canvas');
 const viewport=groundMapViewport(c,view),selected=view.selected??null;if(selected&&(selected.context!==c.context||!Number.isInteger(selected.col)||!Number.isInteger(selected.row)||selected.col<0||selected.row<0||selected.col>=c.canvas.cols||selected.row>=c.canvas.rows))throw Error('Selected tile is stale or outside canvas');
 const on=new Set(layers),esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),colors={unknown:'#424650',walk:'#9aa789',blocked:'#4c3d38',grass:'#52794d','long-grass':'#365d42','cave-floor':'#8d8580',sand:'#bf9e66','safe-sand':'#dfc793','sand-trap':'#9e542c','sand-rim':'#b77942','shallow-water':'#78b7cb',surf:'#387cac','cut-tree':'#317044','smash-rock':'#96908c',waterfall:'#3577ae','rock-climb':'#9b8068','dark-cave':'#75658e'},icons={trainer:'T',npc:'N',item:'I','hidden-item':'H',rock:'R',tree:'C','berry-plot':'B',entrance:'E',exit:'E',stairs:'S',ladder:'L',portal:'P'},endpointKinds=new Set(['entrance','exit','stairs','ladder','portal']);
 const tile=(x,fill,extra='',label='')=>'<rect x="'+x.col+'" y="'+x.row+'" width="1" height="1" fill="'+fill+'" '+extra+'>'+(label?'<title>'+esc(label)+'</title>':'')+'</rect>';
 const parts=[],inView=x=>x.col+1>viewport.x&&x.col<viewport.x+viewport.width&&x.row+1>viewport.y&&x.row<viewport.y+viewport.height,visibleCells=c.cells.filter(inView);
 parts.push('<g data-layer="terrain">'+visibleCells.map(x=>tile(x,on.has('terrain')?(colors[x.terrain]||'#806d9c'):'#353940','stroke="#fff" stroke-opacity=".14" stroke-width=".025"',on.has('terrain')?x.col+', '+x.row+' · '+x.terrain+(x.requires.length?' · '+x.requires.join(', '):''):'')).join('')+'</g>');
 if(on.has('surface-evidence'))parts.push('<g data-layer="surface-evidence">'+visibleCells.filter(x=>x.terrain==='unknown'&&x.sourceObservations?.length).map(x=>{
 const observations=x.sourceObservations,first=observations[0],conflict=x.sourceStatus==='Conflicting suggestions',masked=observations.some(o=>o.suggestion==='Masked / occluded'),trap=observations.some(o=>o.suggestion==='Sand pit overlap — trigger unknown'),surface=first.surface||[],color=conflict?'#ba82ba':masked?'#687079':trap?'#df902f':first.suggestion==='Visible surface — collision unverified'?(surface.includes('landing')?'#65a8d6':surface.includes('stone')?'#a5a5a5':'#d9b36b'):'#747c88';
 return tile(x,color,'fill-opacity=".65" stroke="#fff" stroke-opacity=".2" stroke-width=".025"',observations.map(o=>o.clip+' @ '+o.at+'s · '+o.suggestion+(o.surface.length?' · '+o.surface.join(', '):'')).join(' / '));
 }).join('')+'</g>');
 if(on.has('uncertainty'))parts.push('<g data-layer="uncertainty">'+visibleCells.filter(x=>x.terrain==='unknown'||x.sourceStatus==='Conflicting suggestions').map(x=>tile(x,'none','stroke="'+(x.fieldStatus==='Conflicting field evidence'?'#ff5b63':x.sourceStatus==='Conflicting suggestions'?'#e5a444':'#9ca3af')+'" stroke-width=".08" stroke-dasharray=".16 .1"',x.fieldStatus+' · '+x.sourceStatus)).join('')+'</g>');
 if(on.has('trainers'))parts.push('<g data-layer="trainers">'+c.risk.cells.filter(x=>x.potential||x.uncertain).map(x=>tile(x,x.uncertain?'#f7af48':'#e95a60','fill-opacity=".42"',x.uncertain?'Uncertain trainer sight':'Potential trainer sight')).join('')+'</g>');
 const visible=c.objects.filter(o=>endpointKinds.has(o.kind)?on.has('passages'):on.has('objects')||o.kind==='trainer'&&on.has('trainers'));
 if(on.has('interaction'))parts.push('<g data-layer="interaction">'+visible.filter(o=>o.interaction).map(o=>'<path d="M'+(o.col+.5)+' '+(o.row+.5)+' L'+(o.interaction.col+.5)+' '+(o.interaction.row+.5)+'" stroke="#a5e6ff" stroke-width=".07" stroke-dasharray=".13 .08"/><circle cx="'+(o.interaction.col+.5)+'" cy="'+(o.interaction.row+.5)+'" r=".16" fill="none" stroke="#a5e6ff" stroke-width=".07"><title>'+esc(o.label+' · '+o.interactionStatus)+'</title></circle>').join('')+'</g>');
 parts.push('<g data-layer="objects">'+visible.map(o=>'<g><circle cx="'+(o.col+.5)+'" cy="'+(o.row+.5)+'" r=".34" fill="'+(endpointKinds.has(o.kind)?'#4e90c6':o.kind==='trainer'?'#b83e52':o.kind==='item'||o.kind==='hidden-item'?'#b67d34':'#6053a4')+'" stroke="#fff" stroke-width=".04"/><text x="'+(o.col+.5)+'" y="'+(o.row+.63)+'" fill="#fff" font-size=".36" text-anchor="middle">'+icons[o.kind]+'</text><title>'+esc(o.label+' · '+o.kind+(o.kind==='trainer'?' · '+o.facing+' · range '+(o.range??'unknown'):''))+'</title></g>').join('')+'</g>');
 if(on.has('landmarks'))parts.push('<g data-layer="landmarks">'+(c.landmarkCandidates||[]).filter(m=>m.cell&&inView(m.cell)&&m.state!=='Source position reviewed').map(m=>{const {col,row}=m.cell,x=col+.5,y=row+.5,color=m.state==='Candidate blocked'?'#ed9b62':m.state.endsWith('— compare')?'#d8a2ff':'#a5e6ff';return '<g><path d="M'+x+' '+(y-.42)+' L'+(x+.42)+' '+y+' L'+x+' '+(y+.42)+' L'+(x-.42)+' '+y+' Z" fill="none" stroke="'+color+'" stroke-width=".09" stroke-dasharray=".15 .07"/><title>'+esc(m.label+' · '+m.state+' · '+m.status+' · '+m.clip+' @ '+m.at+'s · unverified')+'</title></g>'}).join('')+'</g>');
 if(on.has('passages'))parts.push('<g data-layer="passages">'+bundle.links.flatMap(l=>[['from',l.from],['to',l.to]].filter(([,p])=>p.canvasId===c.id).map(([role,p])=>'<circle cx="'+(p.col+.5)+'" cy="'+(p.row+.5)+'" r=".44" fill="none" stroke="#71c7f8" stroke-width=".08" stroke-dasharray=".18 .09"><title>'+esc(role+' · '+l.type+' · '+l.access+' · inactive')+'</title></circle>')).join('')+'</g>');
 if(selected)parts.push('<rect data-layer="selection" x="'+(selected.col+.06)+'" y="'+(selected.row+.06)+'" width=".88" height=".88" fill="none" stroke="#fff" stroke-width=".12"/>');
 return {svg:'<svg data-ground-map-svg="1" viewBox="'+[viewport.x,viewport.y,viewport.width,viewport.height].join(' ')+'" role="img" aria-label="Conditional layered map review, not active navigation" style="width:100%;max-height:520px;height:auto">'+parts.join('')+'</svg>',viewport,canvasId:c.id,context:c.context,layers:[...on],counts:c.counts,unknownRange:c.risk.unknownRange,routeEnabled:false,walkable:false};
}
function groundTileAssemblySvg(q){
 if(q?.format!=='pokemmo-v5-ground-assembly-review')throw Error('Choose a ground assembly review');
 const {cols,rows}=q.canvas,colors={'Uncovered':'#292929','Single source':'#789b89','Matching suggestions':'#6994b3','Conflicting suggestions':'#d99a45'};
 const rects=q.cells.map(c=>'<rect x="'+c.col+'" y="'+c.row+'" width="1" height="1" fill="'+colors[c.status]+'" stroke="#fff" stroke-opacity=".2" stroke-width=".025"/>').join('');
 const marks=q.marks.filter(m=>m.canvasPoint).map(m=>'<circle cx="'+m.canvasPoint[0]+'" cy="'+m.canvasPoint[1]+'" r=".18" fill="#111" stroke="#fff" stroke-width=".06"/>').join('');
 return '<svg viewBox="0 0 '+cols+' '+rows+'" role="img" aria-label="Conditional assembled review canvas, not a walking map" style="width:100%;max-height:420px;height:auto">'+rects+marks+'</svg>';
}
function groundTileSectionSvg(q){
 if(!q?.passesDiagnostic)return '';
 const {left,top,right,bottom}=q.overlap,w=right-left,h=bottom-top;
 const rects=q.rows.map(c=>'<rect x="'+(c.col-left)+'" y="'+(c.row-top)+'" width="1" height="1" fill="'+(c.status==='Matching suggestion'?'#6994b3':'#d99a45')+'" stroke="#fff" stroke-opacity=".35" stroke-width=".025"/>').join('');
 return '<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Conditional overlap comparison, not a merged map" style="width:100%;max-height:420px;height:auto">'+rects+'</svg>';
}
function groundTileDraftSvg(patch,d){
 const c=d.calibration,base=recordedGroundSvg(patch),rects=d.cells.map(q=>'<rect x="'+(c.origin[0]+q.col*c.dx)*600+'" y="'+(c.origin[1]+q.row*c.dy)*300+'" width="'+c.dx*600+'" height="'+c.dy*300+'" fill="'+(q.suggestion.startsWith('Sand pit')?'#e89935':q.suggestion.startsWith('Masked')?'#555':'none')+'" fill-opacity=".25" stroke="#fff" stroke-opacity=".7" stroke-width="1"/>').join('');
 return base.replace('</svg>',rects+'</svg>');
}
function recordedPassageDetail(w){
 const x=relicPassageDetails.find(x=>x.clip===w.clip&&x.from===w.from&&x.to===w.to);
 if(!x||x.first<w.start||x.last>w.end)return null;
 return {...x,frameWidth:1112,frameHeight:512,globalCoordinates:null,repeatAccessVerified:false,reverseVerified:false,tileVerified:false,anchors:x.anchors.map(p=>({...p,tile:null}))};
}
function recordedPassageWindows(routes,maps,T,links=[]){
 const rows=[];
 for(const route of routes.filter(r=>r.id==='unova:relic-castle')){
  const q=recordingFloorReview(route.id);
  for(const w of q.windows){
   const key=JSON.stringify([route.id,w.clip,w.start,w.end,w.from,w.to]);
   const endpoints=floor=>maps.filter(m=>m.region===route.region&&m.title===route.name&&m.floor===floor).flatMap(m=>{try{T.validate(m.tileGrid);return m.tileGrid.portals.map(p=>({ref:T.portalRef(m,p),title:m.title,floor:m.floor}))}catch{return []}});
   const from=endpoints(w.from),to=endpoints(w.to),associated=links.filter(l=>l.recordedWindow===key);
   const valid=associated.filter(l=>{try{
    const a=maps.find(m=>m.id===l.from.mapId),b=maps.find(m=>m.id===l.to.mapId),src=l.passage||l.sandDrop;
    if(!a||!b||!src||src.source!==w.clip||src.first<w.start||src.last>w.end||!from.some(x=>JSON.stringify(x.ref)===JSON.stringify(l.from))||!to.some(x=>JSON.stringify(x.ref)===JSON.stringify(l.to)))return false;
    if(!T.sectionLinkValid(l,a,b))return false;
    if(l.passage)T.reviewedPassage(a,b,l.from,l.to,{...l.passage,requires:l.requires,confirmed:true});
    return true;
   }catch{return false}});
   rows.push({key,routeId:route.id,area:route.name,...w,detail:recordedPassageDetail(w),fromOptions:from,toOptions:to,valid:valid.length,stale:associated.length-valid.length,staleOptions:associated.filter(l=>!valid.includes(l)).map(l=>({token:JSON.stringify(l),from:l.from,to:l.to,type:l.passage?.type||l.kind||'Unknown',note:l.passage?.note||l.note||''})),status:valid.length&&associated.length>valid.length?'Reviewed link and stale alternatives':valid.length?'Reviewed directed link':associated.length?'Linked evidence needs review':from.length&&to.length?'Marked endpoints available — review recording':'Marked endpoints missing'});
  }
 }
 return rows;
}
function recordedPassageLink(routes,maps,T,R,links,input){
 const w=recordedPassageWindows(routes,maps,T,links).find(x=>x.key===input.key);
 if(!w||input.confirmed!==true||input.stateIndependent!==true)throw Error('Confirm the actual recorded departure and arrival and independent access');
 const get=(options,p)=>options.find(x=>JSON.stringify(x.ref)===JSON.stringify(p))?.ref;
 const from=get(w.fromOptions,input.from),to=get(w.toOptions,input.to);
 if(!from||!to||!Number.isFinite(input.first)||!Number.isFinite(input.last)||input.first<w.start||input.last>w.end||input.first>=input.last)throw Error('Choose current marked endpoints and exact times inside the recording window');
 const a=maps.find(m=>m.id===from.mapId),b=maps.find(m=>m.id===to.mapId),e={...input,source:w.clip};
 let l;
 if(input.type==='Sand trap drop'){if(!Array.isArray(input.requires)||input.requires.length)throw Error('Additional field requirements for sand drops are not supported; review separately');l=T.reviewedSandDrop(a,b,from,to,e);}
 else{if(!['Stairs down','Ladder down','Other reviewed floor passage'].includes(input.type))throw Error('Choose an observed downward passage type');l=T.reviewedPassage(a,b,from,to,e)}
 if(links.length>=1000||links.some(x=>R.portalPairKey(x)===R.portalPairKey(l)))throw Error('Connection limit or duplicate directed pair');
 return {...l,recordedWindow:w.key,recordedEndpoints:{terrain:[a.tileGrid.cells[from.row*a.tileGrid.cols+from.col],b.tileGrid.cells[to.row*b.tileGrid.cols+to.col]]}};
}
// Replace only an explicitly selected, currently stale recording-bound connection.
function repairRecordedPassage(routes,maps,T,R,links,input){
 const w=recordedPassageWindows(routes,maps,T,links).find(x=>x.key===input.key);
 if(!w||input.replaceConfirmed!==true||typeof input.replaceToken!=='string'||!w.staleOptions.some(x=>x.token===input.replaceToken))throw Error('Choose a currently stale passage and confirm its replacement');
 const matches=links.map((l,i)=>JSON.stringify(l)===input.replaceToken?i:-1).filter(i=>i>=0);
 if(matches.length!==1)throw Error('Stale link identity is ambiguous or has changed; reopen review');
 const index=matches[0],remaining=links.filter((_,i)=>i!==index);
 const replacement=recordedPassageLink(routes,maps,T,R,remaining,input);
 const next=links.slice();next[index]=replacement;
 return {links:next,previous:links[index],replacement};
}
function floorNumber(s){const m=/^(B)?([1-9][0-9]*)F$/.exec(s);return m?(m[1]?-1:1)*Number(m[2]):null}
function nextStoryCaptureRows(routes){
 return relicCaptureTargets.flatMap(t=>{const r=routes.find(x=>x.id===t.route);return r?[{...t,area:r.name,region:r.region,source:r.source?.url||null,status:t.id==='U-015'?'Deferred — postgame':t.id==='U-014'?'Footage received — B1F through B5F observed':'Candidate — review existing evidence first',tile:null}]:[]});
}
function nextStoryCaptureText(rows){return ['Unova next-story reference targets','Only record during natural progression, after checking existing evidence. Local/global tile coordinates are not established. No deliberate fall, battle replay or second fossil choice requested.',...rows.map(r=>[r.id+' | '+r.status,r.area+' / '+r.zone,r.note,r.action,r.source||'Source not linked'].join('\n'))].join('\n\n');}
const ownerStatuses=['Review existing evidence','Footage needed','Footage received','Verified manually','Unavailable / deferred'];
function ownerCaptureRows(routes,states={}){
 return ownerRequests.flatMap(t=>{const r=routes.find(x=>x.id===t.route);if(!r)return [];const raw=Object.prototype.hasOwnProperty.call(states,t.id)?states[t.id]:null;return [{...t,region:r.region,area:r.name,tile:null,receiptNote:ownerReceiptNote(r,t.id),status:ownerStatuses.includes(raw)?raw:ownerStatuses[0]}]});
}
function ownerCaptureStatus(states,id,status){
 if(!ownerRequests.some(t=>t.id===id)||!ownerStatuses.includes(status))throw Error('Unknown footage request or status');
 return {...states,[id]:status};
}
function ownerCaptureText(rows){
 return ['PokeMMO targeted owner footage queue','Source-relative landmarks; exact game tiles not established.','Review existing footage before recapture. No game progress is changed.',...rows.map(t=>[t.id+' | '+t.status,t.region+' / '+t.area+' / '+t.zone,t.receiptNote||'No recorded receipt in this area',t.action].join('\n'))].join('\n\n');
}
// Directional section references from reviewed recordings, never a walkable tile graph.
function gameplaySections(route){
 const g=route?.gameplayEvidence;if(!g)return {nodes:[],edges:[]};
 const nodes=new Set((g.sections||[]).filter(s=>typeof s==='string'&&s.trim()));
 const edges=[];
 for(const t of g.transitions||[]){
  if(typeof t.from!=='string'||!t.from.trim()||typeof t.to!=='string'||!t.to.trim()||t.from===t.to||typeof t.clip!=='string'||!t.clip||!Number.isFinite(t.start)||!Number.isFinite(t.end)||t.start<0||t.end<t.start||typeof t.status!=='string')continue;
  nodes.add(t.from);nodes.add(t.to);
  edges.push({from:t.from,to:t.to,clip:t.clip,start:t.start,end:t.end,status:t.status,postBattle:/post.battle/i.test(t.status),requires:Array.isArray(t.requires)?t.requires.filter(x=>typeof x==='string'&&x.trim()):[],tileVerified:false});
 }
 return {nodes:[...nodes],edges};
}
const fieldKey=x=>String(x).trim().toLowerCase();
function gameplayFieldRequirements(route){
 const {edges}=gameplaySections(route);
 return [...new Map(edges.flatMap(e=>e.requires).map(x=>[fieldKey(x),x.trim()])).values()].sort();
}
function gameplaySectionPath(route,from,to,{includePostBattle=false,available=null}={}){
 const {nodes,edges}=gameplaySections(route);
 if(!nodes.includes(from)||!nodes.includes(to))throw Error('Choose recorded section endpoints');
 if(available!==null&&(!Array.isArray(available)||available.some(x=>typeof x!=='string'||!x.trim())))throw Error('Choose available field moves');
 const access=available===null?null:new Set(available.map(fieldKey));
 const missing=steps=>[...new Map(steps.flatMap(e=>e.requires).filter(x=>access&&!access.has(fieldKey(x))).map(x=>[fieldKey(x),x.trim()])).values()].sort();
 const search=(filter,allowPost)=>{
  const q=[{node:from,steps:[]}],seen=new Set([from]);
  for(let i=0;i<q.length;i++){
   const x=q[i];if(x.node===to)return x.steps;
   for(const e of edges){if(e.from!==x.node||seen.has(e.to)||e.postBattle&&!allowPost||filter&&missing([e]).length)continue;seen.add(e.to);q.push({node:e.to,steps:[...x.steps,e]});}
  }
  return null;
 };
 const path=search(true,includePostBattle);
 if(path!==null)return {status:'Observed section sequence',steps:path,required:[...new Map(path.flatMap(e=>e.requires).map(x=>[fieldKey(x),x.trim()])).values()].sort(),missing:[],fieldAccessChecked:access!==null,tileVerified:false};
 const blocked=search(false,includePostBattle);
 if(blocked!==null&&missing(blocked).length)return {status:'Recorded sequence requires unavailable field access',steps:[],missing:missing(blocked),fieldAccessChecked:access!==null,tileVerified:false};
 const later=includePostBattle?null:search(false,true);
 return {status:'No recorded directional sequence',steps:[],missing:[],postBattleAlternative:later!==null&&later.some(e=>e.postBattle),fieldAccessChecked:access!==null,tileVerified:false};
}
// Existing recording intervals are review targets; they never imply a new capture or verified tile.
function gameplayReviewTargets(route){
 const {edges}=gameplaySections(route);
 return edges.map((e,i)=>({id:route.id+':transition:'+i,region:route.region,area:route.name,from:e.from,to:e.to,clip:e.clip,start:e.start,end:e.end,requires:e.requires,postBattle:e.postBattle,tileVerified:false,action:e.requires.length?'Calibrate departure and landing tiles; confirm the field-move action.':e.postBattle?'Review exit approach, activation and destination in the recorded post-battle state.':'Calibrate approach, transition and destination tiles; retain floor/area labels.',status:'Review existing footage first'}));
}
function gameplayReviewText(route){
 const rows=gameplayReviewTargets(route),time=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 return ['PokeMMO transition calibration targets',route.region+' / '+route.name,'Review existing footage before any recapture. No tile coordinates established.',...rows.map(t=>[t.id,t.from+' → '+t.to,t.clip+' '+time(t.start)+'–'+time(t.end),t.requires.length?'Field access: '+t.requires.join(', '):'No field move recorded; other access unknown',t.action].join('\n'))].join('\n\n');
}
// Data-only archive of already reviewed references. No local profile, media or completion data.
function gameplayFloorGaps(route){
 const g=gameplaySections(route),floors=g.nodes.filter(n=>floorNumber(n)!==null).sort((a,b)=>Math.abs(floorNumber(a))-Math.abs(floorNumber(b))||floorNumber(b)-floorNumber(a)),gaps=[];
 for(const from of floors){
  const n=floorNumber(from),to=floors.find(z=>floorNumber(z)===(n<0?n-1:n+1));
  if(!to)continue;
  if(gameplaySectionPath(route,from,to).steps.length===0)gaps.push({from,to,status:'No recorded directional sequence',action:'Check existing reference or footage before requesting a targeted passage recording.'});
 }
 return gaps;
}
function gameplayLocalGrids(route){
 const g=route?.gameplayEvidence,rows=g?.localGrids||[];
 return rows.filter(p=>p&&typeof p.id==='string'&&typeof p.label==='string'&&typeof p.clip==='string'&&Number.isFinite(p.seconds)&&p.seconds>=0&&Number.isInteger(p.cols)&&Number.isInteger(p.rows)&&p.cols>0&&p.rows>0&&p.cols*p.rows<=400&&Number.isInteger(p.frameWidth)&&Number.isInteger(p.frameHeight)&&p.frameWidth>0&&p.frameHeight>0&&Array.isArray(p.corners)&&p.corners.length===4&&p.corners.every(c=>Array.isArray(c)&&c.length===2&&Number.isFinite(c[0])&&Number.isFinite(c[1])&&c[0]>=0&&c[0]<p.frameWidth&&c[1]>=0&&c[1]<p.frameHeight)&&Array.isArray(p.marks)&&p.marks.every(m=>Number.isInteger(m.col)&&m.col>=1&&m.col<=p.cols&&Number.isInteger(m.row)&&m.row>=1&&m.row<=p.rows&&typeof m.kind==='string'&&typeof m.note==='string')).map(p=>({...p,tileVerified:false,globalCoordinates:null}));
}
// Reviewed image geometry is a draft, not a routable map. Preserve separate elevations.
function candidateSurface(p){
 if(!p||typeof p.id!=='string'||!p.id.trim()||p.id.length>120||typeof p.label!=='string'||!p.label.trim()||p.label.length>120||typeof p.floor!=='string'||p.floor.length>120||typeof p.clip!=='string'||!p.clip.trim()||p.clip.length>150||!Number.isFinite(p.seconds)||p.seconds<0||p.seconds>86400||!Number.isInteger(p.frameWidth)||!Number.isInteger(p.frameHeight)||p.frameWidth<2||p.frameHeight<2||p.frameWidth*p.frameHeight>16777216||!Number.isInteger(p.cols)||!Number.isInteger(p.rows)||p.cols<1||p.rows<1||p.cols*p.rows>400||!Array.isArray(p.corners)||p.corners.length!==4||p.corners.some(c=>!Array.isArray(c)||c.length!==2||!c.every(Number.isFinite)||c[0]<0||c[0]>=p.frameWidth||c[1]<0||c[1]>=p.frameHeight)||!Array.isArray(p.marks)||p.marks.length>400||p.marks.some(m=>!Number.isInteger(m.col)||m.col<1||m.col>p.cols||!Number.isInteger(m.row)||m.row<1||m.row>p.rows||typeof m.kind!=='string'||m.kind.length>80||typeof m.note!=='string'||m.note.length>300))throw Error('Invalid local surface evidence');
 const corners=p.corners.map(c=>c.slice()),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
 if(!corners.every((a,i)=>cross(a,corners[(i+1)%4],corners[(i+2)%4])>1)||corners[0][1]>=corners[3][1]||corners[1][1]>=corners[2][1])throw Error('Use four clockwise corners on one visible surface');
 return {id:p.id,label:p.label,floor:p.floor,clip:p.clip,seconds:p.seconds,frameWidth:p.frameWidth,frameHeight:p.frameHeight,corners,cols:p.cols,rows:p.rows,marks:p.marks.map(m=>({col:m.col,row:m.row,kind:m.kind,note:m.note}))};
}
function candidateRecipe(route,gridId){
 const p=candidateSurface((route?.gameplayEvidence?.localGrids||[]).find(x=>x.id===gridId));
 return {surface:p,normalized:p.corners.map(([x,y])=>[x/(p.frameWidth-1),y/(p.frameHeight-1)]),width:p.cols*48,height:p.rows*48};
}
function candidateRecord({id,owner,revision,route,gridId,confirmed},T){
 if(confirmed!==true||![id,owner,revision,route?.id,route?.name].every(x=>typeof x==='string'&&x.trim())||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(route.region))throw Error('Confirm the exact source frame and local map identity');
 const q=candidateRecipe(route,gridId),p=q.surface,title=route.name+' — '+p.label;
 if(title.length>120)throw Error('Local surface title too long');
 const m={id,owner,title,region:route.region,floor:p.floor,source:p.clip+' @ '+p.seconds+'s — local candidate',width:q.width,height:q.height,markers:[],path:[],tileGrid:{...T.create(p.cols,p.rows),revision},candidateEvidence:{method:'Local surface candidate',routeId:route.id,revision,surface:p}};
 validateCandidateMap(m);return m;
}
function validateCandidateMap(m){
 const q=m.candidateEvidence;if(q===undefined)return null;
 if(!q||q.method!=='Local surface candidate'||typeof q.routeId!=='string'||!q.routeId.trim()||q.routeId.length>160||typeof q.revision!=='string'||!q.revision.trim()||q.revision.length>160)throw Error('Invalid local candidate provenance');
 const p=candidateSurface(q.surface);
 if(m.width!==p.cols*48||m.height!==p.rows*48||m.floor!==p.floor||m.tileGrid?.revision===q.revision&&(m.tileGrid.cols!==p.cols||m.tileGrid.rows!==p.rows))throw Error('Candidate dimensions differ from source recipe');
 return q;
}
// Promote only a manually checked interaction tile; visible object positions are not paths.
function candidateObjective(map,routes,maps,input,T,R){
 const q=validateCandidateMap(map);
 if(!q||map.tileGrid?.revision!==q.revision||input.confirmed!==true)throw Error('Review the original candidate grid and confirm the interaction tile');
 const mark=q.surface.marks[input.markIndex],ref=R.checkpoint(routes,input.key),g=T.validate(map.tileGrid);
 if(!mark||mark.kind!=='Item object'||!ref||ref.route.id!==q.routeId||ref.kind!=='items'||ref.entry.identityUnknown===true||ref.entry.floor!==q.surface.floor||ref.entry.kind!=='item')throw Error('Choose the matching visible item and source checkpoint on this floor');
 const col=input.col,row=input.row;
 if(!Number.isInteger(col)||!Number.isInteger(row)||col<0||row<0||col>=g.cols||row>=g.rows||Math.abs(col-(mark.col-1))+Math.abs(row-(mark.row-1))>1)throw Error('Choose the reviewed item tile or adjacent interaction tile');
 const terrain=g.cells[row*g.cols+col];
 if(!['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water'].includes(terrain))throw Error('Confirm the traversable interaction tile first');
 if(map.markers.length>=1000||maps.some(m=>m.markers.some(x=>x.routeCheckpoint===ref.key)))throw Error('Checkpoint already mapped or marker limit reached');
 const point=T.center(g,{col,row});
 const m={...marker(point,'Item',ref.entry.name),routeCheckpoint:ref.key,candidateObjective:{revision:q.revision,surfaceId:q.surface.id,markIndex:input.markIndex,col,row,terrain,key:ref.key}};
 return {...map,markers:[...map.markers,m]};
}
function candidateObjectiveValid(map,m){
 const z=m?.candidateObjective;if(z===undefined)return true;
 const q=map?.candidateEvidence,g=map?.tileGrid;
 if(!z||!q||!g||z.revision!==q.revision||z.revision!==g.revision||z.surfaceId!==q.surface.id||z.key!==m.routeCheckpoint||m.kind!=='Item'||!Number.isInteger(z.markIndex)||!Number.isInteger(z.col)||!Number.isInteger(z.row)||z.col<0||z.row<0||z.col>=g.cols||z.row>=g.rows)return false;
 const mark=q.surface.marks[z.markIndex];
 return !!mark&&mark.kind==='Item object'&&Math.abs(z.col-(mark.col-1))+Math.abs(z.row-(mark.row-1))<=1&&['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water'].includes(z.terrain)&&g.cells[z.row*g.cols+z.col]===z.terrain&&Math.abs(m.x-(z.col+.5)/g.cols)<1e-8&&Math.abs(m.y-(z.row+.5)/g.rows)<1e-8;
}
function candidateSurfaces(routes){
 if(!Array.isArray(routes))throw Error('Invalid route collection');
 return routes.flatMap(r=>gameplayLocalGrids(r).flatMap(p=>{try{return [{routeId:r.id,region:r.region,area:r.name,...candidateRecipe(r,p.id).surface}]}catch{return []}}));
}
// A candidate review queue uses local coordinates only, and never marks game progress.
function candidateReadiness(routes,maps,links,T){
 if(!Array.isArray(maps)||!Array.isArray(links)||maps.length>2000||links.length>10000)throw Error('Invalid atlas review collection');
 const surfaces=candidateSurfaces(routes),rows=[];
 for(const s of surfaces){
  const matching=maps.filter(m=>m.candidateEvidence?.routeId===s.routeId&&m.candidateEvidence?.surface?.id===s.id);
  const row={routeId:s.routeId,surfaceId:s.id,area:s.area,floor:s.floor,label:s.label,clip:s.clip,seconds:s.seconds,cols:s.cols,rows:s.rows,tiles:s.cols*s.rows,unknown:s.cols*s.rows,classified:0,validCrossings:0,staleCrossings:0,reviewedItems:0,staleItems:0,itemCandidates:s.marks.filter(m=>m.kind==='Item object').length,status:'Not imported',mapId:null,tileSpans:[]};
  if(!matching.length){row.tileSpans=Array.from({length:s.rows},(_,i)=>({row:i+1,from:1,to:s.cols}));rows.push(row);continue}
  if(matching.length!==1){row.status='Duplicate drafts — review';rows.push(row);continue}
  const m=matching[0];row.mapId=m.id;
  try{const q=validateCandidateMap(m),g=T.validate(m.tileGrid);
   if(g.revision!==q.revision){row.status='Grid revision changed';rows.push(row);continue}
   const current=candidateSurface(q.surface),source=candidateSurface(s);
   if(JSON.stringify(current)!==JSON.stringify(source)){row.status='Source recipe changed';rows.push(row);continue}
   row.unknown=g.cells.filter(t=>t==='unknown').length;row.classified=g.cells.length-row.unknown;
   for(let i=0;i<g.cells.length;i++){if(g.cells[i]!=='unknown')continue;const r=Math.floor(i/g.cols)+1,c=i%g.cols+1,last=row.tileSpans.at(-1);if(last&&last.row===r&&last.to===c-1)last.to=c;else row.tileSpans.push({row:r,from:c,to:c});}
   for(const l of links){if(!l.surfaceCrossing||l.from.mapId!==m.id&&l.to.mapId!==m.id)continue;const a=maps.find(x=>x.id===l.from.mapId),b=maps.find(x=>x.id===l.to.mapId);let valid=false;try{valid=T.sectionLinkValid(l,a,b)&&[l.from,l.to].every((p,i)=>{const x=T.portalRef(i?b:a,p);return x.kind===p.kind&&x.label===p.label&&x.revision===p.revision})}catch{}if(valid)row.validCrossings++;else row.staleCrossings++}
   for(const x of m.markers||[]){if(!x.candidateObjective)continue;if(candidateObjectiveValid(m,x))row.reviewedItems++;else row.staleItems++}
   row.status=row.staleCrossings||row.staleItems?'Stale evidence — review':row.unknown?'Terrain review needed':row.reviewedItems<row.itemCandidates?'Item interaction review needed':!row.validCrossings?'Crossing review needed':'Classified; connectivity still requires route check';
  }catch{row.status='Invalid draft — review';}
  rows.push(row);
 }
 return {rows,summary:{surfaces:rows.length,tiles:rows.reduce((n,r)=>n+r.tiles,0),classified:rows.reduce((n,r)=>n+r.classified,0),unknown:rows.reduce((n,r)=>n+r.unknown,0),imported:rows.filter(r=>r.mapId!==null).length},notice:'Local surface coordinates only. Classified does not prove movement, and no recapture is implied.'};
}
function candidateReadinessText(q){return ['PokeMMO local surface review',q.notice,...q.rows.map(r=>[r.area+' / '+r.floor+' / '+r.label,r.clip+' @ '+r.seconds+'s',r.status,'Local grid '+r.cols+' × '+r.rows,r.tileSpans.map(s=>'Row '+s.row+': columns '+s.from+'–'+s.to).join('; ')||'No unknown tile spans in the current reviewed grid',r.reviewedItems+'/'+r.itemCandidates+' item associations; '+r.validCrossings+' valid / '+r.staleCrossings+' stale crossing records','Review accessible frames first; do not replay one-time events.'].join('\n'))].join('\n\n');}
function gameplayLandmarkSequences(route){
 return (route?.gameplayEvidence?.landmarkSequences||[]).filter(q=>q&&typeof q.label==='string'&&typeof q.clip==='string'&&typeof q.note==='string'&&Array.isArray(q.steps)&&q.steps.length>1&&q.steps.every((s,i)=>Number.isFinite(s.seconds)&&s.seconds>=0&&typeof s.label==='string'&&(!i||s.seconds>q.steps[i-1].seconds))).map(q=>({...q,tileVerified:false}));
}
// Local guide snapshots are evidence, not full puzzle configurations or movement actions.
const guideOrientations=['left-down','up-right','down-right','up-left'];
function gameplayPuzzleObservations(route){
 const rows=route?.gameplayEvidence?.puzzleObservations||[],sections=gameplaySections(route).nodes,seen=new Set();
 if(!Array.isArray(rows)||rows.length>200)return [];
 return rows.flatMap(q=>{
  const validText=(x,max)=>typeof x==='string'&&x.trim()&&x.length<=max;
  if(!q||!validText(q.id,120)||seen.has(q.id)||!sections.includes(q.section)||!['Before gym completion','After gym completion'].includes(q.phase)||!validText(q.clip,150)||!validText(q.position,200)||!validText(q.followUp,500)||!validText(q.limit,500)||!guideOrientations.includes(q.before)||!guideOrientations.includes(q.after)||!['Rotation observed','Approach observed; rotation not established'].includes(q.status)||q.status==='Rotation observed'&&q.before===q.after||q.status!=='Rotation observed'&&q.before!==q.after||!Number.isFinite(q.start)||!Number.isFinite(q.end)||q.start<0||q.end<=q.start||q.end>86400||!Array.isArray(q.samples)||q.samples.length<2||q.samples.length>50||!q.samples.every((s,i)=>s&&Number.isFinite(s.seconds)&&s.seconds>=q.start&&s.seconds<=q.end&&(!i||s.seconds>q.samples[i-1].seconds)&&validText(s.description,500)))return [];
  seen.add(q.id);return [{id:q.id,section:q.section,phase:q.phase,clip:q.clip,start:q.start,end:q.end,position:q.position,before:q.before,after:q.after,status:q.status,samples:q.samples.map(s=>({seconds:s.seconds,description:s.description})),followUp:q.followUp,limit:q.limit,coordinateSystem:'screen-relative',tileVerified:false,routable:false}];
 });
}
// Preserve sampled motion against recognizable landmarks, never derive a tile route.
function gameplayMovementEpisodes(route){
 const rows=route?.gameplayEvidence?.movementEpisodes||[],sections=gameplaySections(route).nodes,seen=new Set(),motions=['Departure','Across ice','Turn observed','Arrival','Stopped','Across pad'];
 if(!Array.isArray(rows)||rows.length>200)return [];
 const txt=(x,max)=>typeof x==='string'&&x.trim()&&x.length<=max;
 return rows.flatMap(q=>{
  if(!q||!txt(q.id,120)||seen.has(q.id)||!sections.includes(q.section)||!['Before gym completion','After gym completion'].includes(q.phase)||!txt(q.clip,150)||!txt(q.limit,500)||!Number.isFinite(q.start)||!Number.isFinite(q.end)||q.start<0||q.end<=q.start||q.end>86400||!Array.isArray(q.steps)||q.steps.length<2||q.steps.length>100||!q.steps.every((s,i)=>s&&Number.isFinite(s.seconds)&&s.seconds>=q.start&&s.seconds<=q.end&&(!i||s.seconds>q.steps[i-1].seconds)&&txt(s.position,200)&&motions.includes(s.motion)))return [];
  seen.add(q.id);return [{id:q.id,section:q.section,clip:q.clip,phase:q.phase,start:q.start,end:q.end,steps:q.steps.map(s=>({seconds:s.seconds,position:s.position,motion:s.motion})),limit:q.limit,tileVerified:false,routable:false}];
 });
}
function gameplayEvidenceArchive(routes,{region='',areaId=''}={}){
 if(!Array.isArray(routes)||routes.length>2000)throw Error('Invalid evidence collection');
 const areas=routes.filter(r=>r.gameplayEvidence&&(!region||r.region===region)&&(!areaId||r.id===areaId)).map(r=>{
  const g=r.gameplayEvidence,graph=gameplaySections(r);
  const observations=(g.observations||[]).filter(o=>typeof o.clip==='string'&&typeof o.zone==='string'&&typeof o.note==='string'&&Number.isFinite(o.start)&&Number.isFinite(o.end)&&o.start>=0&&o.end>=o.start).map(o=>({clip:o.clip,start:o.start,end:o.end,zone:o.zone,note:o.note}));
  // Preserve source records as labeled references, never imply every record was gameplay verified.
  return {id:r.id,region:r.region,name:r.name,coordinateStatus:g.coordinateStatus,source:{title:r.source?.title,url:r.source?.url,revision:r.source?.revision,licenseUrl:r.source?.licenseUrl},sections:graph.nodes,transitions:graph.edges,observations,floorGaps:gameplayFloorGaps(r),localGrids:gameplayLocalGrids(r),landmarkSequences:gameplayLandmarkSequences(r),puzzleObservations:gameplayPuzzleObservations(r),movementEpisodes:gameplayMovementEpisodes(r),battleGroups:JSON.parse(JSON.stringify(g.battleGroups||[])),referenceItems:JSON.parse(JSON.stringify(r.items||[])),referenceTrainers:JSON.parse(JSON.stringify(r.trainers||[])),coverage:JSON.parse(JSON.stringify(r.coverage||{})),reviewTargets:gameplayReviewTargets(r)};
 });
 const clips=[...new Set(areas.flatMap(a=>[...a.observations.map(o=>o.clip),...a.transitions.map(t=>t.clip)]))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 return {format:'pokemmo-reviewed-gameplay-evidence',version:1,notice:'Structured reference evidence only; no raw media, local profile or completion state. Source records may be unverified; no calibrated tile grid included. Original clips may become unavailable.',summary:{areas:areas.length,clips:clips.length,observations:areas.reduce((n,a)=>n+a.observations.length,0),transitions:areas.reduce((n,a)=>n+a.transitions.length,0),floorGaps:areas.reduce((n,a)=>n+a.floorGaps.length,0)},clips,areas};
}
const ownerReceiptNotes={
 'U-001':'Gym puzzle and leader battle received; reconstruct from existing footage, no first-visit repeat.',
 'U-002':'Winter city footage received; specific western pickups not demonstrated.',
 'U-003':'Winter windmill and cliff footage received; exact landing/access tiles unresolved.',
 'U-004':'Winter southern trees and terrain footage received; TinyMushroom not demonstrated.',
 'U-005':'Icirrus-side tunnel transition received; exact portal tile unresolved.',
 'U-006':'Elevated walkway footage received; exact directional tile connections unresolved.',
 'U-007':'All tower floors and rooftop received; exact stair portal tiles unresolved.',
 'U-008':'Outside/Entry and Surf crossing received; exact tiles unresolved.',
 'U-009':'1F–7F and nine Plasma battles recorded; all forward floor connections now observed. Exact tile calibration unresolved. No story replay requested.'
};
function ownerReceiptNote(route,id){return route?.gameplayEvidence&&Object.prototype.hasOwnProperty.call(ownerReceiptNotes,id)?ownerReceiptNotes[id]:'';}
// Image composite uses equal integer pixels per tile. Conflicts remain transparent.
function sectionImageComposite(plan,images){
 const g=plan?.grid;if(!g||!Array.isArray(plan.offsets)||plan.offsets.length<2||plan.offsets.length>12||!Array.isArray(images)||images.length!==plan.offsets.length||new Set(plan.offsets.map(x=>x.mapId)).size!==plan.offsets.length||new Set(images.map(x=>x.mapId)).size!==images.length)throw Error('Choose 2–12 distinct aligned section images');
 let tw=0,th=0;
 for(const o of plan.offsets){
  const m=images.find(x=>x.mapId===o.mapId);if(!m||!Number.isInteger(m.cols)||!Number.isInteger(m.rows)||m.cols<1||m.rows<1||!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<1||m.height<1||!(m.pixels instanceof Uint8ClampedArray)||m.pixels.length!==m.width*m.height*4||!Number.isInteger(o.col)||!Number.isInteger(o.row)||o.col<0||o.row<0||o.col+m.cols>g.cols||o.row+m.rows>g.rows)throw Error('Invalid section image');
  const x=m.width/m.cols,y=m.height/m.rows;if(!Number.isInteger(x)||!Number.isInteger(y)||x<1||y<1||tw&&(tw!==x||th!==y))throw Error('Section images need equal whole pixels per tile');tw=x;th=y;
 }
 const width=g.cols*tw,height=g.rows*th;if(width*height>2500000)throw Error('Combined image exceeds 2.5 million pixels');
 const pixels=new Uint8ClampedArray(width*height*4),coverage=new Uint8Array(width*height),conflict=new Uint8Array(width*height);let conflicting=0,observed=0;
 for(const o of plan.offsets){const m=images.find(x=>x.mapId===o.mapId);
 for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++){const i=(y*m.width+x)*4,j=(y+o.row*th)*width+x+o.col*tw,k=j*4;if(m.pixels[i+3]!==255)continue;
 if(!coverage[j]){pixels.set(m.pixels.subarray(i,i+4),k);observed++}
 else if(!conflict[j]&&[0,1,2].some(n=>Math.abs(pixels[k+n]-m.pixels[i+n])>35)){conflict[j]=1;conflicting++}
 coverage[j]++;
 }}
 for(let i=0;i<conflict.length;i++)if(conflict[i])pixels[i*4+3]=0;
 return {width,height,pixels,conflicting,unobserved:width*height-observed};
}
function validateReconstruction(m){
 const q=m.reconstruction;if(q===undefined)return null;
 if(!q||q.method!=='Reviewed gameplay mosaic'||typeof q.revision!=='string'||!q.revision||q.revision.length>120||!Number.isInteger(q.frameCount)||q.frameCount<2||q.frameCount>48||!Array.isArray(q.frameTimes)||q.frameTimes.length!==q.frameCount||q.frameTimes.some(x=>!Number.isFinite(x)||x<0)||new Set(q.frameTimes).size!==q.frameCount)throw Error('Invalid reconstruction provenance');
 const c=q.calibration;
 if(!c||![c.tileWidth,c.tileHeight,c.left,c.top,c.cols,c.rows].every(Number.isInteger)||c.tileWidth<3||c.tileHeight<3||c.left<0||c.top<0||c.cols<1||c.rows<1||c.cols>200||c.rows>200||c.cols*c.rows>20000||c.cols*c.tileWidth!==m.width||c.rows*c.tileHeight!==m.height||m.width*m.height>2500000)throw Error('Invalid reconstruction calibration');
 if(!Array.isArray(q.coverage)||q.coverage.length!==c.cols*c.rows||q.coverage.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('Invalid reconstruction coverage');
 if(q.patches!==undefined&&(!Array.isArray(q.patches)||q.patches.length>24||q.patches.some(p=>!p||typeof p.sourceId!=='string'||!p.sourceId||p.sourceId.length>120||typeof p.sourceRevision!=='string'||!p.sourceRevision||p.sourceRevision.length>120||![p.baseCol,p.baseRow,p.sourceCol,p.sourceRow,p.added,p.overlap,p.sharedComplete,p.completed,p.changedTiles].every(x=>Number.isSafeInteger(x)&&x>=0)||p.baseCol>=c.cols||p.baseRow>=c.rows||p.sourceCol>=200||p.sourceRow>=200||p.added<1||p.added>m.width*m.height||p.overlap>m.width*m.height||p.sharedComplete<2||p.completed>p.changedTiles||p.changedTiles>c.cols*c.rows||typeof p.note!=='string'||!p.note.trim()||p.note.length>300||!Number.isFinite(p.at)||p.at<=0)))throw Error('Invalid reconstruction patch history');
 if(q.expansion!==undefined){const e=q.expansion,validId=x=>typeof x==='string'&&x.trim()&&x.length<=120,inside=(p,cols,rows)=>p&&Number.isInteger(p.col)&&Number.isInteger(p.row)&&p.col>=0&&p.row>=0&&Number.isInteger(cols)&&Number.isInteger(rows)&&cols>0&&rows>0&&p.col+cols<=c.cols&&p.row+rows<=c.rows;if(!e||![e.baseId,e.baseRevision,e.sourceId,e.sourceRevision].every(validId)||e.baseId===e.sourceId||!inside(e.baseOffset,e.baseCols,e.baseRows)||!inside(e.sourceOffset,e.sourceCols,e.sourceRows)||![e.added,e.outsideAdded,e.overlap,e.sharedComplete].every(x=>Number.isSafeInteger(x)&&x>=0)||e.outsideAdded<1||e.outsideAdded>e.added||e.added>m.width*m.height||e.overlap>m.width*m.height||e.sharedComplete<2||typeof e.note!=='string'||!e.note.trim()||e.note.length>300||!Number.isFinite(e.at)||e.at<=0)throw Error('Invalid reconstruction expansion history')}
 if(m.tileGrid?.revision===q.revision&&(m.tileGrid.cols!==c.cols||m.tileGrid.rows!==c.rows))throw Error('Reconstruction grid dimensions changed');
 return q;
}
function reconstructionRecord({id,owner,title,region,floor='',source='',revision,result,frameTimes},T){
 if(![id,owner,revision,title].every(x=>typeof x==='string'&&x.trim())||title.trim().length>120||typeof floor!=='string'||floor.length>120||typeof source!=='string'||source.length>500||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(region))throw Error('Map name, region and valid profile required');
 const c=result?.calibration;if(!c||!Array.isArray(result.coverage)||result.coverage.some((x,i)=>x.col!==i%c.cols||x.row!==Math.floor(i/c.cols)))throw Error('Invalid calibrated tile coverage');
 const tileGrid={...T.create(c.cols,c.rows),revision},m={id,owner,title:title.trim(),region,floor:floor.trim(),source:source.trim(),width:result.width,height:result.height,markers:[],path:[],tileGrid,reconstruction:{method:'Reviewed gameplay mosaic',revision,frameCount:frameTimes.length,frameTimes:frameTimes.slice(),calibration:{...c},coverage:result.coverage.map(x=>x.observed)}};
 validateReconstruction(m);return m;
}
 function videoMarker(map,review,p,items,confirmed,R,T){
 if(confirmed!==true||!map?.tileGrid||!review||review.method!=='Manual review'||!['item','landmark'].includes(review.identity?.kind))throw Error('Confirm a reviewed item or landmark on the actual map');
 const g=T.validate(map.tileGrid),key=R.reviewKey(review),x=R.identity(review.identity.kind,review.identity.input,[],items);
 if(x.key!==review.identity.key||x.key==='Unknown')throw Error('Identity unknown or changed');
 if((map.markers||[]).some(m=>m.videoEvidence?.key===key))throw Error('This reviewed frame is already linked');
 const kind=x.kind==='item'?'Item':x.landmarkType==='Building'?'Other':x.landmarkType,label=x.kind==='item'?x.label:x.name;
 return {...marker(T.center(g,p),kind,label),videoEvidence:{key,sessionId:review.sessionId,seconds:review.seconds,crop:review.crop.slice(),kind:x.kind,identity:x.input,revision:g.revision??null}};
}

function screenshotLink(map,review,input,existing,items,R,T){
 if(input.confirmed!==true||!map?.id||!map.tileGrid||!review||review.method!=='Manually reviewed still screenshot'||!Array.isArray(existing)||existing.length>=1000||!['item','landmark','obstacle'].includes(review.identity?.kind))throw Error('Confirm the exact screenshot feature and map tile');
 const g=T.validate(map.tileGrid),p={col:Number(input.col),row:Number(input.row)};
 if(!Number.isInteger(p.col)||!Number.isInteger(p.row)||p.col<0||p.row<0||p.col>=g.cols||p.row>=g.rows)throw Error('Choose a valid map tile');
 const x=R.identity(review.identity.kind,review.identity.input,[],items);
 if(x.key!==review.identity.key||x.key==='Unknown'||x.state==='Unknown')throw Error('Unknown or changed screenshot identity');
 if(!/^[a-f0-9]{64}$/.test(review.digest)||!Array.isArray(review.crop)||review.crop.length!==4||review.key!==JSON.stringify([review.digest,review.crop,x.kind]))throw Error('Invalid screenshot provenance');
 if(existing.some(r=>r.reviewKey===review.key))throw Error('This screenshot observation is already linked; remove its earlier association first');
 const note=String(input.note??'').trim();if(note.length>300)throw Error('Evidence note too long');
 return {reviewKey:review.key,mapId:map.id,revision:g.revision??null,cols:g.cols,rows:g.rows,col:p.col,row:p.row,kind:x.kind,label:x.label,identity:x.input,note,method:'Manually located still-image evidence'};
}
function screenshotLinkAudit(links,maps,reviews){
 const byMap=new Map(maps.map(m=>[m.id,m])),byReview=new Map(reviews.map(r=>[r.key,r]));
 return links.map(l=>{const m=byMap.get(l.mapId),g=m?.tileGrid,r=byReview.get(l.reviewKey);
 const status=!m?'Map missing':!g||l.revision!==(g.revision??null)||l.cols!==g.cols||l.rows!==g.rows||!Number.isInteger(l.col)||!Number.isInteger(l.row)||l.col<0||l.row<0||l.col>=g.cols||l.row>=g.rows?'Grid changed':!r||r.identity?.input!==l.identity||r.identity?.kind!==l.kind?'Source missing or changed':'Reviewed association';
 return {...l,status,mapTitle:m?.title??null,region:m?.region??null,floor:m?.floor??null};
 });
}


function terrainOverlayRuns(cells,cols,rows){
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||rows<1||cols>200||rows>200||!Array.isArray(cells)||cells.length!==cols*rows)throw Error('Invalid overlay geometry');
 const runs=[],directions=[];
 for(let row=0;row<rows;row++){
  let col=0;while(col<cols){
   const terrain=cells[row*cols+col],start=col;
   while(col<cols&&cells[row*cols+col]===terrain){if(['north','east','south','west'].includes(terrain))directions.push({col,row,terrain});col++}
   if(terrain!=='unknown')runs.push({row,col:start,length:col-start,terrain});
  }
 }
 return {runs,directions,gridLines:cols+rows+2};
}


function atlasPage(rows,page=0,size=30){
 if(!Array.isArray(rows)||!Number.isInteger(size)||size<1||size>100)throw Error('Invalid atlas page');
 const pages=Math.max(1,Math.ceil(rows.length/size)),index=Math.min(pages-1,Math.max(0,Number.isFinite(Number(page))?Math.floor(Number(page)):0));
 return {index,pages,total:rows.length,rows:rows.slice(index*size,(index+1)*size)};
}
function markerPage(markers,{query='',kind='',status='all',page=0}={}){
 if(!Array.isArray(markers)||!['all','collected','open','required'].includes(status))throw Error('Invalid marker list');
 const q=String(query).trim().toLowerCase();
 return atlasPage(markers.map((marker,index)=>({marker,index})).filter(({marker:m})=>(!q||String(m.label).toLowerCase().includes(q))&&(!kind||m.kind===kind)&&(status==='all'||status==='collected'&&m.collected===true||status==='open'&&m.collected!==true||status==='required'&&m.required===true)),page,30);
}
function riskOverlayRuns(indices,cols,rows){
 if(!Number.isInteger(cols)||!Number.isInteger(rows)||cols<1||rows<1||cols>200||rows>200)throw Error('Invalid risk geometry');
 const sorted=[...new Set(indices)].sort((a,b)=>a-b),runs=[];
 for(const i of sorted){if(!Number.isInteger(i)||i<0||i>=cols*rows)throw Error('Invalid risk cell');const row=Math.floor(i/cols),col=i%cols,last=runs.at(-1);if(last&&last.row===row&&last.col+last.length===col)last.length++;else runs.push({row,col,length:1})}
 return runs;
}


function objectiveSelection(candidates,saved=[]){
 if(!Array.isArray(candidates)||!Array.isArray(saved)||saved.length>12||new Set(saved.map(x=>x?.id)).size!==saved.length)throw Error('Invalid objective selection');
 const by=new Map(candidates.map(x=>[x.id,x]));
 return saved.map(x=>{
  if(!x||typeof x.id!=='string'||typeof x.fingerprint!=='string'||typeof x.label!=='string')throw Error('Invalid saved objective');
  const current=by.get(x.id);
  return {saved:x,current:current||null,status:!current?'No longer eligible':current.fingerprint!==x.fingerprint?'Changed — review again':'Ready'};
 });
}
function toggleObjective(candidates,saved,id){
 const rows=objectiveSelection(candidates,saved);
 if(rows.some(x=>x.saved.id===id))return saved.filter(x=>x.id!==id);
 const x=candidates.find(x=>x.id===id);if(!x||typeof x.fingerprint!=='string')throw Error('Choose a current objective');
 if(saved.length>=12)throw Error('Select at most 12 objectives');
 return [...saved,{id:x.id,fingerprint:x.fingerprint,label:x.label}];
}
function selectedObjectives(candidates,saved){
 const rows=objectiveSelection(candidates,saved);
 if(rows.some(x=>x.status!=='Ready'))throw Error('Remove or reselect changed or unavailable objectives before planning');
 return rows.map(x=>x.current);
}


function reconstructionReview(map,T){
 const q=validateReconstruction(map);if(!q)return null;
 const g=map.tileGrid,cols=q.calibration.cols,rows=q.calibration.rows,total=cols*rows;
 if(!g||g.revision!==q.revision)return {status:'Grid replaced — recalibration required',total,revision:q.revision,counts:null,windows:[],spans:[]};
 T.validate(g);
 const counts={fullyObserved:0,partial:0,missing:0,classified:0,readyForTerrainReview:0,unclassifiedIncomplete:0,classifiedIncomplete:0},states=[],spans=[],windows=[];
 for(let i=0;i<total;i++){const coverage=q.coverage[i],known=g.cells[i]!=='unknown';if(coverage===1)counts.fullyObserved++;else if(coverage===0)counts.missing++;else counts.partial++;if(known)counts.classified++;
  const state=coverage===1?(known?'Reviewed terrain':'Terrain review needed'):(known?'Classified with incomplete imagery':coverage===0?'Missing imagery':'Partial imagery');
  if(state==='Terrain review needed')counts.readyForTerrainReview++;if(coverage<1){if(known)counts.classifiedIncomplete++;else counts.unclassifiedIncomplete++}
  states.push(state);if(state==='Reviewed terrain')continue;
  const row=Math.floor(i/cols),col=i%cols,last=spans.at(-1);if(last&&last.row===row&&last.right===col-1&&last.state===state)last.right=col;else spans.push({row,left:col,right:col,state});
 }
 // Nonoverlapping windows of at most 400 tiles; never claim missing pixels are walkable.
 for(let top=0;top<rows;top+=20)for(let left=0;left<cols;left+=20){const right=Math.min(cols-1,left+19),bottom=Math.min(rows-1,top+19);let ready=0,missing=0,partial=0,classifiedIncomplete=0;
  for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){const i=row*cols+col,s=states[i];if(s==='Terrain review needed')ready++;else if(s==='Missing imagery')missing++;else if(s==='Partial imagery')partial++;else if(s==='Classified with incomplete imagery')classifiedIncomplete++}
  if(ready||missing||partial||classifiedIncomplete)windows.push({left,top,right,bottom,ready,missing,partial,classifiedIncomplete});
 }
 windows.sort((a,b)=>b.ready-a.ready||b.missing+b.partial-a.missing-a.partial||a.top-b.top||a.left-b.left);
 return {status:counts.unclassifiedIncomplete?'Image and terrain review needed':counts.readyForTerrainReview?'Terrain review needed':counts.classifiedIncomplete?'Incomplete imagery on classified tiles':'Image and terrain coverage recorded — verify connectivity',total,revision:q.revision,counts,windows,spans};
}
// Prioritize capture work separately from visible terrain classification. Pixel deficits
// are calculated from recorded coverage, not inferred walkability or unseen area extent.
function reconstructionCaptureWindows(map,review){
 const q=validateReconstruction(map);if(!q||!review?.counts||review.revision!==q.revision||map.tileGrid?.revision!==q.revision)return [];
 const {cols,rows,tileWidth,tileHeight}=q.calibration,area=tileWidth*tileHeight;
 return review.windows.map((w,index)=>{
  let missingPixels=0,anchorTiles=0,unobservedTiles=0;const edges=new Set();
  for(let row=w.top;row<=w.bottom;row++)for(let col=w.left;col<=w.right;col++){
   const coverage=q.coverage[row*cols+col];if(coverage===1){anchorTiles++;continue}
   unobservedTiles++;missingPixels+=area-Math.round(coverage*area);
   if(row===0)edges.add('north');if(col===cols-1)edges.add('east');if(row===rows-1)edges.add('south');if(col===0)edges.add('west');
  }
  return {...w,index,missingPixels,anchorTiles,unobservedTiles,edges:['north','east','south','west'].filter(x=>edges.has(x))};
 }).filter(w=>w.missingPixels>0).sort((a,b)=>b.missingPixels-a.missingPixels||b.anchorTiles-a.anchorTiles||a.top-b.top||a.left-b.left);
}
function reconstructionReviewText(map,review){
 if(!review)throw Error('No reconstruction to review');const title=map.region+' / '+map.title+(map.floor?' / '+map.floor:'');
 return ['Private reconstruction review',title,review.status,'Coverage describes image evidence, not collision or route connectivity.',...reconstructionCaptureWindows(map,review).map(w=>'Capture priority: R'+(w.top+1)+'–'+(w.bottom+1)+' C'+(w.left+1)+'–'+(w.right+1)+': '+w.missingPixels+' missing pixels; '+w.anchorTiles+' fully observed tiles in window; '+(w.edges.length?'incomplete image at '+w.edges.join(', ')+' current grid edge(s)':'interior image gap')),...review.windows.map(w=>'R'+(w.top+1)+'–'+(w.bottom+1)+' C'+(w.left+1)+'–'+(w.right+1)+': '+w.ready+' visible unclassified; '+w.missing+' missing; '+w.partial+' partial; '+w.classifiedIncomplete+' classified with incomplete imagery'),...review.spans.map(s=>'R'+(s.row+1)+' C'+(s.left+1)+'–'+(s.right+1)+' '+s.state)].join('\n');
}


function reconstructionInventory(maps,T){
 if(!Array.isArray(maps)||maps.length>2000)throw Error('Invalid atlas collection');
 const rows=[],regions=new Map(),capture=[];
 for(const m of maps){if(!m.reconstruction)continue;const row={mapId:m.id,region:m.region,title:m.title,floor:m.floor||'',status:'',total:null,counts:null,windows:0};
  try{const r=reconstructionReview(m,T);row.status=r.status;row.total=r.total;row.counts=r.counts;row.windows=r.windows.length;if(r.counts){const q=m.reconstruction.calibration,area=q.tileWidth*q.tileHeight;for(const w of reconstructionCaptureWindows(m,r))capture.push({...w,mapId:m.id,region:m.region,title:m.title,floor:m.floor||'',revision:r.revision,missingTileEquivalents:w.missingPixels/area})}}catch(e){row.status='Invalid reconstruction — review';row.error=String(e.message)}
  const s=regions.get(m.region)||{region:m.region,maps:0,current:0,unresolved:0,stale:0,invalid:0,tiles:0,fullyObserved:0,classified:0,ready:0,missing:0,partial:0,classifiedIncomplete:0};
  s.maps++;
  if(row.counts){s.current++;if(row.windows)s.unresolved++;s.tiles+=row.total;s.fullyObserved+=row.counts.fullyObserved;s.classified+=row.counts.classified;s.ready+=row.counts.readyForTerrainReview;s.missing+=row.counts.missing;s.partial+=row.counts.partial;s.classifiedIncomplete+=row.counts.classifiedIncomplete}
  else if(row.error)s.invalid++;else s.stale++;
  regions.set(m.region,s);rows.push(row)
 }
 rows.sort((a,b)=>Number(!b.counts)-Number(!a.counts)||(b.counts?.readyForTerrainReview||0)-(a.counts?.readyForTerrainReview||0)||(b.counts?.unclassifiedIncomplete||0)-(a.counts?.unclassifiedIncomplete||0)||String(a.region).localeCompare(String(b.region))||String(a.title).localeCompare(String(b.title))||String(a.floor).localeCompare(String(b.floor)));
 capture.sort((a,b)=>b.missingTileEquivalents-a.missingTileEquivalents||b.anchorTiles-a.anchorTiles||String(a.region).localeCompare(String(b.region))||String(a.title).localeCompare(String(b.title))||String(a.floor).localeCompare(String(b.floor))||String(a.mapId).localeCompare(String(b.mapId))||a.index-b.index);
 return {rows,capture,regions:[...regions.values()].sort((a,b)=>String(a.region).localeCompare(String(b.region))),notice:'Local reconstructed maps only. Stale and invalid maps are excluded from tile totals; counts do not establish map completeness or connectivity.'}
}
function reconstructionInventoryText(inventory,maps,T){
 const by=new Map(maps.map(m=>[m.id,m]));return ['Private reconstruction inventory',inventory.notice,'Capture priorities across sections (tile-equivalent deficits; overlapping sections may duplicate physical terrain).',...(inventory.capture||[]).map(w=>[w.region,w.title,w.floor,'R'+(w.top+1)+'–'+(w.bottom+1)+' C'+(w.left+1)+'–'+(w.right+1),w.missingTileEquivalents.toFixed(2)+' tile equivalents missing'].join(' / ')),...inventory.rows.map(row=>{const m=by.get(row.mapId);return row.counts&&m?reconstructionReviewText(m,reconstructionReview(m,T)):[row.region,row.title,row.floor,row.status].filter(Boolean).join(' / ')})].join('\n\n')
}


function reconstructionPatch(base,source,basePixels,sourcePixels,input,T){
 const a=validateReconstruction(base),b=validateReconstruction(source);
 if(!a||!b||base.id===source.id||base.owner!==source.owner||base.region!==source.region||base.title!==source.title||(base.floor||'')!==(source.floor||'')||base.tileGrid?.revision!==a.revision||source.tileGrid?.revision!==b.revision)throw Error('Choose two current reconstructed sections of the same area and floor');
 T.validate(base.tileGrid);T.validate(source.tileGrid);
 if(input.confirmed!==true||typeof input.note!=='string'||!input.note.trim()||input.note.length>300||!Number.isFinite(input.now)||input.now<=0)throw Error('Confirm exact shared physical tile and record alignment evidence');
 const ac=a.calibration,bc=b.calibration,tw=ac.tileWidth,th=ac.tileHeight;
 if(tw!==bc.tileWidth||th!==bc.tileHeight)throw Error('Reconstruction tile scales differ');
 const {baseCol,baseRow,sourceCol,sourceRow}=input;
 if(![baseCol,baseRow,sourceCol,sourceRow].every(Number.isInteger)||baseCol<0||baseRow<0||baseCol>=ac.cols||baseRow>=ac.rows||sourceCol<0||sourceRow<0||sourceCol>=bc.cols||sourceRow>=bc.rows)throw Error('Shared tile outside calibrated grid');
 if((a.patches||[]).length>=24)throw Error('Patch history limit reached');
 const verify=(m,q,pixels)=>{if(!(pixels instanceof Uint8ClampedArray)||pixels.length!==m.width*m.height*4)throw Error('Invalid decoded image');for(let row=0;row<q.calibration.rows;row++)for(let col=0;col<q.calibration.cols;col++){let n=0;for(let y=0;y<th;y++)for(let x=0;x<tw;x++)if(pixels[((row*th+y)*m.width+col*tw+x)*4+3]===255)n++;if(n/(tw*th)!==q.coverage[row*q.calibration.cols+col])throw Error('Image coverage differs from recorded metadata')}};
 verify(base,a,basePixels);verify(source,b,sourcePixels);
 const dx=(baseCol-sourceCol)*tw,dy=(baseRow-sourceRow)*th,pixels=new Uint8ClampedArray(basePixels),coverage=a.coverage.slice(),addedByTile=new Uint32Array(coverage.length),overlapByTile=new Uint32Array(coverage.length);
 let overlap=0,added=0,conflicts=0;const colors=new Set();
 for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++){const bx=x+dx,by=y+dy;if(bx<0||by<0||bx>=base.width||by>=base.height)continue;const s=(y*source.width+x)*4,k=(by*base.width+bx)*4;if(sourcePixels[s+3]!==255)continue;const tile=Math.floor(by/th)*ac.cols+Math.floor(bx/tw);
  if(basePixels[k+3]===255){overlap++;overlapByTile[tile]++;if([0,1,2].some(i=>basePixels[k+i]!==sourcePixels[s+i]))conflicts++;if(colors.size<16)colors.add(basePixels[k]*65536+basePixels[k+1]*256+basePixels[k+2]);continue}
  pixels.set(sourcePixels.subarray(s,s+4),k);added++;addedByTile[tile]++;
 }
 const sharedComplete=Array.from(overlapByTile).filter(n=>n===tw*th).length;
 if(conflicts)throw Error('Overlapping imagery disagrees; no patch applied');
 if(sharedComplete<2||colors.size<3)throw Error('Need two completely matching overlap tiles with distinctive colors');
 if(!added)throw Error('No new opaque pixels inside existing map bounds');
 let completed=0,changedTiles=0;for(let i=0;i<coverage.length;i++)if(addedByTile[i]){const before=coverage[i],after=(Math.round(before*tw*th)+addedByTile[i])/(tw*th);coverage[i]=after;changedTiles++;if(before<1&&after===1)completed++}
 const patch={sourceId:source.id,sourceRevision:b.revision,baseCol,baseRow,sourceCol,sourceRow,added,overlap,sharedComplete,completed,changedTiles,note:input.note.trim(),at:input.now};
 const next={...base,reconstruction:{...a,coverage,patches:[...(a.patches||[]),patch]}};validateReconstruction(next);
 return {map:next,pixels,patch}
}


function reconstructionAlignments(base,source,bp,sp,T){
 const a=validateReconstruction(base),b=validateReconstruction(source);
 if(!a||!b||base.id===source.id||base.owner!==source.owner||base.region!==source.region||base.title!==source.title||(base.floor||'')!==(source.floor||'')||base.tileGrid?.revision!==a.revision||source.tileGrid?.revision!==b.revision)throw Error('Choose current reconstructed sections of the same area and floor');
 T.validate(base.tileGrid);T.validate(source.tileGrid);
 const g=a.calibration,h=b.calibration,tw=g.tileWidth,th=g.tileHeight;
 if(tw!==h.tileWidth||th!==h.tileHeight)throw Error('Reconstruction tile scales differ');
 // Hashes propose offsets only; all opaque overlap is checked exactly before returning a candidate.
 function index(m,q,p){if(!(p instanceof Uint8ClampedArray)||p.length!==m.width*m.height*4)throw Error('Invalid decoded image');const out=new Map();
  for(let row=0;row<q.calibration.rows;row++)for(let col=0;col<q.calibration.cols;col++){let opaque=0,hash=2166136261;for(let y=0;y<th;y++)for(let x=0;x<tw;x++){const k=((row*th+y)*m.width+col*tw+x)*4;if(p[k+3]!==255)continue;opaque++;for(let j=0;j<3;j++)hash=Math.imul(hash^p[k+j],16777619)>>>0}
   if(opaque/(tw*th)!==q.coverage[row*q.calibration.cols+col])throw Error('Image coverage differs from recorded metadata');if(opaque!==tw*th)continue;
   if(!out.has(hash))out.set(hash,[]);out.get(hash).push({col,row})}
  return out
 }
 const ai=index(base,a,bp),bi=index(source,b,sp),offsets=new Map();let pairCount=0;
 for(const [key,first] of ai){const second=bi.get(key);if(!second)continue;pairCount+=first.length*second.length;if(pairCount>200000)return {status:'Repetitive imagery — use manual alignment',candidates:[],pairCount,checked:0};
  for(const x of first)for(const y of second){const dx=x.col-y.col,dy=x.row-y.row,key=dx+':'+dy,old=offsets.get(key);if(old)old.votes++;else offsets.set(key,{dx,dy,votes:1,baseCol:x.col,baseRow:x.row,sourceCol:y.col,sourceRow:y.row})}
 }
 const proposed=[...offsets.values()].filter(x=>x.votes>=2);let work=0;
 for(const o of proposed){const w=Math.min(g.cols,o.dx+h.cols)-Math.max(0,o.dx),r=Math.min(g.rows,o.dy+h.rows)-Math.max(0,o.dy);work+=w*r*tw*th;if(work>20000000||proposed.length>256)return {status:'Too many plausible offsets — use manual alignment',candidates:[],pairCount,checked:0}}
 const valid=[],sourceOpaque=b.coverage.reduce((n,v)=>n+Math.round(v*tw*th),0);
 for(const o of proposed){const dx=o.dx*tw,dy=o.dy*th,left=Math.max(0,dx),right=Math.min(base.width,dx+source.width),top=Math.max(0,dy),bottom=Math.min(base.height,dy+source.height),colors=new Set();let overlap=0,added=0,complete=0,conflict=false;
  for(let row=top/th;row<bottom/th&&!conflict;row++)for(let col=left/tw;col<right/tw&&!conflict;col++){let shared=0;
   for(let y=0;y<th&&!conflict;y++)for(let x=0;x<tw;x++){const px=col*tw+x,py=row*th+y,k=(py*base.width+px)*4,s=((py-dy)*source.width+px-dx)*4;if(sp[s+3]!==255)continue;if(bp[k+3]!==255){added++;continue}if(bp[k]!==sp[s]||bp[k+1]!==sp[s+1]||bp[k+2]!==sp[s+2]){conflict=true;break}shared++;overlap++;if(colors.size<3)colors.add(bp[k]*65536+bp[k+1]*256+bp[k+2])}
   if(shared===tw*th)complete++;
  }
  if(!conflict&&complete>=2&&colors.size>=3){const outsideAdded=sourceOpaque-overlap-added,expandedCols=Math.max(g.cols,o.dx+h.cols)-Math.min(0,o.dx),expandedRows=Math.max(g.rows,o.dy+h.rows)-Math.min(0,o.dy),expansionFits=expandedCols<=200&&expandedRows<=200&&expandedCols*expandedRows<=20000&&expandedCols*expandedRows*tw*th<=2500000;valid.push({...o,overlap,added,outsideAdded,totalAdded:added+outsideAdded,expandedCols,expandedRows,expansionFits,sharedComplete:complete})}
 }
 valid.sort((a,b)=>b.sharedComplete-a.sharedComplete||b.overlap-a.overlap||b.totalAdded-a.totalAdded||a.dy-b.dy||a.dx-b.dx);
 return {status:!valid.length?'No exact distinctive overlap':valid.length>1?'Ambiguous overlap — manual review required':valid[0].outsideAdded&&valid[0].expansionFits?'Exact overlap with expansion imagery — manual review required':valid[0].added?'Exact overlap candidate — manual review required':valid[0].outsideAdded?'Exact overlap but expansion exceeds draft limits':'Exact overlap but no new imagery',candidates:valid.slice(0,5),total:valid.length,pairCount,checked:proposed.length};
}


// Compare independent section searches without accepting an alignment or changing any map.
function reconstructionSourceRank(rows){
 if(!Array.isArray(rows)||rows.length>8||new Set(rows.map(r=>r?.id)).size!==rows.length||rows.some(r=>typeof r?.id!=='string'||!r.id))throw Error('Choose up to eight distinct section results');
 return rows.map(r=>{const q=r.result,c=q?.candidates?.[0],gain=c?(c.added+(c.expansionFits?c.outsideAdded:0)):0;return {...r,gain,priority:!c?0:q.total===1&&gain>0?3:q.total>1?2:1}}).sort((a,b)=>b.priority-a.priority||b.gain-a.gain||(b.result?.candidates?.[0]?.sharedComplete||0)-(a.result?.candidates?.[0]?.sharedComplete||0)||a.id.localeCompare(b.id));
}

// Expansion is a new coordinate system. Never move an active map or its linked records.
function reconstructionExpansion(base,source,bp,sp,input,T){
 const a=validateReconstruction(base),b=validateReconstruction(source);
 if(!a||!b||base.id===source.id||base.owner!==source.owner||base.region!==source.region||base.title!==source.title||(base.floor||'')!==(source.floor||'')||base.tileGrid?.revision!==a.revision||source.tileGrid?.revision!==b.revision)throw Error('Choose two current reconstructed sections of the same area and floor');
 const g=T.validate(base.tileGrid),h=T.validate(source.tileGrid),tw=a.calibration.tileWidth,th=a.calibration.tileHeight;
 if(tw!==b.calibration.tileWidth||th!==b.calibration.tileHeight)throw Error('Reconstruction tile scales differ');
 const {baseCol,baseRow,sourceCol,sourceRow,id,revision,note,now}=input;
 if(input.confirmed!==true||typeof id!=='string'||!id||id.length>120||[base.id,source.id].includes(id)||typeof revision!=='string'||!revision||revision.length>120||[a.revision,b.revision].includes(revision)||typeof note!=='string'||!note.trim()||note.length>300||!Number.isFinite(now)||now<=0)throw Error('Confirm alignment and choose a distinct draft identity');
 if(![baseCol,baseRow,sourceCol,sourceRow].every(Number.isInteger)||baseCol<0||baseRow<0||baseCol>=g.cols||baseRow>=g.rows||sourceCol<0||sourceRow<0||sourceCol>=h.cols||sourceRow>=h.rows)throw Error('Shared tile outside calibrated grid');
 const dx=baseCol-sourceCol,dy=baseRow-sourceRow,left=Math.min(0,dx),top=Math.min(0,dy),cols=Math.max(g.cols,dx+h.cols)-left,rows=Math.max(g.rows,dy+h.rows)-top;
 if(cols===g.cols&&rows===g.rows)throw Error('No expansion beyond existing map bounds; use fill-only patch');
 const grid={...T.create(cols,rows),revision},width=cols*tw,height=rows*th;
 if(width*height>2500000)throw Error('Expanded image exceeds 2.5 million pixels');
 function verify(m,q,p){if(!(p instanceof Uint8ClampedArray)||p.length!==m.width*m.height*4)throw Error('Invalid decoded image');for(let row=0;row<q.calibration.rows;row++)for(let col=0;col<q.calibration.cols;col++){let n=0;for(let y=0;y<th;y++)for(let x=0;x<tw;x++)if(p[((row*th+y)*m.width+col*tw+x)*4+3]===255)n++;if(n/(tw*th)!==q.coverage[row*q.calibration.cols+col])throw Error('Image coverage differs from recorded metadata')}}
 verify(base,a,bp);verify(source,b,sp);
 const pixels=new Uint8ClampedArray(width*height*4),coverage=Array(cols*rows).fill(0),overlapByTile=new Uint32Array(cols*rows),pixelCounts=new Uint32Array(cols*rows),colors=new Set(),ox=0-left,oy=0-top,sx=dx-left,sy=dy-top;let added=0,outsideAdded=0,overlap=0;
 for(let row=0;row<g.rows;row++)for(let col=0;col<g.cols;col++)grid.cells[(row+oy)*cols+col+ox]=g.cells[row*g.cols+col];
 for(let y=0;y<base.height;y++)for(let x=0;x<base.width;x++){const i=(y*base.width+x)*4;if(bp[i+3]!==255)continue;const xx=x+ox*tw,yy=y+oy*th,k=(yy*width+xx)*4;pixels.set(bp.subarray(i,i+4),k);pixelCounts[Math.floor(yy/th)*cols+Math.floor(xx/tw)]++}
 for(let y=0;y<source.height;y++)for(let x=0;x<source.width;x++){const i=(y*source.width+x)*4;if(sp[i+3]!==255)continue;const xx=x+sx*tw,yy=y+sy*th,k=(yy*width+xx)*4,tile=Math.floor(yy/th)*cols+Math.floor(xx/tw);
  if(pixels[k+3]===255){if(pixels[k]!==sp[i]||pixels[k+1]!==sp[i+1]||pixels[k+2]!==sp[i+2])throw Error('Overlapping imagery disagrees; no expansion created');overlap++;overlapByTile[tile]++;if(colors.size<3)colors.add(sp[i]*65536+sp[i+1]*256+sp[i+2]);continue}
  pixels.set(sp.subarray(i,i+4),k);pixelCounts[tile]++;added++;if(xx<ox*tw||yy<oy*th||xx>=(ox+g.cols)*tw||yy>=(oy+g.rows)*th)outsideAdded++;
 }
 const sharedComplete=Array.from(overlapByTile).filter(n=>n===tw*th).length;if(sharedComplete<2||colors.size<3)throw Error('Need two completely matching overlap tiles with distinctive colors');if(!outsideAdded)throw Error('No observed pixels beyond original map bounds');
 for(let i=0;i<coverage.length;i++)coverage[i]=pixelCounts[i]/(tw*th);
 const expansion={baseId:base.id,baseRevision:a.revision,sourceId:source.id,sourceRevision:b.revision,baseOffset:{col:ox,row:oy},sourceOffset:{col:sx,row:sy},baseCols:g.cols,baseRows:g.rows,sourceCols:h.cols,sourceRows:h.rows,added,outsideAdded,overlap,sharedComplete,note:note.trim(),at:now};
 const map={id,owner:base.owner,title:base.title,region:base.region,floor:base.floor||'',source:'Private expanded reconstruction draft; original maps retained',width,height,markers:[],path:[],tileGrid:T.validate(grid),reconstruction:{method:a.method,revision,frameCount:a.frameCount,frameTimes:a.frameTimes.slice(),calibration:{tileWidth:tw,tileHeight:th,left:0,top:0,cols,rows},coverage,expansion}};
 validateReconstruction(map);return {map,pixels,expansion,baseTerrain:grid.cells.filter(x=>x!=='unknown').length}
}


// Only static, independently reviewed annotations are eligible. Completion, live reports,
// objective identities and cross-map permissions deliberately remain on the original maps.
const expansionStaticKinds=['NPC','Entrance','HM gate','Other','Pokémon Center','Healing station','PC','Mart','Transport','Fishing access'];
function expansionAnnotationReview(draft,maps,T,terrainOnly=false){
 const q=validateReconstruction(draft),e=q?.expansion;if(!e||draft.tileGrid?.revision!==q.revision)throw Error('Open a current expanded draft');
 const g=T.validate(draft.tileGrid),rows=[],sources=[],trainerOnly=terrainOnly==='trainers';
 for(const role of ['base','source']){
  const id=e[role+'Id'],revision=e[role+'Revision'],offset=e[role+'Offset'],cols=e[role+'Cols'],height=e[role+'Rows'],m=maps.find(x=>x.id===id);
  let current=false;try{const r=m&&validateReconstruction(m);current=!!r&&m.id!==draft.id&&m.owner===draft.owner&&m.region===draft.region&&m.title===draft.title&&(m.floor||'')===(draft.floor||'')&&r.revision===revision&&m.tileGrid?.revision===revision&&m.tileGrid.cols===cols&&m.tileGrid.rows===height&&r.calibration.tileWidth===q.calibration.tileWidth&&r.calibration.tileHeight===q.calibration.tileHeight; if(current)T.validate(m.tileGrid)}catch{current=false}
  sources.push({role,id,status:current?'Current source':'Original missing or grid changed'});
  if(!current)continue;
  const src=m.tileGrid,r=m.reconstruction;
  function add(type,index,kind,label,p,original){
   const dest={col:p.col+offset.col,row:p.row+offset.row},si=p.row*cols+p.col,di=dest.row*g.cols+dest.col;
   const key=JSON.stringify([role,type,index,revision,original]);
   let status='Ready for review';
   if(r.coverage[si]!==1||q.coverage[di]!==1)status='Incomplete image evidence';
   else if(type==='terrain'){
    if(g.cells[di]===label)status='Already present';
    else if(g.cells[di]!=='unknown')status='Conflicting draft terrain';
   }
   else if(type==='portal'&&(src.cells[si]==='unknown'||g.cells[di]!==src.cells[si]))status='Terrain differs or unknown';
   else if(type==='portal'){
    const existing=g.portals.find(x=>x.col===dest.col&&x.row===dest.row);
    if(existing)status=existing.kind===kind&&existing.label===label?'Already present':'Conflicting portal';
   }else{
    const existing=(draft.markers||[]).filter(x=>x.kind===kind&&T.cellAt(g,x).col===dest.col&&T.cellAt(g,x).row===dest.row);
    if(existing.length)status=existing.some(x=>x.label===label)?'Already present':'Conflicting marker';
   }
   rows.push({key,role,type,kind,label,from:p,to:dest,status});
  }
  if(trainerOnly){
   for(const [i,trainer] of (src.trainers||[]).entries()){
    if(!trainer.poses.length)continue;
    const poses=trainer.poses.map(p=>({...p,col:p.col+offset.col,row:p.row+offset.row}));
    const canonical=ps=>JSON.stringify(ps.map(p=>[p.col,p.row,p.facing,p.range]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
    let status='Ready for review';
    const directions={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
    for(const p of trainer.poses){
     const d=directions[p.facing]||[0,0],range=p.facing==='unknown'?0:p.range;
     for(let n=0;n<=range;n++){
      const col=p.col+d[0]*n,row=p.row+d[1]*n;
      if(col<0||row<0||col>=src.cols||row>=src.rows){status='Sightline extends beyond original section';break}
      const si=row*cols+col,di=(row+offset.row)*g.cols+col+offset.col;
      if(r.coverage[si]!==1||q.coverage[di]!==1){status='Incomplete image evidence';break}
      if(src.cells[si]==='unknown'||g.cells[di]!==src.cells[si]){status='Terrain differs or unknown';break}
      if(n>0&&src.cells[si]==='blocked')break;
     }
     if(status!=='Ready for review')break;
    }
    if(status==='Ready for review'){
     const existing=(g.trainers||[]).filter(t=>t.name.trim().toLowerCase()===trainer.name.trim().toLowerCase());
     if(existing.length)status=existing.length===1&&canonical(existing[0].poses)===canonical(poses)?'Already present':'Conflicting trainer';
    }
    rows.push({key:JSON.stringify([role,'trainer',i,revision,{id:m.id,name:trainer.name,poses:trainer.poses}]),role,type:'trainer',kind:'Trainer',label:trainer.name,from:{col:trainer.poses[0].col,row:trainer.poses[0].row},to:{col:poses[0].col,row:poses[0].row},poses,status,signature:canonical(poses)});
   }
   continue;
  }
  if(terrainOnly){
   for(let i=0;i<src.cells.length;i++){
    const label=src.cells[i],p={col:i%cols,row:Math.floor(i/cols)},di=(p.row+offset.row)*g.cols+p.col+offset.col;
    if(label==='unknown'||g.cells[di]===label)continue;
    add('terrain',i,'Terrain',label,p,{id:m.id,label,col:p.col,row:p.row});
   }
   continue;
  }
  for(const [i,x] of (m.markers||[]).entries()){
   if(!expansionStaticKinds.includes(x.kind)||x.routeCheckpoint||x.candidateObjective||x.videoEvidence||x.sightingId||x.required===true||x.collected===true)continue;
   try{const p=T.cellAt(src,x);marker(x,x.kind,x.label);add('marker',i,x.kind,x.label,p,{kind:x.kind,label:x.label,x:x.x,y:x.y})}catch{}
  }
  for(const [i,x] of src.portals.entries())add('portal',i,x.kind,x.label,{col:x.col,row:x.row},{kind:x.kind,label:x.label,col:x.col,row:x.row,terrain:src.cells[x.row*cols+x.col]});
 }
 // Two sources may propose the same location. Conflicting labels or portal types
 // must be resolved manually, even if neither has been copied yet.
 const groups=new Map();
 for(const x of rows){const key=x.type==='trainer'?JSON.stringify(['trainer',x.label.trim().toLowerCase()]):JSON.stringify([x.type,x.to.col,x.to.row,x.type==='marker'?x.kind:'']);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x)}
 for(const list of groups.values())if(new Set(list.map(x=>x.type==='trainer'?x.signature:JSON.stringify([x.kind,x.label]))).size>1)for(const x of list)if(x.status==='Ready for review')x.status='Conflicting source annotations';
 return {rows,sources};
}
function applyExpansionAnnotations(draft,maps,keys,confirmed,T){
 if(confirmed!==true||!Array.isArray(keys)||!keys.length||keys.length>30||new Set(keys).size!==keys.length)throw Error('Confirm up to 30 individually reviewed annotations');
 const keyType=k=>{try{return JSON.parse(k)[1]}catch{return null}},mode=keys.every(k=>keyType(k)==='terrain')?true:keys.every(k=>keyType(k)==='trainer')?'trainers':false,review=expansionAnnotationReview(draft,maps,T,mode),by=new Map(review.rows.map(x=>[x.key,x])),g=draft.tileGrid,markers=(draft.markers||[]).slice(),portals=g.portals.slice(),cells=g.cells.slice(),trainers=(g.trainers||[]).slice(),seen=new Set();
 for(const key of keys){const x=by.get(key);if(!x||x.status!=='Ready for review')throw Error('Annotation changed or is no longer eligible');
  const dest=x.type==='trainer'?JSON.stringify(['trainer',x.label.trim().toLowerCase()]):JSON.stringify([x.type,x.to.col,x.to.row,x.type==='marker'?x.kind:'']);if(seen.has(dest))throw Error('Choose just one source for a shared annotation');seen.add(dest);
  if(x.type==='trainer')trainers.push({name:x.label,poses:x.poses.map(p=>({...p})),defeated:false});else if(x.type==='terrain')cells[x.to.row*g.cols+x.to.col]=x.label;else if(x.type==='portal')portals.push({...x.to,kind:x.kind,label:x.label});else markers.push(marker(T.center(g,x.to),x.kind,x.label))
 }
 if(markers.length>1000)throw Error('Marker limit reached');
 return {...draft,markers,tileGrid:T.validate({...g,cells,portals,...(mode==='trainers'?{trainers}:{})})}
}

// Recover ordinary directed passages only after the translated portal is independently reviewed.
// Never reassign reference evidence, special movement, same-floor image bridges or original links.
function expansionConnectionReview(draft,maps,links,T){
 const q=validateReconstruction(draft),e=q?.expansion;if(!e||draft.tileGrid?.revision!==q.revision)throw Error('Open a current expanded draft');
 const g=T.validate(draft.tileGrid),by=new Map(maps.map(m=>[m.id,m])),originals=new Set([e.baseId,e.sourceId]),rows=[];
 const endpoint=p=>{const m=by.get(p.mapId);if(!m||m.owner!==draft.owner)throw Error('Missing or different profile map');const x=T.portalRef(m,p);if(x.revision!==p.revision||x.kind!==p.kind||x.label!==p.label)throw Error('Original portal changed');return m};
 const pair=l=>JSON.stringify([l.from.mapId,l.from.col,l.from.row,l.to.mapId,l.to.col,l.to.row]);
 const existingPairs=new Set(links.filter(l=>l?.from&&l?.to).map(pair));
 const allowed=new Set(['from','to','requires','passage','routeReference','recordedWindow','recordedEndpoints']);
 for(const [i,l] of links.entries()){
  if(!l?.from||!l?.to)continue;
  const f=originals.has(l.from.mapId),t=originals.has(l.to.mapId);if(!f&&!t)continue;
  const original=f?l.from:l.to,external=f?l.to:l.from,role=original.mapId===e.baseId?'base':'source',offset=e[role+'Offset'];
  const to={col:original.col+offset.col,row:original.row+offset.row};
  let status='Ready for review',candidate=null,other=by.get(external.mapId);
  try{
   if(f&&t&&l.from.mapId===l.to.mapId&&l.trajectory){
    if(Object.keys(l).some(k=>!['from','to','requires','kind','note','encounter','trajectory'].includes(k)))throw Error('Unsupported trajectory metadata');
    const m=endpoint(l.from);endpoint(l.to);const r=validateReconstruction(m);
    if(!r||r.revision!==e[role+'Revision']||m.tileGrid.revision!==r.revision||m.region!==draft.region||m.title!==draft.title||(m.floor||'')!==(draft.floor||'')||m.tileGrid.cols!==e[role+'Cols']||m.tileGrid.rows!==e[role+'Rows']||r.calibration.tileWidth!==q.calibration.tileWidth||r.calibration.tileHeight!==q.calibration.tileHeight)throw Error('Original reconstruction changed');
    if(!T.trajectoryValid(l,m,m)||!Array.isArray(l.requires)||l.requires.length!==0)throw Error('Original trajectory invalid');
    const translate=p=>({col:p.col+offset.col,row:p.row+offset.row}),tiles=l.trajectory.tiles.map(p=>{
     const dest=translate(p),si=p.row*m.tileGrid.cols+p.col,di=dest.row*g.cols+dest.col;
     if(r.coverage[si]!==1||q.coverage[di]!==1)throw Error('Incomplete trajectory image evidence');
     if(g.cells[di]!==p.terrain)throw Error('Trajectory terrain differs or unknown');
     return {...dest,terrain:p.terrain};
    });
    const start=T.portalRef(draft,translate(l.from)),end=T.portalRef(draft,translate(l.to));
    if(start.kind!==l.from.kind||start.label!==l.from.label||end.kind!==l.to.kind||end.label!==l.to.label)throw Error('Translated trajectory portal differs');
    candidate={...T.specialLink(start,end,l.kind,[],l.note,l.encounter),trajectory:{...l.trajectory,revision:g.revision,tiles}};
    if(!T.trajectoryValid(candidate,draft,draft))throw Error('Translated trajectory invalid');
    if(existingPairs.has(pair(candidate)))status='Directed connection already exists';
   }else{
   if(f&&t||external.mapId===draft.id)throw Error('Internal or original-section connection; review separately');
   const sand=l.kind==='Sand trap drop'&&l.sandDrop;
   const section=l.section!==undefined;
   if(Object.keys(l).some(k=>!(section?['from','to','requires','section'].includes(k):sand?['from','to','requires','kind','note','encounter','sandDrop','recordedWindow','recordedEndpoints'].includes(k):allowed.has(k))))throw Error('Special movement or unsupported connection; review separately');
   if(section&&(!l.section||Object.keys(l.section).some(k=>!['dx','dy','note'].includes(k))))throw Error('Unsupported section metadata');
   if(sand&&(!Array.isArray(l.requires)||l.requires.length!==0))throw Error('Invalid sand trap requirements');
   if(!Array.isArray(l.requires)||l.requires.length>20||l.requires.some(x=>typeof x!=='string'||!x.trim()||x.length>80))throw Error('Invalid requirements');
   const m=endpoint(original),n=endpoint(external),r=validateReconstruction(m);
   if(!r||r.revision!==e[role+'Revision']||m.tileGrid.revision!==r.revision||m.region!==draft.region||m.title!==draft.title||(m.floor||'')!==(draft.floor||'')||m.tileGrid.cols!==e[role+'Cols']||m.tileGrid.rows!==e[role+'Rows']||r.calibration.tileWidth!==q.calibration.tileWidth||r.calibration.tileHeight!==q.calibration.tileHeight)throw Error('Original reconstruction changed');
   if(!T.sectionLinkValid(l,f?m:n,f?n:m))throw Error('Original connection no longer valid');
   const si=original.row*m.tileGrid.cols+original.col,di=to.row*g.cols+to.col,ni=external.row*n.tileGrid.cols+external.col;
   const type=m.tileGrid.cells[si];
   if(r.coverage[si]!==1||q.coverage[di]!==1)throw Error('Incomplete image evidence');
   if(g.cells[di]!==type||!T.canTraverse(type,new Set(T.fieldAbilities.map(x=>x.toLowerCase())))||!T.canTraverse(n.tileGrid.cells[ni],new Set(T.fieldAbilities.map(x=>x.toLowerCase()))))throw Error('Endpoint terrain differs or is not traversable');
   const p=T.portalRef(draft,to);if(p.kind!==original.kind||p.label!==original.label)throw Error('Translated portal differs');
   if(sand){
    const trap=l.sandDrop.trap;
    let mappedTrap={...trap};
    if(f){
     mappedTrap={col:trap.col+offset.col,row:trap.row+offset.row};
     const ti=trap.row*m.tileGrid.cols+trap.col,di=mappedTrap.row*g.cols+mappedTrap.col;
     if(r.coverage[ti]!==1||q.coverage[di]!==1)throw Error('Incomplete trap image evidence');
     if(g.cells[di]!=='sand-trap')throw Error('Translated trap terrain differs or unknown');
    }
    candidate={...T.specialLink(f?p:{...external},f?{...external}:p,'Sand trap drop',[],l.note,true),sandDrop:{...l.sandDrop,trap:mappedTrap,fromRevision:f?g.revision:n.tileGrid.revision,toRevision:f?n.tileGrid.revision:g.revision}};
   }else candidate={from:f?p:{...external},to:f?{...external}:p,requires:l.requires.slice(),...(l.passage?{passage:{...l.passage}}:{})};
   if(section)candidate={...candidate,section:{dx:candidate.from.col-candidate.to.col,dy:candidate.from.row-candidate.to.row,note:l.section.note}};
   if(l.recordedWindow!==undefined){candidate={...candidate,recordedWindow:l.recordedWindow,recordedEndpoints:{terrain:l.recordedEndpoints.terrain.slice()}}}
   if(!T.sectionLinkValid(candidate,f?draft:n,f?n:draft))throw Error('Translated passage invalid');
   if(existingPairs.has(pair(candidate)))status='Directed connection already exists';
   }
  }catch(err){status=err.message}
  const key=JSON.stringify([i,l,draft.id,g.revision,to,candidate]);
  rows.push({key,role,direction:f&&t&&l.trajectory?'Local '+l.kind:l.sandDrop?(f?'Outgoing':'Incoming')+' sand trap drop':l.section?(f?'Outgoing':'Incoming')+' section continuation':f?'Outgoing':'Incoming',label:original.label,otherLabel:external.label,otherMap:other?.title||'Missing map',otherFloor:other?.floor||'',from:{col:original.col,row:original.row},to,requires:Array.isArray(l.requires)?l.requires.slice():[],candidate,status});
 }
 const groups=new Map();for(const x of rows)if(x.candidate&&x.status==='Ready for review'){const k=pair(x.candidate);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)}
 for(const list of groups.values())if(list.length>1)for(const x of list)x.status='Multiple original connections; review manually';
 return rows;
}
function applyExpansionConnections(draft,maps,links,keys,confirmed,T){
 if(confirmed!==true||!Array.isArray(keys)||!keys.length||keys.length>30||new Set(keys).size!==keys.length||links.length+keys.length>1000)throw Error('Confirm up to 30 reviewed directed connections within atlas limit');
 const by=new Map(expansionConnectionReview(draft,maps,links,T).map(x=>[x.key,x])),added=[];
 for(const k of keys){const x=by.get(k);if(!x||x.status!=='Ready for review')throw Error('Connection changed or is no longer eligible');added.push(x.candidate)}
 return links.concat(added);
}

// Manual paths remain an independent visual guide, never a new routing edge.
// Only transfer adjacent tile sequences with complete matching image and ordinary walking terrain.
function expansionPathReview(draft,maps,T){
 const q=validateReconstruction(draft),e=q?.expansion;if(!e||draft.tileGrid?.revision!==q.revision)throw Error('Open a current expanded draft');
 const g=T.validate(draft.tileGrid),rows=[],safe=new Set(['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','north','east','south','west']),dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
 path(draft.path||[]);
 const signature=p=>JSON.stringify(p.map(x=>[x.col,x.row]));
 const existing=(draft.path||[]).map(p=>T.cellAt(g,p));
 function finish(row){
  if(row.tiles.length>500){row.status='Combined path exceeds 500 tiles';return row}
  if(existing.length)row.status=signature(existing)===signature(row.tiles)?'Already present':'Existing draft path; not overwritten';
  return row;
 }
 for(const role of ['base','source']){
  const id=e[role+'Id'],m=maps.find(x=>x.id===id),offset=e[role+'Offset'],row={role,label:role==='base'?'Original base path':'Additional section path',tiles:[],status:'Ready for review'};
  try{
   const r=m&&validateReconstruction(m),src=m?.tileGrid;
   if(!r||m.owner!==draft.owner||m.id===draft.id||m.region!==draft.region||m.title!==draft.title||(m.floor||'')!==(draft.floor||'')||r.revision!==e[role+'Revision']||src?.revision!==r.revision||src.cols!==e[role+'Cols']||src.rows!==e[role+'Rows']||r.calibration.tileWidth!==q.calibration.tileWidth||r.calibration.tileHeight!==q.calibration.tileHeight)throw Error('Original missing or grid changed');
   T.validate(src);path(m.path||[]);
   for(const p of m.path||[]){
    const x=T.cellAt(src,p),si=x.row*src.cols+x.col,dest={col:x.col+offset.col,row:x.row+offset.row},di=dest.row*g.cols+dest.col,type=src.cells[si];
    if(r.coverage[si]!==1||q.coverage[di]!==1)throw Error('Incomplete path image evidence');
    if(!safe.has(type)||g.cells[di]!==type)throw Error('Path terrain differs or is not ordinary walking terrain');
    const prev=row.tiles.at(-1);
    if(prev&&prev.col===dest.col&&prev.row===dest.row)continue;
    if(prev){
     const dx=dest.col-prev.col,dy=dest.row-prev.row,d=dirs[prev.terrain];
     if(Math.abs(dx)+Math.abs(dy)!==1)throw Error('Nonadjacent waypoints; intermediate tiles need review');
     if(d&&(d[0]!==dx||d[1]!==dy))throw Error('Path violates directional terrain');
    }
    row.tiles.push({...dest,terrain:type});
   }
   if(row.tiles.length<2)throw Error('No continuous source path');
   row.key=JSON.stringify([draft.id,g.revision,role,id,r.revision,m.path,row.tiles]);
   finish(row);
  }catch(err){row.status=err.message;row.tiles=[]}
  rows.push(row);
 }
 // Join only in the recorded forward order at an identical shared physical tile.
 const originals=rows.filter(x=>x.key);
 if(originals.length===2)for(const [a,b] of [[originals[0],originals[1]],[originals[1],originals[0]]]){
  const end=a.tiles.at(-1),start=b.tiles[0];if(end.col!==start.col||end.row!==start.row)continue;
  const tiles=a.tiles.concat(b.tiles.slice(1)),row={role:a.role+' → '+b.role,label:'Joined source paths',tiles,status:'Ready for review',key:JSON.stringify([draft.id,g.revision,'joined',a.key,b.key])};
  finish(row);rows.push(row);
 }
 return rows;
}
function applyExpansionPath(draft,maps,key,confirmed,T){
 if(confirmed!==true||typeof key!=='string')throw Error('Confirm the exact walking path');
 const row=expansionPathReview(draft,maps,T).find(x=>x.key===key);
 if(!row||row.status!=='Ready for review')throw Error('Path changed or is no longer eligible');
 const points=row.tiles.map(p=>T.center(draft.tileGrid,p));path(points);
 return {...draft,path:points};
}

// Recover official encounter area associations, not individual species spawn coordinates.
function expansionZoneReview(draft,maps,idx,T){
 const q=validateReconstruction(draft),e=q?.expansion;if(!e||draft.tileGrid?.revision!==q.revision)throw Error('Open a current expanded draft');
 const g=T.validate(draft.tileGrid),rows=[],sources=[],by=new Map(maps.map(m=>[m.id,m])),abilities=new Set(T.fieldAbilities.map(x=>x.toLowerCase()));
 const geom=z=>JSON.stringify([z.key,z.left,z.top,z.right,z.bottom,z.accessCol,z.accessRow]);
 const overlap=(a,b)=>a.key===b.key&&a.left<=b.right&&b.left<=a.right&&a.top<=b.bottom&&b.top<=a.bottom;
 for(const role of ['base','source']){
  const id=e[role+'Id'],m=by.get(id),offset=e[role+'Offset'];let r,src;
  try{
   r=m&&validateReconstruction(m);src=m?.tileGrid;
   if(!r||m.owner!==draft.owner||m.id===draft.id||m.region!==draft.region||m.title!==draft.title||(m.floor||'')!==(draft.floor||'')||r.revision!==e[role+'Revision']||src?.revision!==r.revision||src.cols!==e[role+'Cols']||src.rows!==e[role+'Rows']||r.calibration.tileWidth!==q.calibration.tileWidth||r.calibration.tileHeight!==q.calibration.tileHeight)throw Error('Original missing or grid changed');
   T.validate(src);
  }catch(err){sources.push({role,status:err.message});continue}
  sources.push({role,status:'Current source'});
  for(const [i,z] of (m.encounterZones||[]).entries()){
   let status='Ready for review',candidate=null,entry=idx.get(z.key);
   try{
    if(z.revision!==src.revision)throw Error('Original zone revision changed');
    const original=encounterZone(m,z,idx);
    if(!entry.rows?.length)throw Error('Official encounter reference unavailable');
    candidate=encounterZone(draft,{...original,left:z.left+offset.col,right:z.right+offset.col,top:z.top+offset.row,bottom:z.bottom+offset.row,accessCol:z.accessCol+offset.col,accessRow:z.accessRow+offset.row},idx);
    const check=(col,row)=>{
     const si=row*src.cols+col,di=(row+offset.row)*g.cols+col+offset.col;
     if(r.coverage[si]!==1||q.coverage[di]!==1)throw Error('Incomplete zone imagery');
     if(src.cells[si]==='unknown'||src.cells[si]!==g.cells[di])throw Error('Zone terrain differs or unknown');
    };
    for(let row=z.top;row<=z.bottom;row++)for(let col=z.left;col<=z.right;col++)check(col,row);
    check(z.accessCol,z.accessRow);
    if(!T.canTraverse(src.cells[z.accessRow*src.cols+z.accessCol],abilities))throw Error('Access tile not traversable');
    const existing=(draft.encounterZones||[]).filter(x=>x.revision===g.revision&&overlap(x,candidate));
    if(existing.length)status=existing.length===1&&geom(existing[0])===geom(candidate)&&existing[0].label===candidate.label?'Already present':'Conflicting existing zone';
   }catch(err){status=err.message;candidate=null}
   rows.push({key:JSON.stringify([draft.id,g.revision,role,id,i,z,candidate,entry?.region,entry?.area,entry?.method]),role,label:z.label,area:entry?.area||'Missing official reference',method:entry?.method||'',candidate,status});
  }
 }
 // Overlapping source zones of the same official method require a single reviewed boundary.
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j];if(!a.candidate||!b.candidate||!overlap(a.candidate,b.candidate))continue;
  if(geom(a.candidate)!==geom(b.candidate)||a.candidate.label!==b.candidate.label)for(const x of [a,b])if(x.status==='Ready for review')x.status='Conflicting source zones';
 }
 return {rows,sources};
}
function applyExpansionZones(draft,maps,idx,keys,confirmed,T){
 if(confirmed!==true||!Array.isArray(keys)||!keys.length||keys.length>30||new Set(keys).size!==keys.length)throw Error('Confirm up to 30 reviewed encounter zones');
 const rows=new Map(expansionZoneReview(draft,maps,idx,T).rows.map(x=>[x.key,x])),zones=(draft.encounterZones||[]).slice(),seen=new Set();
 for(const key of keys){const x=rows.get(key);if(!x||x.status!=='Ready for review')throw Error('Encounter zone changed or is no longer eligible');const z=x.candidate,k=JSON.stringify([z.key,z.left,z.top,z.right,z.bottom,z.accessCol,z.accessRow]);if(seen.has(k))throw Error('Choose one source for a shared zone');seen.add(k);zones.push(z)}
 if(zones.length>1000)throw Error('Encounter zone limit reached');
 return {...draft,encounterZones:zones};
}

// Plot identity remains global to the trainer. Relocate links rather than cloning them.
function expansionPlotReview(draft,maps,plots,T,P){
 const q=validateReconstruction(draft),e=q?.expansion;if(!e||draft.tileGrid?.revision!==q.revision)throw Error('Open a current expanded draft');
 const g=T.validate(draft.tileGrid),rows=[],sources=[],by=new Map(maps.map(m=>[m.id,m])),registered=new Map(plots.map(p=>[p.id,p])),abilities=new Set(T.fieldAbilities.map(x=>x.toLowerCase()));
 const same=(a,b)=>a.col===b.col&&a.row===b.row,soil=z=>({col:z.col,row:z.row}),access=z=>({col:z.accessCol,row:z.accessRow});
 const conflict=(a,b)=>same(soil(a),soil(b))||same(soil(a),access(b))||same(access(a),soil(b));
 const active=new Map();
 for(const m of maps)if(m.owner===draft.owner&&m.tileGrid)for(const z of m.plotLinks||[])if(z.revision===(m.tileGrid.revision??null)){const list=active.get(z.plotId)||[];list.push(m.id);active.set(z.plotId,list)}
 for(const role of ['base','source']){
  const id=e[role+'Id'],m=by.get(id),offset=e[role+'Offset'];let r,src;
  try{
   r=m&&validateReconstruction(m);src=m?.tileGrid;
   if(!r||m.owner!==draft.owner||m.id===draft.id||m.region!==draft.region||m.title!==draft.title||(m.floor||'')!==(draft.floor||'')||r.revision!==e[role+'Revision']||src?.revision!==r.revision||src.cols!==e[role+'Cols']||src.rows!==e[role+'Rows']||r.calibration.tileWidth!==q.calibration.tileWidth||r.calibration.tileHeight!==q.calibration.tileHeight)throw Error('Original missing or grid changed');
   T.validate(src);
  }catch(err){sources.push({role,status:err.message});continue}
  sources.push({role,status:'Current source'});
  for(const [i,z] of (m.plotLinks||[]).entries()){
   let status='Ready for review',candidate=null;const plot=registered.get(z.plotId);
   try{
    if(!plot||plot.region!==draft.region)throw Error('Registered plot missing or wrong region');
    if(z.revision!==src.revision)throw Error('Original plot revision changed');
    if((active.get(z.plotId)||[]).length!==1)throw Error('Duplicate active plot identity');
    const coords=[z.col,z.row,z.accessCol,z.accessRow];
    if(coords.some((v,i)=>!Number.isInteger(v)||v<0||v>=(i%2?src.rows:src.cols))||Math.abs(z.col-z.accessCol)+Math.abs(z.row-z.accessRow)!==1)throw Error('Original plot or interaction geometry invalid');
    for(const [col,row] of [[z.col,z.row],[z.accessCol,z.accessRow]]){
     const si=row*src.cols+col,di=(row+offset.row)*g.cols+col+offset.col;
     if(r.coverage[si]!==1||q.coverage[di]!==1)throw Error('Incomplete plot imagery');
     if(src.cells[si]==='unknown'||src.cells[si]!==g.cells[di])throw Error('Plot terrain differs or unknown');
    }
    if(!T.canTraverse(src.cells[z.accessRow*src.cols+z.accessCol],abilities))throw Error('Interaction tile not traversable');
    const proposed={plotId:z.plotId,col:z.col+offset.col,row:z.row+offset.row,accessCol:z.accessCol+offset.col,accessRow:z.accessRow+offset.row,revision:g.revision};
    // Reuse the farming module's geometry/identity checks on the destination.
    const otherMaps=maps.filter(x=>x.owner===draft.owner&&x.id!==m.id);
    candidate=P.mapPlot(draft,{...proposed,confirmed:true},plots,otherMaps).at(-1);
   }catch(err){status=err.message;candidate=null}
   rows.push({key:JSON.stringify([draft.id,g.revision,role,id,i,z,candidate,plot]),sourceId:id,index:i,role,plotId:z.plotId,label:plot?[plot.location,plot.patch,plot.position].join(' · '):z.plotId,candidate,status});
  }
 }
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j];if(a.candidate&&b.candidate&&conflict(a.candidate,b.candidate))for(const x of [a,b])if(x.status==='Ready for review')x.status='Conflicting source plot geometry';
 }
 const beds=P.compactBeds(plots,draft.region).map(b=>{
  const ids=b.rows.flatMap(r=>r.plots.map(p=>p.plotId)),hits=ids.map(id=>rows.filter(r=>r.plotId===id&&r.status==='Ready for review'));
  return {label:b.label,ready:hits.filter(h=>h.length===1).length,keys:hits.every(h=>h.length===1)?hits.map(h=>h[0].key):[]};
 }).filter(b=>b.ready>0);
 return {rows,sources,beds};
}
function applyExpansionPlots(draft,maps,plots,keys,confirmed,T,P){
 if(confirmed!==true||!Array.isArray(keys)||!keys.length||keys.length>30||new Set(keys).size!==keys.length)throw Error('Confirm up to 30 plot relocations');
 const review=new Map(expansionPlotReview(draft,maps,plots,T,P).rows.map(x=>[x.key,x])),chosen=keys.map(k=>review.get(k));
 if(chosen.some(x=>!x||x.status!=='Ready for review')||new Set(chosen.map(x=>x.plotId)).size!==chosen.length)throw Error('Plot changed or is no longer eligible');
 const selected=new Map(chosen.map(x=>[x.plotId,x])),changed=maps.filter(m=>chosen.some(x=>x.sourceId===m.id)).map(m=>({...m,plotLinks:(m.plotLinks||[]).filter((z,i)=>{const x=selected.get(z.plotId);return !x||x.sourceId!==m.id||x.index!==i})}));
 const updates=new Map(changed.map(m=>[m.id,m]));let dest={...draft,plotLinks:(draft.plotLinks||[]).slice()};
 for(const x of chosen){
  const current=maps.filter(m=>m.owner===draft.owner).map(m=>updates.get(m.id)||m);
  dest={...dest,plotLinks:P.mapPlot(dest,{...x.candidate,confirmed:true},plots,current)};
 }
 if(dest.plotLinks.length>1000)throw Error('Plot link limit reached');
 return [...changed,dest];
}

// Exact source panel identity, independent of title-only matches and local tile calibration.
function visualPanelReferences(routes){
 if(!Array.isArray(routes)||routes.length>2000)throw Error('Invalid visual reference collection');
 const out=[],seen=new Set(),txt=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n;
 for(const r of routes){
  const v=r.visualMapEvidence;if(!v||!txt(r.id,160)||!txt(r.name,120)||!txt(r.region,80)||!txt(v.file,250)||!Array.isArray(v.panelDetails))continue;
  for(const p of v.panelDetails){
   if(!txt(p.label,120)||!Number.isInteger(p.pdfPage)||p.pdfPage<1||!Number.isInteger(p.imageObject)||p.imageObject<1||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1||p.width*p.height>40000000)continue;
   const identity=[r.id,v.file,p.pdfPage,p.imageObject,p.label,p.width,p.height],key=JSON.stringify(identity);
   if(seen.has(key))continue;seen.add(key);
   out.push({key,routeId:r.id,region:r.region,area:r.name,file:v.file,page:p.pdfPage,object:p.imageObject,label:p.label,width:p.width,height:p.height,observation:typeof p.observation==='string'?p.observation.slice(0,1000):'',sourceUrl:typeof r.source?.url==='string'&&/^https?:\/\//i.test(r.source.url)?r.source.url:''});
  }
 }
 return out;
}
function validateVisualReference(m){
 const v=m.visualReference;if(v===undefined)return null;
 if(!v||typeof v.routeId!=='string'||!v.routeId.trim()||v.routeId.length>160||typeof v.file!=='string'||!v.file.trim()||v.file.length>250||!Number.isInteger(v.page)||v.page<1||!Number.isInteger(v.object)||v.object<1||typeof v.label!=='string'||!v.label.trim()||v.label.length>120||v.width!==m.width||v.height!==m.height||!Number.isInteger(v.width)||!Number.isInteger(v.height)||v.width<1||v.height<1||v.width*v.height>40000000||v.key!==JSON.stringify([v.routeId,v.file,v.page,v.object,v.label,v.width,v.height])||v.confirmed!==true)throw Error('Invalid visual source panel association');
 return v;
}
function visualPanelRecord(routes,maps,input){
 if(input.confirmed!==true||typeof input.id!=='string'||!input.id||input.id.length>120||maps.some(m=>m.id===input.id)||typeof input.owner!=='string'||!input.owner.trim()||typeof input.floor!=='string'||input.floor.length>120)throw Error('Confirm exact privately imported source panel');
 const p=visualPanelReferences(routes).find(x=>x.key===input.key);
 if(!p||p.width!==input.width||p.height!==input.height)throw Error('Image dimensions do not match the reviewed source panel');
 if(maps.some(m=>m.owner===input.owner&&m.visualReference?.key===p.key))throw Error('Source panel already imported; open the existing map');
 const {key,routeId,file,page,object,label,width,height}=p;
 const m={id:input.id,owner:input.owner,title:p.area,region:p.region,floor:input.floor.trim(),source:'Private reviewed reference: '+file+' / page '+page+' / image '+object,width,height,markers:[],path:[],visualReference:{key,routeId,file,page,object,label,width,height,confirmed:true}};
 validateVisualReference(m);return m;
}
function visualCoverage(routes,maps,T){
 const refs=visualPanelReferences(routes),byRoute=new Map(),byPanel=new Map(),known=new Set(refs.map(p=>p.key)),stale=[];
 for(const m of maps)if(m.visualReference!==undefined){try{const v=validateVisualReference(m);if(!known.has(v.key))throw Error('Source panel changed or missing');const list=byPanel.get(v.key)||[];list.push(m);byPanel.set(v.key,list)}catch(e){stale.push({mapId:m.id,title:m.title,region:m.region,status:e.message})}}
 for(const p of refs){const list=byRoute.get(p.routeId)||[];list.push(p);byRoute.set(p.routeId,list)}
 const norm=x=>String(x??'').trim().toLowerCase(),rows=[],regions=new Map();
 for(const r of routes){
  const panels=(byRoute.get(r.id)||[]).map(p=>{
   const matches=(byPanel.get(p.key)||[]).filter(m=>m.region===r.region&&m.title===r.name),local=matches.map(m=>{let total=0,classified=0;try{const g=T.validate(m.tileGrid);total=g.cells.length;classified=g.cells.filter(x=>x!=='unknown').length}catch{}return {id:m.id,floor:m.floor||'',total,classified}}),status=local.length>1?'Duplicate panel imports':local.length===0?'Private image not imported':local[0].total===0?'Image imported; grid needed':local[0].classified<local[0].total?'Terrain review needed':'Terrain recorded; verify alignment and movement';
   return {...p,status,local};
  });
  const candidates=maps.filter(m=>m.region===r.region&&norm(m.title)===norm(r.name)).map(m=>({id:m.id,floor:m.floor||'',width:m.width,height:m.height}));
  const v=r.visualMapEvidence,reviewed=Array.isArray(v?.observations)&&v.observations.some(x=>typeof x==='string'&&x.trim()),labels=(Array.isArray(v?.panels)&&v.panels.length)||(Array.isArray(r.layoutReferences)&&r.layoutReferences.length)||0,imported=panels.filter(p=>p.local.length===1).length,terrain=panels.filter(p=>p.local.length===1&&p.local[0].total>0&&p.local[0].classified===p.local[0].total).length;
  const status=panels.length?(imported<panels.length?'Reviewed panels need private imports':terrain<panels.length?'Imported panels need grid or terrain review':'Panel terrain recorded; verify alignment and movement'):reviewed?'Visual overview reviewed; exact panel identity unavailable':labels?'Layout labels only':'No reviewed visual panel record';
  const row={routeId:r.id,region:r.region,area:r.name,status,panels,imported,terrain,candidates};rows.push(row);
  const s=regions.get(r.region)||{region:r.region,areas:0,exactPanels:0,importedPanels:0,terrainPanels:0,areasWithoutExactPanels:0,localAreaCandidates:0};s.areas++;s.exactPanels+=panels.length;s.importedPanels+=imported;s.terrainPanels+=terrain;s.areasWithoutExactPanels+=Number(!panels.length);s.localAreaCandidates+=Number(candidates.length>0);regions.set(r.region,s);
 }
 return {rows,regions:[...regions.values()].sort((a,b)=>a.region.localeCompare(b.region)),stale,notice:'Route-library visual references only. Exact panel association requires a confirmed private import at original pixel dimensions; title matches are not proof. Terrain counts do not certify alignment, collision, connectivity or complete regional geography.'};
}

function visualPackFail(s){throw Error(s)}
function safeVisualPath(s){return typeof s==='string'&&s.length<=300&&/\.png$/i.test(s)&&!/[\\:\x00-\x1f]/.test(s)&&s.split('/').every(p=>p&&p!=='.'&&p!=='..')}
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let b=0;b<8;b++)c=(c&1)?(0xedb88320^(c>>>1)):c>>>1;return c>>>0;});
function crc32(a){let c=0xffffffff;for(let b of a)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
async function unzipVisualPack(buffer){const bytes=new Uint8Array(buffer),dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);if(bytes.length>32*1024*1024||bytes.length<22)visualPackFail('Unsupported ZIP size');let end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(dv.getUint32(i,true)===0x06054b50&&i+22+dv.getUint16(i+20,true)===bytes.length){end=i;break;}if(end<0)visualPackFail('Invalid ZIP end record');if(dv.getUint16(end+4,true)||dv.getUint16(end+6,true))visualPackFail('Multi-disk ZIP not supported');const count=dv.getUint16(end+10,true),cdSize=dv.getUint32(end+12,true),start=dv.getUint32(end+16,true);if(count===65535||start+cdSize>end||count>202)visualPackFail('Unsupported ZIP directory');let off=start,output=new Map(),total=0,found=new Set();const dec=new TextDecoder('utf-8',{fatal:true});for(let n=0;n<count;n++){if(off+46>end||dv.getUint32(off,true)!==0x02014b50)visualPackFail('Invalid ZIP directory entry');const flags=dv.getUint16(off+8,true),method=dv.getUint16(off+10,true),crc=dv.getUint32(off+16,true),compressed=dv.getUint32(off+20,true),size=dv.getUint32(off+24,true),nl=dv.getUint16(off+28,true),extra=dv.getUint16(off+30,true),comment=dv.getUint16(off+32,true),local=dv.getUint32(off+42,true);if(off+46+nl+extra+comment>end)visualPackFail('Truncated ZIP directory');const name=dec.decode(bytes.subarray(off+46,off+46+nl));off+=46+nl+extra+comment;if(name==='README.txt'||name.endsWith('/'))continue;if(name!=='manifest.json'&&!safeVisualPath(name))throw Error('Unsupported archive path');if(found.has(name))visualPackFail('Duplicate export path');found.add(name);if(flags&1||![0,8].includes(method)||size>20*1024*1024||(total+=size)>48*1024*1024)visualPackFail('Unsupported or oversized export');if(local+30>start||dv.getUint32(local,true)!==0x04034b50)visualPackFail('Invalid ZIP local header');const localFlags=dv.getUint16(local+6,true),localMethod=dv.getUint16(local+8,true),localNameLength=dv.getUint16(local+26,true),pos=local+30+localNameLength+dv.getUint16(local+28,true);if(pos+compressed>start)visualPackFail('Truncated ZIP contents');if(localFlags!==flags||localMethod!==method||dec.decode(bytes.subarray(local+30,local+30+localNameLength))!==name)visualPackFail('Inconsistent ZIP local header');if(!(flags&8)&&(dv.getUint32(local+14,true)!==crc||dv.getUint32(local+18,true)!==compressed||dv.getUint32(local+22,true)!==size))visualPackFail('Inconsistent ZIP local sizes or checksum');const raw=bytes.subarray(pos,pos+compressed);let decoded;if(method===0)decoded=raw;else{if(typeof DecompressionStream==='undefined')visualPackFail('ZIP decompression unavailable; extract individual images and import them instead.');let reader;try{reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();}catch{visualPackFail('ZIP decompression unavailable; extract individual images and import them instead.');}const chunks=[];let length=0;for(;;){let r=await reader.read();if(r.done)break;length+=r.value.length;if(length>size){await reader.cancel();visualPackFail('ZIP expanded past declared size');}chunks.push(r.value);}decoded=new Uint8Array(length);let pos=0;for(let c of chunks){decoded.set(c,pos);pos+=c.length;}}if(decoded.length!==size||crc32(decoded)!==crc)visualPackFail('ZIP integrity check failed: '+name);output.set(name,decoded);}if(off!==start+cdSize||!output.has('manifest.json'))throw Error('Missing or malformed map manifest');return output;}

function visualPackManifest(manifest){
 if(!manifest||manifest.schemaVersion!==1||!Array.isArray(manifest.panels)||!manifest.panels.length||manifest.panels.length>100)throw Error('Invalid private map manifest');
 const seen=new Set(),images=new Set(),txt=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n;
 return manifest.panels.map(p=>{
  if(!p||!txt(p.region,80)||!txt(p.area,120)||!txt(p.file,250)||!txt(p.label,120)||!Number.isInteger(p.page)||p.page<1||!Number.isInteger(p.object)||p.object<1||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1||p.width*p.height>40000000||!safeVisualPath(p.image)||!/^([a-f0-9]{64})$/.test(p.sha256||''))throw Error('Invalid map manifest panel');
  const key=JSON.stringify([p.region,p.area,p.file,p.page,p.object,p.width,p.height]);
  if(seen.has(key)||images.has(p.image))throw Error('Duplicate map manifest panel or image');seen.add(key);images.add(p.image);
  const {region,area,file,page,object,label,width,height,image,sha256}=p;return {region,area,file,page,object,label,width,height,image,sha256};
 });
}
function visualPackPlan(routes,maps,manifest,owner){
 const refs=visualPanelReferences(routes),rows=[],seen=new Set();
 for(const p of visualPackManifest(manifest)){
  const exact=refs.filter(x=>x.region===p.region&&x.area===p.area&&x.file===p.file&&x.page===p.page&&x.object===p.object&&x.width===p.width&&x.height===p.height);
  const ref=exact.length===1?exact[0]:null;
  let status=exact.length>1?'Ambiguous reference':!ref?'No exact reviewed reference':'Ready';
  if(ref){
   if(seen.has(ref.key))throw Error('Duplicate matched reference');seen.add(ref.key);
   const existing=maps.filter(m=>m.owner===owner&&m.visualReference?.key===ref.key);
   if(existing.length){try{if(existing.length!==1||existing[0].region!==ref.region||existing[0].title!==ref.area||!validateVisualReference(existing[0]))throw Error('Invalid');status='Already imported'}catch{status='Conflicting existing import'}}
  }
  rows.push({panel:p,ref,status});
 }
 return rows;
}
async function readVisualPack(buffer,hash){
 const entries=await unzipVisualPack(buffer),raw=entries.get('manifest.json');
 if(raw.length>256*1024)throw Error('Manifest too large');
 const manifest=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)),panels=visualPackManifest(manifest),images=new Map();
 if(entries.size!==panels.length+1)throw Error('Missing or unexpected archive images');
 for(const p of panels){
  const data=entries.get(p.image);if(!data||data.length<33)throw Error('Missing PNG: '+p.image);
  const d=new DataView(data.buffer,data.byteOffset,data.byteLength);
  if(d.getUint32(0)!==0x89504e47||d.getUint32(4)!==0x0d0a1a0a||d.getUint32(8)!==13||d.getUint32(12)!==0x49484452||d.getUint32(16)!==p.width||d.getUint32(20)!==p.height)throw Error('PNG dimensions or signature differ: '+p.image);
  if(await hash(data)!==p.sha256)throw Error('Image SHA-256 mismatch: '+p.image);
  images.set(p.image,data);
 }
 return {manifest:{schemaVersion:1,panels},images};
}
function visualPackRecords(routes,maps,manifest,owner,keys,makeId,confirmed){
 if(confirmed!==true||!Array.isArray(keys)||!keys.length||new Set(keys).size!==keys.length)throw Error('Confirm exact selected map references');
 const rows=visualPackPlan(routes,maps,manifest,owner),by=new Map(rows.filter(x=>x.ref).map(x=>[x.ref.key,x])),records=[];
 for(const key of keys){
  const row=by.get(key);if(!row||row.status!=='Ready')throw Error('Batch changed or panel no longer eligible');
  const p=row.panel,ref=row.ref,m=visualPanelRecord(routes,maps.concat(records.map(x=>x.map)),{id:makeId(),owner,key,floor:ref.label,width:p.width,height:p.height,confirmed:true});
  records.push({map:m,image:p.image});
 }
 atlasCapacity(maps,records.map(x=>x.map),owner);
 return records;
}

// A square-pixel candidate is a dimension-based hint, not verified scale or geometry.
// Known oblique multi-elevation source, not a square game-tile image.
function anvilleObliquePanel(m){
 const v=validateVisualReference(m);
 return !!v&&m.region==='Unova'&&m.title==='Anville Town'&&v.routeId==='unova:anville-town'&&v.file==='Anville Town - PokeMMO Wiki.pdf'&&v.page===1&&v.object===74&&v.label==='Town overview'&&v.width===339&&v.height===344;
}

function visualGridCandidates(m,T){
 const v=validateVisualReference(m);if(!v)throw Error('Choose a privately imported original source panel');
 const out=[];
 if(anvilleObliquePanel(m))return out;
 for(let pixels=4;pixels<=64;pixels++){
  if(m.width%pixels||m.height%pixels)continue;
  const cols=m.width/pixels,rows=m.height/pixels;
  try{T.create(cols,rows)}catch{continue}
  out.push({pixels,cols,rows,tiles:cols*rows,preferred:pixels===16});
 }
 return out.sort((a,b)=>Number(b.preferred)-Number(a.preferred)||Math.abs(a.pixels-16)-Math.abs(b.pixels-16)||a.pixels-b.pixels);
}
function visualGridPreview(m,input,T){
 if(anvilleObliquePanel(m))throw Error('Anville original panel is oblique; use source-local measured alignment review instead of whole-image square tiles');
 const v=validateVisualReference(m);if(!v||m.reconstruction||m.candidateEvidence)throw Error('Choose an unmodified private visual panel');
 const cols=Number(input.cols),rows=Number(input.rows);
 T.create(cols,rows);
 const tileWidth=m.width/cols,tileHeight=m.height/rows;
 if(tileWidth<2||tileHeight<2||tileWidth>128||tileHeight>128||Math.abs(tileWidth/tileHeight-1)>.025)throw Error('Grid must represent approximately square tiles across the entire source image');
 return {key:JSON.stringify([m.id,v.key,m.width,m.height,m.tileGrid?.revision??null,cols,rows]),cols,rows,tileWidth,tileHeight,exactPixels:Number.isInteger(tileWidth)&&tileWidth===tileHeight};
}
function applyVisualGrid(m,preview,input,T){
 if(input.confirmed!==true||typeof input.revision!=='string'||!input.revision||input.revision.length>120||typeof input.note!=='string'||!input.note.trim()||input.note.length>300)throw Error('Confirm full-image grid alignment and record evidence');
 if(m.tileGrid)throw Error('Existing tile grid will not be overwritten');
 const p=visualGridPreview(m,preview,T);
 if(p.key!==preview.key)throw Error('Grid preview changed');
 return {...m,tileGrid:{...T.create(p.cols,p.rows),revision:input.revision},visualCalibration:{referenceKey:m.visualReference.key,revision:input.revision,cols:p.cols,rows:p.rows,note:input.note.trim()}};
}
function validateVisualCalibration(m,T){
 const c=m.visualCalibration;if(c===undefined)return null;
 const v=validateVisualReference(m);
 if(!v||!c||c.referenceKey!==v.key||typeof c.revision!=='string'||!c.revision||c.revision.length>120||typeof c.note!=='string'||!c.note.trim()||c.note.length>300)throw Error('Invalid visual calibration record');
 if(anvilleObliquePanel(m)){
  T.create(c.cols,c.rows);
  return {...c,current:false};
 }
 visualGridPreview({...m,tileGrid:undefined},{cols:c.cols,rows:c.rows},T);
 return {...c,current:m.tileGrid?.revision===c.revision&&m.tileGrid.cols===c.cols&&m.tileGrid.rows===c.rows};
}

// Source-image pins are not active map markers. Explicit interaction tiles remain separate.
function visualLandmarks(m,routes,T){
 const v=validateVisualReference(m);if(!v)return [];
 const route=routes.find(r=>r.id===v.routeId),panels=(route?.visualMapEvidence?.panelDetails||[]).filter(p=>route.region===m.region&&route.name===m.title&&route.visualMapEvidence.file===v.file&&p.pdfPage===v.page&&p.imageObject===v.object&&p.label===v.label&&p.width===m.width&&p.height===m.height);
 if(panels.length!==1)return [];
 const c=validateVisualCalibration(m,T),g=c?.current?T.validate(m.tileGrid):null,rows=[];
 for(const [index,p] of (panels[0].landmarks||[]).entries()){
  if(index>=1000||!p||typeof p.label!=='string'||!p.label.trim()||p.label.length>100||typeof p.kind!=='string'||!p.kind.trim()||p.kind.length>80||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.y<0||p.x>=m.width||p.y>=m.height)continue;
  const key=JSON.stringify([v.key,index,p.label,p.kind,p.x,p.y]),point={x:p.x/m.width,y:p.y/m.height},tile=g?T.cellAt(g,point):null;
  const saved=(m.markers||[]).filter(x=>x.visualLandmark?.key===key);
  const valid=saved.length===1&&visualLandmarkCurrent(m,saved[0],{key,label:p.label},T);
  rows.push({key,label:p.label,sourceKind:p.kind,point,tile,terrain:tile?g.cells[tile.row*g.cols+tile.col]:null,status:saved.length?(valid?'Interaction reviewed':'Existing marker needs review'):g?'Review actual interaction tile':'Image position only; calibrate grid',markerIndex:valid?m.markers.indexOf(saved[0]):null});
 }
 return rows;
}
function validateVisualLandmark(m,p,T){
 const z=p.visualLandmark;if(z===undefined)return null;
 const v=validateVisualReference(m);if(!v||!z||typeof z.key!=='string'||z.key.length>1600||typeof z.revision!=='string'||!z.revision||z.revision.length>120||typeof z.note!=='string'||!z.note.trim()||z.note.length>300||!['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','surf'].includes(z.terrain))throw Error('Invalid source landmark evidence');
 let k;try{k=JSON.parse(z.key)}catch{throw Error('Invalid source landmark key')}
 if(!Array.isArray(k)||k.length!==6||k[0]!==v.key||!Number.isInteger(k[1])||k[1]<0||k[1]>=1000||typeof k[2]!=='string'||!k[2].trim()||k[2].length>100||typeof k[3]!=='string'||!k[3].trim()||k[3].length>80||!Number.isFinite(k[4])||k[4]<0||k[4]>=m.width||!Number.isFinite(k[5])||k[5]<0||k[5]>=m.height||!Number.isInteger(z.col)||z.col<0||z.col>=200||!Number.isInteger(z.row)||z.row<0||z.row>=200)throw Error('Invalid source landmark position');
 return z;
}
function visualLandmarkCurrent(m,p,ref,T){
 try{const z=validateVisualLandmark(m,p,T),c=validateVisualCalibration(m,T),g=T.validate(m.tileGrid);if(!z||!c?.current||z.key!==ref.key||p.label!==ref.label||z.revision!==g.revision||z.col>=g.cols||z.row>=g.rows||g.cells[z.row*g.cols+z.col]!==z.terrain)return false;const q=T.center(g,z);return Math.abs(p.x-q.x)<1e-8&&Math.abs(p.y-q.y)<1e-8}catch{return false}
}
function applyVisualLandmark(m,routes,input,T){
 if(input.confirmed!==true||typeof input.note!=='string'||!input.note.trim()||input.note.length>300)throw Error('Confirm the actual interaction tile and record evidence');
 const c=validateVisualCalibration(m,T);if(!c?.current||input.revision!==m.tileGrid.revision)throw Error('Current source calibration required');
 const r=visualLandmarks(m,routes,T).find(x=>x.key===input.key);if(!r||!r.tile||r.status!=='Review actual interaction tile')throw Error('Source landmark changed, missing or already mapped');
 const g=T.validate(m.tileGrid),col=Number(input.col),row=Number(input.row);
 if(!Number.isInteger(col)||!Number.isInteger(row)||col<0||row<0||col>=g.cols||row>=g.rows||Math.abs(col-r.tile.col)+Math.abs(row-r.tile.row)>1)throw Error('Confirm the actual source tile or its cardinally adjacent interaction tile');
 const terrain=g.cells[row*g.cols+col];
 if(!['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','surf'].includes(terrain))throw Error('Interaction tile needs reviewed traversable terrain');
 if(!['Item','Hidden item','Trainer','NPC','Entrance','HM gate','Other','Pokémon Center','Healing station','PC','Mart','Transport','Fishing access'].includes(input.kind))throw Error('Choose a static reviewed landmark category');
 const point=T.center(g,{col,row});
 if(m.markers.some(p=>p.label===r.label&&p.kind===input.kind&&T.cellAt(g,p).col===col&&T.cellAt(g,p).row===row))throw Error('Matching marker already exists; review that marker separately');
 if(m.markers.length>=1000)throw Error('Marker limit reached');
 const p={...marker(point,input.kind,r.label),visualLandmark:{key:r.key,revision:g.revision,col,row,terrain,note:input.note.trim()}};
 validateVisualLandmark(m,p,T);
 return {...m,markers:m.markers.concat(p)};
}

// Fail closed for source-derived markers when their exact current reference cannot be established.
// Evidence is retained separately from terrain; an old note must not establish current movement.
function validatePrivateTerrainEvidence(m,T){
 const list=m.privateTerrainEvidence;if(list===undefined)return [];
 const source=m.privateCrop?.key||m.visualReference?.key;
 if(!source||!Array.isArray(list)||list.length>2000)throw Error('Invalid private terrain evidence history');
 const seen=new Set();let total=0;
 const str=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
 for(const z of list){
  if(!z||!str(z.id,120)||seen.has(z.id)||z.source!==source||typeof z.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(z.sha256)||m.privateCrop&&z.sha256!==m.privateCrop.sha256||!str(z.revision,120)||!str(z.visualLabel,200)||!T.types.includes(z.terrain)||z.terrain==='unknown'||!['Recording','Direct gameplay','Screenshot with direct movement evidence'].includes(z.method)||!str(z.reference,200)||!str(z.note,500)||!Number.isSafeInteger(z.recordedAt)||z.recordedAt<0||!Number.isInteger(z.cols)||!Number.isInteger(z.rows)||z.cols<1||z.rows<1||z.cols>200||z.rows>200||z.cols*z.rows>20000||!Array.isArray(z.indices)||z.indices.length<1||z.indices.length>100||new Set(z.indices).size!==z.indices.length||z.indices.some(i=>!Number.isInteger(i)||i<0||i>=z.cols*z.rows))throw Error('Invalid private terrain evidence record');
  seen.add(z.id);total+=z.indices.length;if(total>40000)throw Error('Private terrain evidence capacity exceeded');
 }
 return list;
}
function privateTerrainAudit(m,T){
 const list=validatePrivateTerrainEvidence(m,T),g=m.tileGrid,active=new Map(),rows=[];
 const c=g?(m.privateCrop?{current:m.privateCrop.revision===g.revision&&m.privateCrop.cols===g.cols&&m.privateCrop.rows===g.rows}:validateVisualCalibration(m,T)):null;
 if(g)T.validate(g);
 for(const z of list){
  const same=!!(g&&c?.current&&z.revision===g.revision&&z.cols===g.cols&&z.rows===g.rows);
  const matching=[],changed=[];for(const i of z.indices){if(same&&g.cells[i]===z.terrain){matching.push(i);active.set(i,z)}else changed.push(i)}
  rows.push({record:z,matching,changed,status:!same?'Grid changed':changed.length?'Terrain changed':'Matches current terrain'});
 }
 return {rows,active:[...active.keys()].sort((a,b)=>a-b),classified:g?g.cells.filter(x=>x!=='unknown').length:0,stale:rows.reduce((n,x)=>n+x.changed.length,0)};
}
const privateLandmarkKinds=['Item','Hidden item','Trainer','NPC','Entrance','HM gate','Other','Pokémon Center','Healing station','PC','Mart','Transport','Fishing access'];
const privateLandmarkTerrain=['walk','grass','long-grass','cave-floor','sand','safe-sand','shallow-water','surf'];
function validatePrivateLandmark(m,p,T){
 const z=p.privateLandmark;if(z===undefined)return null;
 const source=m.privateCrop?.key||m.visualReference?.key;
 if(!z||!source||z.source!==source||!(/^[a-f0-9]{64}$/).test(z.sha256)||m.privateCrop&&z.sha256!==m.privateCrop.sha256||typeof z.revision!=='string'||!z.revision||z.revision.length>120||typeof z.note!=='string'||!z.note.trim()||z.note.length>300||typeof z.visualKind!=='string'||!z.visualKind.trim()||z.visualKind.length>200||!Number.isInteger(z.index)||z.index<0||z.index>=10000||!privateLandmarkKinds.includes(p.kind)||!privateLandmarkTerrain.includes(z.terrain)||![z.x,z.y,z.col,z.row].every(Number.isInteger)||z.x<0||z.y<0||z.x>=m.width||z.y>=m.height||z.col<0||z.row<0||z.col>=200||z.row>=200||z.label!==p.label||z.kind!==p.kind)throw Error('Invalid private landmark review');
 return z;
}
function privateLandmarkCurrent(m,p,T){
 try{
  const z=validatePrivateLandmark(m,p,T),g=T.validate(m.tileGrid),c=m.privateCrop?{current:m.privateCrop.revision===g.revision&&m.privateCrop.cols===g.cols&&m.privateCrop.rows===g.rows}:validateVisualCalibration(m,T);
  if(!z||!c?.current||z.revision!==g.revision||z.col>=g.cols||z.row>=g.rows||g.cells[z.row*g.cols+z.col]!==z.terrain)return false;
  const q=T.center(g,z),tile=T.cellAt(g,{x:z.x/m.width,y:z.y/m.height});
  return Math.abs(q.x-p.x)<1e-8&&Math.abs(q.y-p.y)<1e-8&&Math.abs(tile.col-z.col)+Math.abs(tile.row-z.row)<=1;
 }catch{return false}
}
function visualMarkerEligible(m,p,routes,T){
 if(p?.privateLandmark&&!privateLandmarkCurrent(m,p,T))return false;
 if(!p?.visualLandmark)return true;
 if(!Array.isArray(routes)||!T)return false;
 try{
  const z=validateVisualLandmark(m,p,T),v=validateVisualReference(m),r=routes.find(r=>r.id===v.routeId);
  if(!r||r.region!==m.region||r.name!==m.title||r.visualMapEvidence?.file!==v.file)return false;
  const panels=(r.visualMapEvidence.panelDetails||[]).filter(q=>q.pdfPage===v.page&&q.imageObject===v.object&&q.label===v.label&&q.width===m.width&&q.height===m.height);
  if(panels.length!==1)return false;
  const k=JSON.parse(z.key),q=panels[0].landmarks?.[k[1]];
  if(!q||JSON.stringify([v.key,k[1],q.label,q.kind,q.x,q.y])!==z.key||!visualLandmarkCurrent(m,p,{key:z.key,label:q.label},T))return false;
  const tile=T.cellAt(m.tileGrid,{x:q.x/m.width,y:q.y/m.height});
  return Math.abs(z.col-tile.col)+Math.abs(z.row-tile.row)<=1;
 }catch{return false}
}
const atlasLimits=Object.freeze({maps:500,tiles:1000000,imageBytes:128*1024*1024});
function atlasUsage(maps,owner){
 const rows=maps.filter(m=>m.owner===owner);
 return {maps:rows.length,tiles:rows.reduce((n,m)=>n+(m.tileGrid?.cells?.length||0),0),imageBytes:rows.reduce((n,m)=>n+(m.blob?.size||0),0)};
}
function atlasCapacity(maps,updates,owner){
 if(typeof owner!=='string'||!owner||!Array.isArray(maps)||!Array.isArray(updates))throw Error('Invalid atlas capacity check');
 const before=atlasUsage(maps,owner),by=new Map(maps.map(m=>[m.id,m])),seen=new Set();
 for(const m of updates){
  if(!m?.id||m.owner!==owner||seen.has(m.id)||by.has(m.id)&&by.get(m.id).owner!==owner)throw Error('Duplicate map or profile mismatch');
  seen.add(m.id);by.set(m.id,m);
 }
 const after=atlasUsage([...by.values()],owner);
 for(const k of Object.keys(atlasLimits))if(after[k]>atlasLimits[k]&&after[k]>before[k])throw Error('Atlas storage '+k+' limit reached; remove unused maps or grids before adding more');
 return after;
}


/* Current reviewed zone only; the encounter table describes area/method, not exact tiles. */
function zoneDexProgress(map,index,idx,dex={}){
 const g=map?.tileGrid,z=Number.isInteger(index)?map?.encounterZones?.[index]:null,e=z?idx.get(z.key):null;
 if(!g||!z||!e||e.region!==map.region||z.revision!==(g.revision??null)||![z.left,z.top,z.right,z.bottom,z.accessCol,z.accessRow].every(Number.isInteger)||z.left<0||z.top<0||z.right<z.left||z.bottom<z.top||z.right>=g.cols||z.bottom>=g.rows||z.accessCol<0||z.accessRow<0||z.accessCol>=g.cols||z.accessRow>=g.rows)return null;
 const by=new Map();
 for(const x of e.rows){if(!Number.isInteger(x.speciesId)||x.speciesId<=0)continue;const d=dex[x.speciesId],old=by.get(x.speciesId)||{id:x.speciesId,name:x.name,seen:d?.seen===true||d?.ot===true,ot:d?.ot===true,obtainable:false,rows:[]};old.obtainable=old.obtainable||x.obtainable===true;old.rows.push(x.record);by.set(x.speciesId,old)}
 const species=[...by.values()].sort((a,b)=>Number(a.ot)-Number(b.ot)||Number(b.obtainable)-Number(a.obtainable)||a.name.localeCompare(b.name)),missing=species.filter(x=>x.obtainable&&!x.ot).length,review=species.filter(x=>!x.obtainable&&!x.ot).length;
 return {index,key:z.key,label:z.label,region:e.region,area:e.area,method:e.method,zone:z,species,missing,review,caught:species.filter(x=>x.ot).length,status:missing?'remaining':review||!species.length?'review':'complete'};
}
function zoneDexAtPoint(map,point,idx,dex={}){
 const g=map?.tileGrid;if(!g||!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||point.x<0||point.y<0||point.x>1||point.y>1)return [];
 const col=Math.min(g.cols-1,Math.floor(point.x*g.cols)),row=Math.min(g.rows-1,Math.floor(point.y*g.rows));
 return (map.encounterZones||[]).map((_,i)=>zoneDexProgress(map,i,idx,dex)).filter(q=>q&&(col>=q.zone.left&&col<=q.zone.right&&row>=q.zone.top&&row<=q.zone.bottom||col===q.zone.accessCol&&row===q.zone.accessRow));
}
function zoneDexVisible(q,mode){return !!q&&(mode!=='missing'||q.missing>0||q.review>0||!q.species.length)}

return {zoneDexProgress,zoneDexAtPoint,zoneDexVisible,groundMapViewport,groundTileInspect,groundLayeredMap,groundPassageWindows,groundFloorOverview,relicSupplementalReadiness,relicSupplementalEvidence,relicRecordedObjectReferences,groundMarkerCandidates,groundRecordedMarkerReview,groundTerrainReviewQueue,groundFieldSaveRun,groundPixelCalibration,groundCalibrationQueue,groundWorkspaceAssemblies,groundReviewBackupValidate,groundReviewStorageReplace,groundItinerarySave,groundItineraryValidate,groundItineraryCheckpoint,groundItineraryPrepare,groundItineraryResume,groundNavigationCompare,groundObjectiveProgressReview,groundObjectiveProgressSave,groundNavigationObjectivePreview,groundNavigationMultiPreview,groundNavigationCandidate,groundNavigationLocalPreview,groundPassageKey,groundPassageEndpointRef,groundPassagePairRecord,groundPassagePairReview,groundPassagePairSave,groundTileSingleAssembly,groundTrainerRiskReview,groundPassageReadiness,groundObjectKinds:groundObjectKinds.slice(),groundObjectSuggestions,groundObjectSuggestionReview,groundObjectRecord,groundObjectReview,groundObjectSave,groundObjectReplace,groundObjectExport,groundFieldModes,groundFieldRecord,groundFieldReview,groundFieldSave,groundFieldSaveAt,groundFieldExport,groundAssemblyReview,groundAssemblyDecisions,groundAssemblySaveDecision,groundWorkspaceRecord,groundWorkspaceValidate,groundTileMultiAssembly,groundTileAssembly,groundTileAssemblySvg,groundTileSectionReview,groundTileSectionSvg,recordedGroundOverlapDiagnostic,recordedGroundOverlapSvg,groundSurfaceReview,groundSurfaceReviewSvg,platformLatticeSensitivity,platformLatticeLegReview,platformLatticeComparison,platformLatticeCandidate,platformLatticeSvg,recordedPlatformMovement,recordedMotionScale,groundTileCalibration,groundTileDraft,groundTileDraftSvg,groundAlignmentReview,recordedOverlapReadiness,recordedGroundComparison,planeTransform,clipGroundPolygon,recordedGroundGeometry,recordedGroundSvg,recordedGeometry,recordedGeometrySvg,repairRecordedPassage,recordedPassageDetail,recordedPassageWindows,recordedPassageLink,validateReviewDecisions,removeArchivedReview,reviewDecisionStates,reviewTaskSignature,reviewDecisionRows,saveReviewDecision,reviewDecisionExport,recordedReviewQueue,recordedZoneReadiness,recordingFloorReview,decemberRecordingEvidence,atlasLimits,atlasUsage,atlasCapacity,validatePrivateTerrainEvidence,privateTerrainAudit,privateLandmarkKinds,privateLandmarkTerrain,validatePrivateLandmark,privateLandmarkCurrent,visualMarkerEligible,visualLandmarks,validateVisualLandmark,visualLandmarkCurrent,applyVisualLandmark,anvilleObliquePanel,visualGridCandidates,visualGridPreview,applyVisualGrid,validateVisualCalibration,visualPackManifest,visualPackPlan,readVisualPack,visualPackRecords,visualPanelReferences,validateVisualReference,visualPanelRecord,visualCoverage,expansionPlotReview,applyExpansionPlots,expansionZoneReview,applyExpansionZones,expansionPathReview,applyExpansionPath,expansionConnectionReview,applyExpansionConnections,expansionAnnotationReview,applyExpansionAnnotations,reconstructionExpansion,reconstructionAlignments,reconstructionSourceRank,reconstructionPatch,reconstructionInventory,reconstructionInventoryText,reconstructionReview,reconstructionCaptureWindows,reconstructionReviewText,objectiveSelection,toggleObjective,selectedObjectives,atlasPage,markerPage,riskOverlayRuns,terrainOverlayRuns,screenshotLink,screenshotLinkAudit,gameplayMovementEpisodes,gameplayPuzzleObservations,nextStoryCaptureRows,nextStoryCaptureText,candidateReadiness,candidateReadinessText,candidateObjective,candidateObjectiveValid,candidateSurface,candidateRecipe,candidateRecord,validateCandidateMap,candidateSurfaces,gameplayLocalGrids,gameplayLandmarkSequences,gameplayFloorGaps,gameplayEvidenceArchive,gameplaySections,gameplaySectionPath,gameplayFieldRequirements,gameplayReviewTargets,gameplayReviewText,ownerReceiptNote,ownerCaptureRows,ownerCaptureStatus,ownerCaptureText,ownerStatuses:ownerStatuses.slice(),captureQueue,captureInstructions,captureText,landmarkRequests,sectionImageComposite,videoMarker,validateReconstruction,reconstructionRecord,audit,huntReference,encounterCoverage,services,nearestService,kinds,point,marker,path,report,samples,sightingMarker,createImageTileSighting,createUnifiedTileSighting,dashboardSightings,markerStatus,destinations,encounterIndex,encounterZone,huntZones};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Atlas;
