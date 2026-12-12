/* Official regional travel gates, independent of unverified tile routes. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Travel=a})(globalThis,function(){
'use strict';
const ports=Object.freeze({Kanto:'Vermilion City',Johto:'Olivine City',Hoenn:'Slateport City',Sinnoh:'Pastoria City',Unova:'Castelia City'}),regions=Object.keys(ports),source='https://support.pokemmo.com/knowledgebase/article/traveling-system';
const wikiArticles=Object.freeze([
 ['return','Returning to a cleared region','Yes. You can leave a new region and return to the cleared one without finishing the new story. Pick your new starter, then talk to Mom before the new port is available. She sends you to the previous region only. Once the port is accessible, use its Captain instead.',source],
 ['ports','First trip and port access','The first region change needs four badges in the starting region and an accessible Captain. After that, check the current region’s port access rather than assuming every region needs four badges or that Mom can send you anywhere.',source],
 ['party','Pokémon, items and obedience','First entry starts a new regional story. Your previous party goes to the shared PC, not away permanently. Pokémon are still subject to the local obedience cap. Money and ordinary items carry over; regional key items, HM items and field permissions are not interchangeable. Your cleared region does not lose its badges.', 'https://forums.pokemmo.com/index.php?/topic/78231-a-question-about-travelling-from-region-to-region/&do=findComment&comment=1804948'],
 ['rematches','Returning for gym rematches','A cleared region keeps its own gym rematch eligibility. Its Elite Four requirement is separate from the new story. Cooldowns and qualifying wins still matter; switching regions is not a reset.', 'https://support.pokemmo.com/knowledgebase/article/trainer-and-gym-leader-rematches'],
 ['raid-entry','Permanent legendary raids','These are endgame encounters, not mandatory regional story battles. The permanent legendary dens require Mt. Silver access and a preformed link of four; they do not offer matchmaking. Save PC space for the reward capture. Recheck the specific den’s party and outcome rules.', 'https://forums.pokemmo.com/index.php?/topic/196308-changelog-lunar-new-year-2026/'],
 ['seasonal-raids','Seasonal raid series','Seasonal dens follow published event dates and unlock chains. For example, Halloween 2026 required seven event raid wins before Newmoon Island opened. That is historical, not a current unlock or a rule for the next Halloween.', 'https://forums.pokemmo.com/index.php?/topic/201445-changelog-halloween-2026/']
].map(([id,title,body,source])=>Object.freeze({id,title,body,source})));
const valid=r=>regions.includes(r);
function plan(f){
 if(!valid(f.start)||!valid(f.current)||!valid(f.destination))throw Error('Select all regions');
 const dest=f.destination,from=f.current,port=ports[from];
 if(dest===from)return {state:'local',method:null,steps:['Already in the destination region. Use local navigation.']};
 if(f.firstTravel==='yes'){
 if(from!==f.start)throw Error('First region change must start in your original region');
 const n=f.badges===''||f.badges==null?null:Number(f.badges);
 if(n!==null&&(!Number.isInteger(n)||n<0||n>8))throw Error('Invalid badge count');
 if(n===null||n<4)return {state:n===null?'unknown':'locked',method:null,steps:['Four badges in the starting region are required before first travel.']};
 }else if(f.firstTravel!=='no')return {state:'unknown',method:null,steps:['Confirm whether this is your first region change.']};
 if(f.portAccess==='yes')return {state:'available',method:'captain',steps:['Reach '+port+' using verified local routes.','Speak to the port Captain and select '+dest+'.','Verify destination arrival before using local directions.']};
 if(f.portAccess==='no'&&f.firstTravel==='no'){
 if(!valid(f.previous)||f.previous===from)return {state:'unknown',method:null,steps:['Confirm the previous region before planning the Mom return.']};
 if(f.starter!=='yes')return {state:'unknown',method:null,steps:['Retrieve your starter and verify the return option with Mom.']};
 if(f.previous===dest)return {state:'available',method:'mom',steps:['Speak with Mom to return to '+f.previous+'.','Verify arrival before using local directions.']};
 return {state:'conditional',method:'mom',steps:['Speak with Mom to return to '+f.previous+'.','Recheck port access there before planning onward travel to '+dest+'.']};
 }
 return {state:f.portAccess==='no'?'locked':'unknown',method:null,steps:['Confirm storyline access to '+port+' and the Captain. No interregional route assumed.']};
}

const caps=Object.freeze({Kanto:[20,26,32,37,46,47,50,55,62],Johto:[20,24,29,32,37,39,41,46,48],Hoenn:[20,24,28,33,35,38,44,48,58],Unova:[20,24,27,31,35,38,43,46,56],Sinnoh:[20,27,29,34,37,43,46,52,60]});
function levelCap(region,{badges,eliteFour=false,hoOh=false,observedCap=null}={}){
 if(!valid(region)||badges===''||badges==null||!Number.isInteger(Number(badges))||Number(badges)<0||Number(badges)>8)throw Error('Choose a region and badge count');
 const n=Number(badges);if((eliteFour||hoOh)&&n!==8||hoOh&&region!=='Johto')throw Error('Story milestone does not match region or badge count');
 const reference=eliteFour?100:region==='Johto'&&hoOh?55:caps[region][n];
 if(observedCap!==null&&observedCap!==''&&(!Number.isInteger(Number(observedCap))||Number(observedCap)<1||Number(observedCap)>100))throw Error('Enter an observed level cap from 1 to 100');
 const observed=observedCap===null||observedCap===''?null:Number(observedCap);
 return {region,badges:n,reference,cap:observed??reference,observed,discrepancy:observed!==null&&observed!==reference,source:observed===null?'Reference estimate':'Player-entered observed cap'};
}
function teamEligibility(records,cap){
 if(!Array.isArray(records)||!Number.isInteger(cap)||cap<1||cap>100)throw Error('Invalid cap or owned snapshot');
 return records.map(p=>({id:p.object_id,name:p.species_name,level:p.level,location:p.location,status:!Number.isInteger(p.level)||p.level<1||p.level>100?'Unknown level':p.level>cap?'Above cap':'Within cap'}));
}


function regionalReadiness(records,progress,{consumed=[],reserved=[],query='',location='all',region='',filter='all'}={}){
 if(!Array.isArray(records)||records.length>50000||!progress||typeof progress!=='object'||!['all','party','pc'].includes(location)||!['all','within','above','unknown','reserved'].includes(filter)||region&&!valid(region))throw Error('Invalid readiness filters');
 const used=new Set(consumed),held=new Set(reserved),q=String(query).trim().toLowerCase(),matrix=regions.map(r=>{if(!progress[r])return {region:r,cap:null,source:'Progress not recorded'};try{return levelCap(r,progress[r])}catch(e){return {region:r,cap:null,source:'Progress needs review'}}});
 const rows=records.filter(p=>!used.has(p.object_id)).map(p=>{
  const places=Array.isArray(p.locations)?p.locations:[p.location],known=Number.isInteger(p.level)&&p.level>=1&&p.level<=100;
  return {id:p.object_id,name:p.species_name,level:known?p.level:null,places,reserved:held.has(p.object_id),regions:matrix.map(r=>({region:r.region,cap:r.cap,status:r.cap===null||!known?'unknown':p.level<=r.cap?'within':'above',headroom:r.cap===null||!known?null:r.cap-p.level}))};
 });
 const selected=rows.filter(p=>(!q||String(p.name).toLowerCase().includes(q)||String(p.id).toLowerCase().includes(q))&&(location==='all'||p.places.includes(location))&&(filter==='all'||filter==='reserved'&&p.reserved||filter!=='reserved'&&p.regions.some(r=>(!region||r.region===region)&&r.status===filter))).sort((a,b)=>Number(b.places.includes('party'))-Number(a.places.includes('party'))||(b.level??0)-(a.level??0)||String(a.name).localeCompare(String(b.name))||String(a.id).localeCompare(String(b.id)));
 const summary=matrix.map(r=>({...r,within:rows.filter(p=>p.regions.find(x=>x.region===r.region).status==='within').length,above:rows.filter(p=>p.regions.find(x=>x.region===r.region).status==='above').length,unknown:rows.filter(p=>p.regions.find(x=>x.region===r.region).status==='unknown').length,partyAbove:rows.filter(p=>p.places.includes('party')&&p.regions.find(x=>x.region===r.region).status==='above').length}));
 return {summary,rows:selected,total:rows.length,consumedExcluded:records.length-rows.length,matched:selected.length};
}

return {ports,regions,source,plan,wikiArticles,caps,levelCap,teamEligibility,regionalReadiness};
});
