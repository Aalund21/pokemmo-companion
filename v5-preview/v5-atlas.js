/* Private atlas mathematics and manual report parser. */
const V5Atlas=(function atlas(){
 const kinds=['Alpha','Swarm','Item','Hidden item','Trainer','NPC','Berry','Entrance','HM gate','Encounter','Other','Phenomenon','Legendary'];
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
function markerStatus(p,records,now=Date.now()){
 if(['Item','Hidden item'].includes(p.kind)&&p.collected===true)return 'Collected';
 if(!p.sightingId)return ['Alpha','Swarm','Phenomenon','Legendary'].includes(p.kind)?'Unlinked observation':'Static marker';
 const s=records.find(x=>x.id===p.sightingId);
 if(!s||s.kind!==p.kind||s.species!==p.label)return 'Sighting unavailable';
 if(s.caught)return 'Caught';
 if(Number.isFinite(s.ends)&&s.ends>0)return s.ends<=now?'Expired':'Reported active';
 return 'Expiry unknown';
}
function destinations(maps,records,{query='',kind='',region='',activeOnly=false,now=Date.now()}={}){
 const norm=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().trim();
 const q=norm(query),rows=[];
 for(const m of maps){if(region&&m.region!==region)continue;for(let i=0;i<m.markers.length;i++){const p=m.markers[i];if(kind&&p.kind!==kind)continue;const status=markerStatus(p,records,now);if(activeOnly&&status!=='Reported active')continue;if(q&&!norm([p.label,p.kind,m.title,m.floor,m.region].join(' ')).includes(q))continue;
 const s=p.sightingId?records.find(x=>x.id===p.sightingId):null;rows.push({mapId:m.id,index:i,label:p.label,kind:p.kind,region:m.region,title:m.title,floor:m.floor,x:p.x,y:p.y,status,ends:s?.ends>0?s.ends:null,routeAllowed:!['Caught','Expired','Sighting unavailable','Collected'].includes(status),hasGrid:!!m.tileGrid});
 }}
 return rows.sort((a,b)=>a.region.localeCompare(b.region)||a.title.localeCompare(b.title)||a.label.localeCompare(b.label)||a.index-b.index);
}
 return {kinds,point,marker,path,report,samples,sightingMarker,markerStatus,destinations};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Atlas;
