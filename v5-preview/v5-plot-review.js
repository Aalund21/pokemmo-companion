/* Confirmed, individual farm plot observations. No inferred plant growth or moisture. */
const V5PlotReview=(function(){
'use strict';
const stages=['Unknown','Empty','Planted','Growing','Mature','Withered'],moistures=['Unknown','Dry','Moist','Wet','Flooded'];
const str=(x,n)=>{let s=String(x??'').trim();if(!s||s.length>n)throw Error('Missing or invalid plot reference');return s};
const norm=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
function plot(input){return {id:str(input.id,100),region:str(input.region,80),location:str(input.location,120),patch:str(input.patch,100),position:str(input.position,80)}}
function addPlot(plots,input){const p=plot(input);if(plots.length>=1000)throw Error('Plot limit reached');if(plots.some(x=>x.id===p.id||JSON.stringify([x.region,x.location,x.patch,x.position].map(norm))===JSON.stringify([p.region,p.location,p.patch,p.position].map(norm))))throw Error('Plot already registered');return [...plots,p]}
function observation(input,plots,now=Date.now()){
 const plotId=str(input.plotId,100),session=str(input.session,80),event=str(input.event,80),at=Number(input.at),stage=input.stage,moisture=input.moisture,berry=String(input.berry??'').trim(),cycle=str(input.cycle,80);
 if(!plots.some(p=>p.id===plotId)||!stages.includes(stage)||!moistures.includes(moisture)||!Number.isFinite(at)||at<=0||at>now||berry.length>100||input.confirmed!==true)throw Error('Confirm the plot, observation time and observed state');
 if(['Planted','Growing','Mature'].includes(stage)&&!berry)throw Error('Enter berry identity or Unknown');
 return {plotId,session,event,cycle,at,stage,moisture,berry:stage==='Empty'?'':berry,method:'Manual review'};
}
function append(rows,r){if(rows.length>=5000)throw Error('Observation limit reached');if(rows.some(x=>x.plotId===r.plotId&&x.session===r.session&&x.event===r.event))throw Error('This plot observation was already recorded');return [...rows,r]}
function harvestKey(r){return JSON.stringify([r.session,r.event])}
function linkHarvest(links,input,plots,observations,harvests){
 const plotId=str(input.plotId,100),cycle=str(input.cycle,80),key=str(input.harvestKey,200),p=plots.find(x=>x.id===plotId),h=harvests.find(x=>harvestKey(x)===key);
 if(!p||!h||norm(p.region)!==norm(h.region)||norm(p.location)!==norm(h.location)||input.confirmed!==true)throw Error('Confirm a matching plot and harvest notification at the same location');
 const o=observations.filter(x=>x.plotId===plotId&&x.cycle===cycle&&x.at<=h.at&&['Planted','Growing','Mature'].includes(x.stage)&&norm(x.berry)===norm(h.berry));
 if(!o.length)throw Error('Record this berry and planting cycle before linking its harvest');
 if(links.some(x=>x.harvestKey===key||x.plotId===plotId&&x.cycle===cycle))throw Error('Harvest or plot cycle already linked');
 return [...links,{plotId,cycle,harvestKey:key}];
}
function summary(plots,observations,links,harvests){
 const latest=new Map();for(const x of observations){const old=latest.get(x.plotId);if(!old||x.at>=old.at)latest.set(x.plotId,x)}
 const counts=Object.fromEntries(stages.map(x=>[x,0])),by=new Map(),valid=[];
 for(const p of plots)counts[latest.get(p.id)?.stage||'Unknown']++;
 for(const l of links){const p=plots.find(x=>x.id===l.plotId),h=harvests.find(x=>harvestKey(x)===l.harvestKey);if(!p||!h)continue;const evidence=observations.some(x=>x.plotId===p.id&&x.cycle===l.cycle&&x.at<=h.at&&['Planted','Growing','Mature'].includes(x.stage)&&norm(x.berry)===norm(h.berry));if(!evidence||norm(p.region)!==norm(h.region)||norm(p.location)!==norm(h.location))continue;const key=norm(h.berry),r=by.get(key)||{berry:h.berry,cycles:0,total:0,min:h.quantity,max:h.quantity};r.cycles++;r.total+=h.quantity;r.min=Math.min(r.min,h.quantity);r.max=Math.max(r.max,h.quantity);by.set(key,r);valid.push(l)}
 return {counts,latest,linked:valid.length,unresolved:links.length-valid.length,yields:[...by.values()].map(r=>({...r,average:r.total/r.cycles}))};
}
function measured(plots,observations,links,harvests,{region='',location='',berry=''}={}){
 const selected=plots.filter(p=>(!region||norm(p.region)===norm(region))&&(!location||norm(p.location)===norm(location)));
 const scoped=new Set(selected.map(p=>p.id)),s=summary(selected,observations.filter(o=>scoped.has(o.plotId)),links.filter(l=>scoped.has(l.plotId)),harvests);
 return s.yields.filter(x=>!berry||norm(x.berry)===norm(berry)).map(x=>({...x,region,location,averageRounded:Math.floor(x.average*100+1e-9)/100}));
}
function cycleKey(x){return JSON.stringify([x.plotId,x.cycle])}
function recordLoss(input,plots,observations,links,losses=[],now=Date.now()){
 const plotId=str(input.plotId,100),cycle=str(input.cycle,80),at=Number(input.at),reason=str(input.reason,200),key=cycleKey({plotId,cycle});
 if(input.confirmed!==true||!plots.some(p=>p.id===plotId)||!Number.isFinite(at)||at<=0||at>now||links.some(l=>cycleKey(l)===key)||losses.some(l=>cycleKey(l)===key)||losses.length>=5000)throw Error('Confirm a distinct unclosed planting cycle and actual loss time');
 const evidence=observations.filter(o=>cycleKey(o)===key&&o.at<=at&&['Planted','Growing','Mature'].includes(o.stage)&&o.berry&&norm(o.berry)!=='unknown'),berries=new Set(evidence.map(o=>norm(o.berry)));
 if(berries.size!==1)throw Error('A known, unambiguous planted berry is required before recording loss');
 return [...losses,{plotId,cycle,at,berry:evidence[0].berry,reason}];
}
function outcomes(plots,observations,links,harvests,losses=[],{region='',location='',berry=''}={}){
 const scoped=new Map(plots.filter(p=>(!region||norm(p.region)===norm(region))&&(!location||norm(p.location)===norm(location))).map(p=>[p.id,p])),cycles=new Map(),by=new Map(),harvestBy=new Map(harvests.map(h=>[harvestKey(h),h]));
 for(const o of observations){if(!scoped.has(o.plotId)||!['Planted','Growing','Mature'].includes(o.stage)||!o.berry||norm(o.berry)==='unknown')continue;const k=cycleKey(o),c=cycles.get(k)||{plotId:o.plotId,cycle:o.cycle,berries:new Map(),first:o.at};c.berries.set(norm(o.berry),o.berry);c.first=Math.min(c.first,o.at);cycles.set(k,c)}
 const linksBy=new Map(),lossBy=new Map(),used=new Map();
 for(const l of links){const k=cycleKey(l);if(!linksBy.has(k))linksBy.set(k,[]);linksBy.get(k).push(l);used.set(l.harvestKey,(used.get(l.harvestKey)||0)+1)}
 for(const l of losses){const k=cycleKey(l);if(!lossBy.has(k))lossBy.set(k,[]);lossBy.get(k).push(l)}
 let ambiguous=0;const closedCycles=[];
 for(const [k,c] of cycles){if(c.berries.size!==1){ambiguous++;continue}const [name,label]=[...c.berries][0];if(berry&&norm(berry)!==name)continue;const r=by.get(name)||{berry:label,observedCycles:0,successes:0,losses:0,unresolved:0,total:0,min:null,max:null};r.observedCycles++;
 const ls=linksBy.get(k)||[],fs=lossBy.get(k)||[],p=scoped.get(c.plotId);let quantity=null,closedAt=null;
 if(ls.length===1&&!fs.length&&used.get(ls[0].harvestKey)===1){const h=harvestBy.get(ls[0].harvestKey);if(h&&norm(h.berry)===name&&norm(h.region)===norm(p.region)&&norm(h.location)===norm(p.location)&&h.at>=c.first&&Number.isSafeInteger(h.quantity)&&h.quantity>0){quantity=h.quantity;closedAt=h.at;r.successes++}}
 else if(fs.length===1&&!ls.length&&norm(fs[0].berry)===name&&fs[0].at>=c.first){quantity=0;closedAt=fs[0].at;r.losses++}
 if(quantity===null)r.unresolved++;else{closedCycles.push({plotId:c.plotId,cycle:c.cycle,berry:label,region:p.region,location:p.location,quantity,closedAt,first:c.first});r.total+=quantity;r.min=r.min===null?quantity:Math.min(r.min,quantity);r.max=r.max===null?quantity:Math.max(r.max,quantity)}
 by.set(name,r)}
 return {ambiguous,closedCycles,rows:[...by.values()].map(r=>{const closed=r.successes+r.losses;return {...r,cycles:closed,average:closed?r.total/closed:null,lossRate:closed?r.losses/closed:null,region,location,sample:'closed outcomes'}})};
}
function careEvent(input,plots,observations,events=[],now=Date.now()){
 const plotId=str(input.plotId,100),cycle=str(input.cycle,80),at=Number(input.at),kind=input.kind,session=str(input.session,80),event=str(input.event,80),key=cycleKey({plotId,cycle});
 if(input.confirmed!==true||!plots.some(p=>p.id===plotId)||!['Plant','Water'].includes(kind)||!Number.isFinite(at)||at<=0||at>now||events.length>=10000)throw Error('Confirm actual planting or watering time');
 if(!observations.some(o=>cycleKey(o)===key&&['Planted','Growing','Mature'].includes(o.stage)))throw Error('Register an observation of this cycle first');
 if(events.some(e=>e.plotId===plotId&&e.session===session&&e.event===event||cycleKey(e)===key&&(e.at===at||kind==='Plant'&&e.kind==='Plant')))throw Error('Duplicate care event or planting time');
 return [...events,{plotId,cycle,at,kind,session,event}];
}
function careAnalysis(plots,observations,links,harvests,losses,events,complete=[],filter={}){
 const closed=outcomes(plots,observations,links,harvests,losses,filter).closedCycles,by=new Map(),groups=new Map(),excluded={incomplete:0,invalid:0};
 for(const e of events){const k=cycleKey(e);if(!by.has(k))by.set(k,[]);by.get(k).push(e)}
 const completed=new Set(complete.map(cycleKey)),details=[];
 for(const c of closed){
 const k=cycleKey(c);
 if(!completed.has(k)){excluded.incomplete++;continue}
 const rows=(by.get(k)||[]).slice().sort((a,b)=>a.at-b.at),plants=rows.filter(x=>x.kind==='Plant');
 if(plants.length!==1||rows[0]!==plants[0]||plants[0].at>c.first||plants[0].at>=c.closedAt||rows.some((e,i)=>e.at>c.closedAt||i>0&&(e.kind!=='Water'||e.at<=rows[i-1].at))){excluded.invalid++;continue}
 const water=rows.slice(1),times=[plants[0].at,...water.map(x=>x.at),c.closedAt],gaps=times.slice(1).map((t,i)=>(t-times[i])/3600000),maxGap=Math.max(...gaps);
 const row={...c,waterings:water.length,elapsedHours:(c.closedAt-plants[0].at)/3600000,maxGap};
 details.push(row);
 // Group by exact berry and six-hour maximum observed gap bands. Not causal or a recommended threshold.
 const low=Math.floor(maxGap/6)*6,key=JSON.stringify([norm(c.berry),low]),r=groups.get(key)||{berry:c.berry,low,high:low+6,cycles:0,losses:0,total:0,waterings:0};
 r.cycles++;r.losses+=Number(c.quantity===0);r.total+=c.quantity;r.waterings+=water.length;groups.set(key,r)
 }
 return {details,excluded,groups:[...groups.values()].map(r=>({...r,meanYield:r.total/r.cycles,lossRate:r.losses/r.cycles,meanWaterings:r.waterings/r.cycles})).sort((a,b)=>a.berry.localeCompare(b.berry)||a.low-b.low)};
}
function applyYield(crop,stat,mode='average'){
 if(!stat||!Number.isSafeInteger(stat.cycles)||stat.cycles<1||!['average','minimum','maximum'].includes(mode)||typeof stat.berry!=='string'||!stat.berry.trim())throw Error('Choose a measured yield');
 if(crop.name&&norm(crop.name)!==norm(stat.berry))throw Error('Crop name must match the measured berry');
 const value=mode==='average'?Math.floor(stat.average*100+1e-9)/100:mode==='minimum'?stat.min:stat.max;
 if(!Number.isFinite(value)||value<0||value>100)throw Error('Measured yield is outside planner range');
 const plots=Number(crop.plots??10),extract=Number(crop.extract??0);if(!Number.isSafeInteger(plots)||plots<1||!Number.isSafeInteger(extract)||extract<0)throw Error('Invalid plot or extraction quantity');
 const maximum=Math.floor(plots*value+1e-9);
 if(extract>maximum)throw Error('Reduce reserved extraction to '+maximum+' berries or less before applying this yield');
 return {...crop,berryYield:value,yieldEvidence:{berry:stat.berry,cycles:stat.cycles,mode,sample:stat.sample||'successful harvests',region:stat.region||'',location:stat.location||'',value}};
}
function mapPlot(m,input,plots,maps=[]){
 const p=plots.find(x=>x.id===input.plotId),g=m.tileGrid;
 if(!p||!g||p.region!==m.region||input.confirmed!==true)throw Error('Confirm the registered plot on a map in its region');
 const coords=['col','row','accessCol','accessRow'].map(k=>Number(input[k]));
 if(coords.some((v,i)=>!Number.isInteger(v)||v<0||v>=(i%2?g.rows:g.cols)))throw Error('Coordinates outside map');
 const [col,row,accessCol,accessRow]=coords;
 if(Math.abs(col-accessCol)+Math.abs(row-accessRow)!==1)throw Error('Confirm an adjacent interaction tile');
 if(maps.some(x=>x.id!==m.id&&(x.plotLinks||[]).some(l=>l.plotId===p.id&&l.revision===(x.tileGrid?.revision??null)&&x.tileGrid)))throw Error('Plot already linked on another current map; remove that link first');
 const links=(m.plotLinks||[]).filter(l=>l.plotId!==p.id);
 if(links.some(l=>l.revision===(g.revision??null)&&l.col===col&&l.row===row))throw Error('Another plot occupies this tile');
 if(links.some(l=>l.revision===(g.revision??null)&&(l.col===accessCol&&l.row===accessRow||l.accessCol===col&&l.accessRow===row)))throw Error('Interaction tile conflicts with another planting position');
 return [...links,{plotId:p.id,col,row,accessCol,accessRow,revision:g.revision??null}];
}
function mappedPlots(maps,plots,observations=[]){
 const by=new Map(plots.map(p=>[p.id,p])),latest=new Map(),rows=[];
 for(const o of observations){if(!latest.has(o.plotId)||latest.get(o.plotId).at<=o.at)latest.set(o.plotId,o)}
 for(const m of maps){const g=m.tileGrid;if(!g)continue;for(const l of m.plotLinks||[]){const p=by.get(l.plotId);if(!p||p.region!==m.region||l.revision!==(g.revision??null))continue;if([l.col,l.row,l.accessCol,l.accessRow].some((v,i)=>!Number.isInteger(v)||v<0||v>=(i%2?g.rows:g.cols))||Math.abs(l.col-l.accessCol)+Math.abs(l.row-l.accessRow)!==1)continue;
 const o=latest.get(p.id);rows.push({id:p.id,label:p.location+' · '+p.patch+' / '+p.position,region:p.region,stage:o?.stage||'Unknown',moisture:o?.moisture||'Unknown',observedAt:o?.at??null,plot:{col:l.col,row:l.row},point:{mapId:m.id,col:l.accessCol,row:l.accessRow},required:true})}}
 const counts=new Map();for(const r of rows)counts.set(r.id,(counts.get(r.id)||0)+1);return rows.filter(r=>counts.get(r.id)===1);
}
function visitEstimate(result,stepSeconds,actionSeconds){
 const step=Number(stepSeconds),action=Number(actionSeconds);if(!Number.isFinite(step)||step<=0||step>600||!Number.isFinite(action)||action<0||action>600)throw Error('Invalid movement or interaction time');
 const moves=Math.max(0,result.steps.length-1),visits=result.completed;
 return {moves,visits,seconds:moves*step+visits*action,complete:result.status==='Connected'&&visits===result.total};
}
function patchPlots(plots,input,idFactory){
 const region=str(input.region,80),location=str(input.location,120),patch=str(input.patch,100),rows=Number(input.rows),columns=Number(input.columns);
 if(input.confirmed!==true||!Number.isInteger(rows)||rows<1||rows>20||!Number.isInteger(columns)||columns<1||columns>50||rows*columns>200)throw Error('Confirm a layout of up to 200 plots');
 let next=plots.slice(),added=0;
 for(let r=1;r<=rows;r++)for(let c=1;c<=columns;c++){const position='Row '+r+' / Plot '+c;
 const existing=next.find(p=>JSON.stringify([p.region,p.location,p.patch,p.position].map(norm))===JSON.stringify([region,location,patch,position].map(norm)));
 if(existing)continue;
 next=addPlot(next,{id:idFactory(),region,location,patch,position});added++}
 return {plots:next,added,existing:rows*columns-added};
}
// Mistralton owner-recorded sweep, 2026-11-30. Relative bed names, not calibrated map coordinates.
const mistraltonBeds=['Northwest','Northeast','Middle west','Middle east','Southwest','Southeast'];
function mistraltonPreset(plots,confirmed,idFactory){
 if(confirmed!==true)throw Error('Confirm the six-bed layout before registering');
 let next=plots.slice(),added=0;for(const patch of mistraltonBeds){const r=patchPlots(next,{region:'Unova',location:'Mistralton City',patch,rows:2,columns:6,confirmed:true},idFactory);next=r.plots;added+=r.added}return {plots:next,added,existing:72-added};
}
function mistraltonOrder(){
 const result=[];for(let pair=0;pair<3;pair++){
 const west=mistraltonBeds[pair*2],east=mistraltonBeds[pair*2+1];
 for(const patch of [west,east])for(let col=1;col<=6;col++)result.push({patch,position:'Row 1 / Plot '+col,row:1,col,travel:'East',face:'South'});
 for(const patch of [east,west])for(let col=6;col>=1;col--)result.push({patch,position:'Row 2 / Plot '+col,row:2,col,travel:'West',face:'North'});
 }return result;
}
function mistraltonTargets(targets,plots){
 const by=new Map(plots.map(p=>[p.id,p])),rank=new Map(mistraltonOrder().map((p,i)=>[JSON.stringify([norm(p.patch),norm(p.position)]),i]));
 const seen=new Set();return targets.map(t=>{const p=by.get(t.id),key=p&&JSON.stringify([norm(p.patch),norm(p.position)]);if(!p||norm(p.region)!=='unova'||norm(p.location)!==norm('Mistralton City')||!rank.has(key)||seen.has(key))throw Error('Use only distinct mapped Mistralton preset plots for the recorded sweep');seen.add(key);return {target:t,rank:rank.get(key)}}).sort((a,b)=>a.rank-b.rank).map(x=>x.target);
}
function patchRows(plots,region){
 const groups=new Map();
 for(const p of plots){if(p.region!==region)continue;const m=/^Row ([1-9]\d*) \/ Plot ([1-9]\d*)$/.exec(p.position);if(!m)continue;const row=Number(m[1]),column=Number(m[2]),key=JSON.stringify([p.region,p.location,p.patch,row]);const g=groups.get(key)||{key,label:p.location+' · '+p.patch+' · Row '+row,plots:[]};g.plots.push({plotId:p.id,column});groups.set(key,g)}
 return [...groups.values()].map(g=>({...g,plots:g.plots.sort((a,b)=>a.column-b.column)})).filter(g=>g.plots.length<=50&&g.plots.every((p,i)=>p.column===i+1));
}
function mapPlotRow(m,input,plots,maps=[]){
 const row=patchRows(plots,m.region).find(r=>r.key===input.key);
 const col=Number(input.col),r=Number(input.row),d={east:[1,0],west:[-1,0],north:[0,-1],south:[0,1]},along=d[input.along],side=d[input.side],spacing=Number(input.spacing);
 if(!row||!along||!side||along[0]*side[0]+along[1]*side[1]!==0||!Number.isInteger(col)||!Number.isInteger(r)||!Number.isInteger(spacing)||spacing<1||spacing>10||input.confirmed!==true)throw Error('Confirm a row origin, spacing and perpendicular interaction direction');
 const ids=new Set(row.plots.map(p=>p.plotId));let next={...m,plotLinks:(m.plotLinks||[]).filter(l=>!ids.has(l.plotId))};
 for(const p of row.plots){const x=col+(p.column-1)*along[0]*spacing,y=r+(p.column-1)*along[1]*spacing;
 next={...next,plotLinks:mapPlot(next,{plotId:p.plotId,col:x,row:y,accessCol:x+side[0],accessRow:y+side[1],confirmed:true},plots,maps)}}
 return next.plotLinks;
}
function compactBeds(plots,region){
 const groups=new Map();
 for(const r of patchRows(plots,region)){const parts=JSON.parse(r.key),row=parts.pop(),key=JSON.stringify(parts),g=groups.get(key)||{key,label:parts[1]+' · '+parts[2],rows:[]};g.rows.push({...r,row});groups.set(key,g)}
 return [...groups.values()].filter(g=>g.rows.length===2&&g.rows.every(r=>r.plots.length===6)&&g.rows.some(r=>r.row===1)&&g.rows.some(r=>r.row===2)).map(g=>({...g,rows:g.rows.sort((a,b)=>a.row-b.row)}));
}
function mapCompactBed(m,input,plots,maps=[]){
 const bed=compactBeds(plots,m.region).find(b=>b.key===input.key),dirs={east:[1,0],west:[-1,0],north:[0,-1],south:[0,1]},along=dirs[input.along],across=dirs[input.across],col=Number(input.col),row=Number(input.row),spacing=Number(input.spacing),rowSpacing=Number(input.rowSpacing);
 if(!bed||!along||!across||along[0]*across[0]+along[1]*across[1]!==0||!Number.isInteger(col)||!Number.isInteger(row)||!Number.isInteger(spacing)||spacing<1||spacing>10||!Number.isInteger(rowSpacing)||rowSpacing<1||rowSpacing>10||input.confirmed!==true)throw Error('Confirm the compact bed origin, perpendicular row direction and actual tile spacing');
 const ids=new Set(bed.rows.flatMap(r=>r.plots.map(p=>p.plotId)));
 let next={...m,plotLinks:(m.plotLinks||[]).filter(l=>!ids.has(l.plotId))};
 for(const r of bed.rows){for(const p of r.plots){const x=col+(p.column-1)*spacing*along[0]+(r.row-1)*rowSpacing*across[0],y=row+(p.column-1)*spacing*along[1]+(r.row-1)*rowSpacing*across[1],side=r.row===1?-1:1;
 next={...next,plotLinks:mapPlot(next,{plotId:p.plotId,col:x,row:y,accessCol:x+side*across[0],accessRow:y+side*across[1],confirmed:true},plots,maps)}}}
 return next.plotLinks;
}
function orderedFarmTargets(rows,plots){
 const by=new Map(plots.map(p=>[p.id,p]));
 const key=x=>{const p=by.get(x.id),m=/^Row ([1-9]\d*) \/ Plot ([1-9]\d*)$/.exec(p?.position||'');return {group:JSON.stringify([x.point.mapId,p?.region,p?.location,p?.patch]),row:m?Number(m[1]):0,col:m?Number(m[2]):0}};
 return rows.slice().sort((a,b)=>{const x=key(a),y=key(b);return x.group.localeCompare(y.group)||x.row-y.row||(x.row%2===0?y.col-x.col:x.col-y.col)||a.id.localeCompare(b.id)});
}
function routeBudget(snapshot,extraMinutes,now=Date.now()){
 if(!snapshot||snapshot.complete!==true||!Number.isInteger(snapshot.visits)||snapshot.visits<1||!Number.isFinite(snapshot.seconds)||snapshot.seconds<0||!Number.isFinite(snapshot.at)||snapshot.at>now||snapshot.validUntil!=null&&(!Number.isFinite(snapshot.validUntil)||snapshot.validUntil<=now))throw Error('Calculate a complete, current farm route first');
 if(extraMinutes===''||extraMinutes==null||!Number.isFinite(Number(extraMinutes))||Number(extraMinutes)<0||Number(extraMinutes)>120)throw Error('Enter extra visit minutes between 0 and 120');
 const minutes=Math.max(1,Math.ceil(snapshot.seconds/60+Number(extraMinutes)));
 if(minutes>120)throw Error('Visit exceeds the 120-minute planner limit; split the route into smaller batches');
 return {minutes,routeMinutes:snapshot.seconds/60,extraMinutes:Number(extraMinutes),visits:snapshot.visits,location:String(snapshot.location||''),at:snapshot.at,validUntil:snapshot.validUntil??null};
}
function beds(plots){
 const by=new Map();for(const p of plots){const key=JSON.stringify([p.region,p.location,p.patch]);const b=by.get(key)||{key,label:[p.region,p.location,p.patch].join(' · '),plots:[]};b.plots.push(p);by.set(key,b)}return [...by.values()];
}
function bulkCare(data,input,now=Date.now()){
 const bed=beds(data.plots).find(b=>b.key===input.key),kind=input.kind,cycle=str(input.cycle,80),at=Number(input.at);
 if(!bed||input.confirmed!==true||!['Plant','Water'].includes(kind)||bed.plots.length>200||!Number.isFinite(at)||at<=0||at>now)throw Error('Confirm an actual action on all plots in this bed');
 let observations=(data.observations||[]).slice(),care=(data.care||[]).slice(),completeCare=(data.completeCare||[]).slice();
 const latest=new Map();for(const o of observations){if(!latest.has(o.plotId)||latest.get(o.plotId).at<=o.at)latest.set(o.plotId,o)}
 for(const p of bed.plots){const base={...input,plotId:p.id,cycle,at,confirmed:true},last=latest.get(p.id),closed=(data.links||[]).some(x=>x.plotId===p.id&&x.cycle===cycle)||(data.losses||[]).some(x=>x.plotId===p.id&&x.cycle===cycle);
 if(closed||last?.at>at)throw Error('Closed cycle or later observation: '+p.position);
 if(kind==='Plant'){
 if(observations.some(o=>o.plotId===p.id&&o.cycle===cycle))throw Error('Cycle reference already used: '+p.position);
 if(last&&last.stage!=='Empty'&&!(data.links||[]).some(x=>x.plotId===p.id&&x.cycle===last.cycle)&&!(data.losses||[]).some(x=>x.plotId===p.id&&x.cycle===last.cycle))throw Error('Previous crop not confirmed cleared: '+p.position);
 if(!String(input.berry||'').trim()||norm(input.berry)==='unknown')throw Error('Enter the planted berry');
 observations=append(observations,observation({...base,stage:'Planted',moisture:'Unknown'},data.plots,now));
 }else if(!last||last.cycle!==cycle||!['Planted','Growing','Mature'].includes(last.stage))throw Error('No matching active cycle: '+p.position);
 care=careEvent(base,data.plots,observations,care,now);completeCare=completeCare.filter(x=>x.plotId!==p.id||x.cycle!==cycle);
 }
 return {...data,observations,care,completeCare};
}
function bulkHarvest(data,harvests,input){
 const bed=beds(data.plots).find(b=>b.key===input.key),cycle=str(input.cycle,80),session=str(input.session,80);
 if(!bed||input.confirmed!==true||typeof input.mapping!=='string'||input.mapping.length>20000)throw Error('Confirm individual harvest-to-plot matches');
 const rows=input.mapping.split(/\r?\n/).filter(x=>x.trim()),seen=new Set();let links=(data.links||[]).slice();
 if(!rows.length||rows.length>bed.plots.length)throw Error('Enter one plot position and event reference per line');
 for(const line of rows){const parts=line.split('|').map(x=>x.trim());if(parts.length!==2||!parts[1])throw Error('Use plot position | event reference');const plot=bed.plots.find(p=>norm(p.position)===norm(parts[0]));if(!plot||seen.has(plot.id))throw Error('Unknown or repeated plot position');seen.add(plot.id);
 if((data.losses||[]).some(l=>l.plotId===plot.id&&l.cycle===cycle))throw Error('Remove conflicting crop loss first');
 links=linkHarvest(links,{plotId:plot.id,cycle,harvestKey:JSON.stringify([session,parts[1]]),confirmed:true},data.plots,data.observations,harvests);
 }
 return {...data,links};
}
function farmGroups(rows,plots){
 const by=new Map(plots.map(p=>[p.id,p])),groups=new Map();
 for(const r of rows){const p=by.get(r.id);if(!p)continue;const key=JSON.stringify([r.point.mapId,p.region,p.location,p.patch]),g=groups.get(key)||{key,mapId:r.point.mapId,label:p.region+' · '+p.location+' · '+p.patch,targets:[]};g.targets.push(r);groups.set(key,g)}
 return [...groups.values()].sort((a,b)=>a.label.localeCompare(b.label)||a.key.localeCompare(b.key));
}
function videoKey(r){if(r?.identity?.kind!=='plant'||!stages.includes(r.identity.key)||!Number.isFinite(r.seconds)||r.seconds<0||typeof r.sessionId!=='string'||!r.sessionId||r.sessionId.length>120||!Array.isArray(r.crop)||r.crop.length!==4||r.crop.some(x=>!Number.isFinite(x)||x<0||x>1)||r.crop[2]<.02||r.crop[3]<.02||r.crop[0]+r.crop[2]>1.00000001||r.crop[1]+r.crop[3]>1.00000001||r.method!=='Manual review')throw Error('Choose a confirmed plant-stage video observation');return JSON.stringify([r.sessionId,r.seconds,r.crop]);}
function fromVideo(data,reviews,input,now=Date.now()){
 if(input.confirmed!==true||!Array.isArray(reviews)||!Array.isArray(data.observations))throw Error('Confirm the exact plot, crop and actual recording time');const r=reviews.find(x=>{try{return videoKey(x)===input.reviewKey}catch{return false}});if(!r)throw Error('Confirmed plant observation missing');const key=videoKey(r);
 if(data.observations.some(x=>x.video?.key===key))throw Error('This frame and crop have already been assigned to a plot');
 const start=Number(input.recordingStart),at=start+Math.round(r.seconds*1000);if(input.recordingStart===''||input.recordingStart==null||!Number.isFinite(start)||start<=0||at>now||at>r.reviewedAt)throw Error('Use the actual recording start time, not the review time');
 let moisture='Unknown',moistureEvidence=null;
 if(input.useMoisture===true){
  const matches=reviews.filter(x=>x.identity?.kind==='moisture'&&x.method==='Manual review'&&x.sessionId===r.sessionId&&x.seconds===r.seconds&&JSON.stringify(x.crop)===JSON.stringify(r.crop)&&moistures.includes(x.identity.key));
  if(matches.length!==1||!Number.isFinite(matches[0].reviewedAt)||matches[0].reviewedAt<at)throw Error('Exactly one confirmed moisture observation of the same frame and crop is required');
  moisture=matches[0].identity.key;moistureEvidence={label:moisture,reviewedAt:matches[0].reviewedAt};
 }
 let berry=input.berry,berryEvidence=null;
 if(input.useBerry===true&&r.identity.key!=='Empty'){
  const matches=reviews.filter(x=>x.identity?.kind==='berry'&&x.method==='Manual review'&&x.sessionId===r.sessionId&&x.seconds===r.seconds&&JSON.stringify(x.crop)===JSON.stringify(r.crop));
  if(matches.length>1)throw Error('Ambiguous reviewed berry identity');
  const z=matches[0];if(z&&z.identity.key!=='Unknown'){
   const hits=(input.items||[]).filter(x=>x.id===z.identity.itemId&&String(x.id)===z.identity.key&&norm(x.name)===norm(z.identity.label)&&/ Berry$/i.test(x.name));
   if(hits.length!==1||!Number.isFinite(z.reviewedAt)||z.reviewedAt<at)throw Error('Reviewed berry identity is not current in the official item catalog');
   if(berry&&norm(berry)!=='unknown'&&norm(berry)!==norm(hits[0].name))throw Error('Entered berry conflicts with reviewed identity');
   berry=hits[0].name;berryEvidence={itemId:hits[0].id,label:berry,reviewedAt:z.reviewedAt};
  }
 }
 const row=observation({...input,berry,stage:r.identity.key,moisture,at,session:input.session,event:input.event},data.plots,now);
 if(data.observations.some(x=>x.plotId===row.plotId&&x.cycle===row.cycle&&x.at===at))throw Error('Plot already has an observation at this time');
 return {...data,observations:append(data.observations,{...row,method:'Reviewed video frame',video:{key,sessionId:r.sessionId,seconds:r.seconds,crop:r.crop.slice(),reviewedAt:r.reviewedAt,recordingStart:start,...(moistureEvidence?{moisture:moistureEvidence}:{}),...(berryEvidence?{berry:berryEvidence}:{})}})};
}
function reviewedBedFrame(reviews,frame,R){
 if(!frame||typeof frame.sessionId!=='string'||!frame.sessionId||!Number.isFinite(frame.seconds)||frame.seconds<0)throw Error('Choose a reviewed bed frame');
 const cells=R.bedFrameCrops(frame.region,frame.orientation);
 return cells.map(c=>{
  const matches=reviews.filter(x=>x.sessionId===frame.sessionId&&x.seconds===frame.seconds&&JSON.stringify(x.crop)===JSON.stringify(c.crop)&&x.method==='Manual review');
  const plant=matches.filter(x=>x.identity?.kind==='plant'),moisture=matches.filter(x=>x.identity?.kind==='moisture');
  let key=null;if(plant.length===1)try{key=videoKey(plant[0])}catch{}
  return {...c,key,stage:key?plant[0].identity.key:'Unknown',moisture:moisture.length===1&&moistures.includes(moisture[0].identity.key)?moisture[0].identity.key:null};
 });
}
function assignBedFrame(data,reviews,frame,input,R,now=Date.now()){
 if(input.confirmed!==true||typeof input.reverseRows!=='boolean'||typeof input.reverseColumns!=='boolean')throw Error('Confirm exact bed identity, numbering, cycle and recording time');
 const bed=[...new Set(data.plots.map(x=>x.region))].flatMap(r=>compactBeds(data.plots,r)).find(b=>b.key===input.key);
 if(!bed)throw Error('Choose an existing compact 12-plot bed');
 const cells=reviewedBedFrame(reviews,frame,R);
 if(cells.some(x=>!x.key))throw Error('All twelve plant observations must be independently reviewed');
 const used=new Set(data.observations.map(x=>x.video?.key));
 if(cells.some(x=>used.has(x.key)))throw Error('A frame crop is already assigned');
 if(typeof input.event!=='string'||!input.event.trim()||input.event.length>65)throw Error('Enter a distinct batch reference of up to 65 characters');
 const overrides=input.overrides||[];if(!Array.isArray(overrides)||overrides.length>12||new Set(overrides.map(x=>x.position)).size!==overrides.length||overrides.some(x=>!/^([12])\/([1-6])$/.test(x.position)))throw Error('Invalid plot-specific overrides');
 let next=data;
 for(const c of cells){
  const row=input.reverseRows?3-c.row:c.row,col=input.reverseColumns?7-c.col:c.col,plotId=bed.rows.find(x=>x.row===row).plots.find(x=>x.column===col).plotId,o=overrides.find(x=>x.position===row+'/'+col);
  const cycle=o?.cycle||input.cycle,berry=o?.berry||input.berry;
  next=fromVideo(next,reviews,{...input,plotId,reviewKey:c.key,cycle,berry,event:input.event+'-'+row+'-'+col,useMoisture:input.useMoisture===true&&c.moisture!==null},now);
 }
 return next;
}
function plotHistory(data,plotId,cycle){
 const p=data.plots.find(x=>x.id===plotId);if(!p||typeof cycle!=='string'||!cycle.trim())throw Error('Choose an actual plot and cycle');
 const rows=data.observations.filter(x=>x.plotId===plotId&&x.cycle===cycle&&Number.isFinite(x.at)).slice().sort((a,b)=>a.at-b.at);
 const care=(data.care||[]).filter(x=>x.plotId===plotId&&x.cycle===cycle).slice().sort((a,b)=>a.at-b.at);
 const transitions=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];if(a.stage!==b.stage||a.moisture!==b.moisture)transitions.push({from:a.at,to:b.at,hours:(b.at-a.at)/3600000,stageFrom:a.stage,stageTo:b.stage,moistureFrom:a.moisture,moistureTo:b.moisture})}
 const plants=care.filter(x=>x.kind==='Plant'),known=[...new Set(rows.filter(x=>x.berry&&norm(x.berry)!=='unknown').map(x=>norm(x.berry)))];
 const warnings=[];if(known.length>1)warnings.push('Conflicting berry identities within cycle');
 if(rows.some((x,i)=>i&&x.at===rows[i-1].at))warnings.push('Multiple observations at the same time');
 if(plants.length!==1)warnings.push('Actual planting time missing or ambiguous');
 const maturity=rows.find(x=>x.stage==='Mature'),planted=plants.length===1?plants[0].at:null;
 return {plot:p,cycle,rows,care,transitions,warnings,firstMatureHours:maturity&&planted!==null&&maturity.at>=planted&&!warnings.length?(maturity.at-planted)/3600000:null};
}
function carePriorities(data,{now=Date.now(),staleHours=4}={}){
 if(!Number.isFinite(now)||!Number.isFinite(staleHours)||staleHours<=0||staleHours>168)throw Error('Choose an inspection freshness interval from above zero to 168 hours');
 const latest=new Map();for(const o of data.observations)if(Number.isFinite(o.at)&&o.at<=now&&(!latest.has(o.plotId)||latest.get(o.plotId).at<=o.at))latest.set(o.plotId,o);
 const closed=new Set([...(data.links||[]),...(data.losses||[])].map(cycleKey));
 return data.plots.map(p=>{
  const o=latest.get(p.id),age=o?(now-o.at)/3600000:null,old=o&&age>=staleHours,done=o&&closed.has(cycleKey(o));let priority=5,advice='Inspect plot; no observation';
  if(done){priority=6;advice='Recorded closed cycle; inspect before replanting'}
  else if(o){if(old){priority=1;advice='Recheck stale observation before acting'}else if(o.stage==='Mature'){priority=0;advice='Check maturity and harvest if ready'}else if(o.stage==='Withered'){priority=2;advice='Inspect crop; confirm outcome separately'}else if(o.stage==='Empty'){priority=6;advice='Check empty plot before planting'}else if(o.moisture==='Dry'){priority=0;advice='Inspect dry soil and water if needed'}else if(o.moisture==='Flooded'||o.moisture==='Wet'){priority=3;advice='Inspect moisture; avoid assuming water is needed'}else if(o.moisture==='Unknown'||o.stage==='Unknown'){priority=2;advice='Check unknown growth or moisture'}else{priority=4;advice='Continue scheduled inspections'}}
  return {plotId:p.id,label:p.region+' · '+p.location+' · '+p.patch+' / '+p.position,cycle:o?.cycle||null,stage:o?.stage||'Unknown',moisture:o?.moisture||'Unknown',berry:o?.berry||'Unknown',at:o?.at??null,age,priority,advice};
 }).sort((a,b)=>a.priority-b.priority||(b.age??Infinity)-(a.age??Infinity)||a.label.localeCompare(b.label));
}
function nextInspectionWindow(week,now,duration,S,blocked=[]){
 if(!Number.isFinite(now)||!Number.isInteger(duration)||duration<1||duration>120)throw Error('Invalid inspection duration');
 if(!Array.isArray(blocked)||blocked.length>2000||blocked.some(x=>!Array.isArray(x)||x.length!==2||!x.every(Number.isFinite)||x[0]>=x[1]))throw Error('Invalid inspection reservations');
 const w=S.availability(week),start=Math.ceil(now/60000)*60000,reserved=blocked.slice().sort((a,b)=>a[0]-b[0]);let i=0;
 for(let t=start;t+duration*60000<=start+7*86400000;t+=60000){while(i<reserved.length&&reserved[i][1]<=t)i++;if(i<reserved.length&&reserved[i][0]<t+duration*60000)continue;if(!S.active(t,w))continue;let ok=true;for(let m=1;m<duration;m++)if(!S.active(t+m*60000,w)){ok=false;break}if(ok)return {start:t,end:t+duration*60000}}
 return null;
}
return {mistraltonBeds,mistraltonPreset,mistraltonOrder,mistraltonTargets,plotHistory,carePriorities,nextInspectionWindow,reviewedBedFrame,assignBedFrame,videoKey,fromVideo,farmGroups,beds,bulkCare,bulkHarvest,routeBudget,orderedFarmTargets,stages,moistures,addPlot,observation,append,harvestKey,linkHarvest,summary,measured,applyYield,recordLoss,outcomes,careEvent,careAnalysis,mapPlot,mappedPlots,visitEstimate,patchPlots,patchRows,mapPlotRow,compactBeds,mapCompactBed};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5PlotReview;
