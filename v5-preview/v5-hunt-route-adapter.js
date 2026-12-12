/* Private, trusted-service adapter. No game access, automatic movement, or public
 * export of private map IDs, positions, route geometry, or timing receipts. */
(function(root,factory){
 const a=factory(typeof module==='object'&&module.exports?require('./v5-route-alternatives.js'):root.V5RouteAlternatives,typeof module==='object'&&module.exports?require('./v5-tile-path.js'):root.V5TilePath,typeof module==='object'&&module.exports?require('./v5-hunt-personal-sync.js'):root.V5HuntPersonalSync,typeof module==='object'&&module.exports?require('./v5-hunt-scope.js'):root.V5HuntScope);
 if(typeof module==='object'&&module.exports)module.exports=a;else root.V5HuntRouteAdapter=a;
})(globalThis,function(A,T,P,S){
'use strict';
const token=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,120}$/.test(v);
const fresh=(t,now)=>Number.isSafeInteger(t)&&t>0&&t<=now&&now-t<=120000;
const point=(m,p)=>m&&Number.isSafeInteger(p?.col)&&Number.isSafeInteger(p?.row)&&p.col>=0&&p.row>=0&&p.col<m.tileGrid.cols&&p.row<m.tileGrid.rows;
function plan(profile,hunt,personal,access,snapshot,bindings,timings,now=Date.now(),bufferSeconds=60){
 const empty=status=>({status,available:[],locked:[],untimed:[],tooLate:[],recommendations:[],bounded:true});
 if(!token(profile?.id)||!token(profile.progressRevision)||!token(hunt?.id)||hunt.reviewStatus!=='accepted'||hunt.windowVerified!==true||hunt.scopeVerified!==true||!token(hunt.scopeVersion)||!['shared','channel-specific'].includes(hunt.scope)||hunt.status!=='independently-reported'||!fresh(hunt.lastAt,now)||!Number.isSafeInteger(hunt.firstSeenAt)||hunt.firstSeenAt<=0||hunt.firstSeenAt>hunt.lastAt||!Number.isSafeInteger(hunt.activeUntil)||hunt.activeUntil<=now||hunt.endedAt!=null)return empty('Hunt inactive or not independently confirmed');
 if(!personal||personal.profileId!==profile.id||personal.progressRevision!==profile.progressRevision||personal.huntId!==hunt.id||personal.scope!==hunt.scope||personal.scopeVersion!==hunt.scopeVersion||!fresh(personal.checkedAt,now)||personal.checkedAt<hunt.lastAt||personal.waitForNext||personal.needsReview||!['remaining','not-recorded'].includes(personal.state))return empty('Personal opportunity unavailable or needs review');
 if(!snapshot||snapshot.profileId!==profile.id||snapshot.progressRevision!==profile.progressRevision||snapshot.reviewStatus!=='accepted'||!token(snapshot.revision)||!fresh(snapshot.checkedAt,now)||snapshot.checkedAt<hunt.lastAt||snapshot.context?.strict!==true||!Array.isArray(snapshot.maps)||!Array.isArray(snapshot.links)||!Array.isArray(bindings)||!Array.isArray(timings)||!Number.isSafeInteger(bufferSeconds)||bufferSeconds<0||bufferSeconds>600)return empty('Current reviewed character routing snapshot required');
 const maps=snapshot.maps,by=new Map(maps.map(m=>[m.id,m]));
 if(by.size!==maps.length)return empty('Conflicting map identities');
 const origin=snapshot.position,source=by.get(origin?.mapId);
 if(!source||origin.revision!==source.tileGrid?.revision||!point(source,origin)||!Number.isInteger(origin.channel)||origin.channel<1||origin.channel>999||!fresh(origin.checkedAt,now))return empty('Current reviewed starting tile required');
 // Channel changes are never assumed or silently included in a travel ETA.
 const destination=hunt.scope==='shared'?{...hunt.location,channel:origin.channel}:hunt.location;
 if(!destination||destination.channel!==origin.channel)return empty('Review a channel change before routing');
 if(!access||access.profileId!==profile.id||access.progressRevision!==profile.progressRevision||access.huntId!==hunt.id||access.scopeVersion!==hunt.scopeVersion||access.scope!==hunt.scope||access.reviewStatus!=='accepted'||access.opportunityAvailable!==true||!fresh(access.checkedAt,now)||access.checkedAt<hunt.lastAt||!S.sameLocation(access.location,destination,'channel-specific'))return empty('Exact destination access needs review');
 const matches=bindings.filter(b=>b?.reviewStatus==='accepted'&&b.profileId===profile.id&&b.snapshotRevision===snapshot.revision&&b.region===destination.region&&b.areaId===destination.areaId&&b.gridId===destination.gridId&&b.gridRevision===destination.revision&&b.floor===destination.floor);
 if(matches.length!==1)return empty('Canonical destination alignment missing or ambiguous');
 const b=matches[0],target=by.get(b.mapId),to={mapId:b.mapId,col:destination.col-b.offsetCol,row:destination.row-b.offsetRow};
 if(!target||target.region!==destination.region||target.tileGrid?.revision!==b.localRevision||!Number.isSafeInteger(b.offsetCol)||!Number.isSafeInteger(b.offsetRow)||!point(target,to))return empty('Destination grid alignment is obsolete or invalid');
 let found;
 try{found=A.crossMaps(maps,snapshot.links,{mapId:origin.mapId,col:origin.col,row:origin.row},to,T,snapshot.context,snapshot.settings||{},now)}catch{return empty('Route geometry needs review')}
 const locked=found.locked.map(r=>({pathKey:r.id,missing:r.missing,steps:r.steps,crossings:r.crossings}));
 const available=[],untimed=[],tooLate=[],reviews=[];
 for(const r of found.available){
  const path={pathKey:r.id,steps:r.steps,crossings:r.crossings};
  const hits=timings.filter(t=>t?.pathKey===r.id&&t.profileId===profile.id&&t.snapshotRevision===snapshot.revision&&t.progressRevision===profile.progressRevision&&t.huntId===hunt.id&&t.reviewStatus==='accepted'&&fresh(t.checkedAt,now)&&t.checkedAt>=Math.max(hunt.lastAt,origin.checkedAt)&&S.sameLocation(t.destination,destination,'channel-specific')&&token(t.routeId)&&Number.isSafeInteger(t.travelSeconds)&&t.travelSeconds>=0&&t.travelSeconds<=86400);
  if(hits.length!==1||timings.filter(t=>t?.routeId===hits[0].routeId).length!==1){untimed.push({...path,reason:'Reviewed travel-time estimate missing or ambiguous'});continue}
  const t=hits[0];
  if(now+(t.travelSeconds+bufferSeconds)*1000>=hunt.activeUntil){tooLate.push({...path,travelSeconds:t.travelSeconds,reason:'Estimated arrival plus safety margin reaches or exceeds expiry'});continue}
  if(access.available!==true){untimed.push({...path,reason:'Destination availability not confirmed'});continue}
  available.push({...path,routeId:t.routeId,travelSeconds:t.travelSeconds});
  reviews.push({routeId:t.routeId,profileId:profile.id,progressRevision:profile.progressRevision,huntId:hunt.id,scopeVersion:hunt.scopeVersion,scope:hunt.scope,destination,reviewStatus:'accepted',pathVerified:true,accessible:true,checkedAt:t.checkedAt,travelSeconds:t.travelSeconds});
 }
 const recommendations=P.routeCandidates(profile,hunt,personal,access,reviews,now,bufferSeconds);
 return {status:recommendations.length?'Verified optional routes':locked.length&&!found.available.length?'Discovered routes require additional access':found.available.length?'Routes found; timing or access needs review':'No confirmed route found; coverage may be incomplete',available,locked,untimed,tooLate,recommendations,bounded:true,searches:found.searches};
}
return {plan};
});
