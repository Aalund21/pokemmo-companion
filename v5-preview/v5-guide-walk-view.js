/* Render one visit at a time, preserving repeated visits to the same floor. */
const V5GuideWalkView=({T,R,esc,image})=>function render(plan,maps,index=0,now=Date.now()){
 const {result,pin,source,facing}=plan;
 if(!pin)return null;
 const cursor=result?R.routeVisitCursor(result,maps,T,index,now):null;
 if(result&&!cursor)return null;
 const visit=cursor?.current,final=!visit||cursor.index===cursor.total-1;
 const m=maps.find(x=>x.id===(visit?.mapId??pin.mapId));
 if(!m)return null;
 const pixel=p=>{const q=T.center(m.tileGrid,p);return [q.x*m.width,q.y*m.height]};
 const path=visit?.points.length>1?visit.points.map(p=>pixel(p).join(',')).join(' '):'';
 const [x,y]=pixel(final?pin:visit.points.at(-1));
 const radius=Math.max(2,Math.min(m.width/m.tileGrid.cols,m.height/m.tileGrid.rows)*.32);
 const line=path?['#183136','#85f7cc'].map((color,i)=>'<polyline points="'+path+'" fill="none" stroke="'+color+'" stroke-width="'+(i?4:7)+'" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>').join(''):'';
 const label=m.title+(m.floor?' · '+m.floor:'');
 const svg='<svg role="img" aria-label="'+esc(label+' · '+(final?'Next checkpoint':visit.departure.kind))+'" viewBox="0 0 '+m.width+' '+m.height+'"><image width="'+m.width+'" height="'+m.height+'" href="'+esc(image(m))+'"/>'+line+'<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="#ffe288" stroke="#112333" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
 const control=cursor?.total>1?'<select aria-label="Walking route segment" data-guide-segment>'+cursor.visits.map((v,i)=>
  '<option value="'+i+'"'+(i===cursor.index?' selected':'')+'>'+esc((i+1)+' / '+cursor.total+' · '+v.area+(v.floor?' · '+v.floor:'')+(v.departure?' → '+v.departure.kind:''))+'</option>').join('')+'</select>':'';
 const info=!result?'Exact checkpoint marked, walking path not verified':source==='manual'?'Reviewed path from your recorded tile':'Reviewed path from the last completed step';
 const action=final?(facing?' · Face '+facing+' to interact':''):' · '+visit.departure.kind;
 return {note:label+' · '+info+action,markup:control?'<div class="guide-walk">'+control+svg+'</div>':svg};
};
if(typeof module==='object'&&module.exports)module.exports=V5GuideWalkView;
