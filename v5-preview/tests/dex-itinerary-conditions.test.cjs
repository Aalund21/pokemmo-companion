const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
const rec=o=>D.encounterConditionRecord({type:'grass',...o});
test('selected season and explicit percentage rarity are compared conservatively',()=>{
 a.equal(D.encounterWindow(rec({season:'Winter'}),{season:'summer'}).status,'mismatch');
 a.equal(D.encounterWindow(rec({season:'Fall'}),{season:'autumn'}).status,'no-listed-conflict');
 a.equal(D.encounterWindow(rec({season:'Winter'}),{}).status,'review');
 a.equal(D.encounterWindow(rec({rarity_night:'0%'}),{time:'night'}).status,'mismatch');
 a.equal(D.encounterWindow(rec({rarity_night:0}),{time:'night'}).status,'review');
 a.equal(D.encounterWindow(rec({rarity_night:'5%'}),{time:'night'}).status,'no-listed-conflict');
});
test('weather, lures, special encounters and undocumented requirements require local review',()=>{
 for(const record of [rec({weather:'Rain'}),rec({type:'swarm'}),rec({requires_lure:true}),rec({type:'alpha'}),rec({type:'phenomenon'}),rec({requires:'Surf'}),D.encounterConditionRecord({method:'grass',condition:'Lure required'},true)])a.equal(D.encounterWindow(record,{}).status,'review');
 a.equal(D.encounterWindow(rec({type:'grass',is_horde_5x:true,requires_lure:false}),{}).status,'no-listed-conflict');
});
const T={resolve:(region,area)=>({id:area,region,area})};
const x={id:1,name:'One',locations:[{region_name:'Kanto',location_name:'A',type:'grass',season:'Winter'},{region_name:'Kanto',location_name:'B',type:'grass',season:'Summer'},{region_name:'Kanto',location_name:'B',type:'grass',season:'Summer',weather:'Rain'}],hints:[]};
const I=new Map([[1,x]]),c={rows:new Map([[1,{status:'unmarked',obtainable:true,entries:[]}]])};
test('identical visible encounter descriptions retain distinct condition records',()=>{
 const b=D.acquisitionTravelTargets(x,c.rows.get(1),null,I,T).find(t=>t.area==='B');
 a.equal(b.notes.length,2);a.equal(b.notes.filter(n=>n.condition.conditions.length).length,1);
});
test('window filters preserve alternatives, pending totals and excluded conditions without changing tracker',()=>{
 const before=JSON.stringify([...c.rows]),q=D.regionalCompletionItinerary(I,c,T,{region:'Kanto',window:{mode:'exclude-mismatch',season:'summer'}});
 a.equal(q.stops[0].area,'B');a.equal(q.counts.pending,1);a.equal(q.counts.assigned,1);a.equal(q.conditionReview[0].areas[0].area,'A');
 const strict=D.regionalCompletionItinerary(I,c,T,{region:'Kanto',window:{mode:'reviewed-only',season:'summer'}});a.equal(strict.stops[0].assigned[0].notes.length,1);a.equal(strict.conditionReview[0].areas.length,2);
 const unknown=D.regionalCompletionItinerary(I,c,T,{region:'Kanto',window:{mode:'reviewed-only'}});a.equal(unknown.counts.assigned,0);a.equal(unknown.counts.pending,1);
 a.equal(JSON.stringify([...c.rows]),before);
});

test('year-round and explicit season lists do not trigger spurious season review',()=>{
 for(const season of ['All year','All seasons','Year-round','Year round','Spring / Summer / Autumn / Winter'])a.equal(D.encounterWindow(rec({season}),{}).status,'no-listed-conflict');
 const r=rec({season:'Spring / Summer / Fall'});
 a.equal(D.encounterWindow(r,{season:'summer'}).status,'no-listed-conflict');
 a.equal(D.encounterWindow(r,{season:'autumn'}).status,'no-listed-conflict');
 a.equal(D.encounterWindow(r,{season:'winter'}).status,'mismatch');
 a.equal(D.encounterWindow(r,{}).status,'review');
 a.equal(D.encounterWindow(rec({season:'Winter or unknown'}),{season:'summer'}).status,'review');
 a.equal(D.encounterWindow(rec({season:'All year',rarity_night:'0%'}),{time:'night'}).status,'mismatch');
});

test('Safari and Great Marsh percentages remain encounter rates and require local review',()=>{
 for(const [region,area] of [['Kanto','Safari Zone'],['Hoenn','Safari Zone'],['Johto','Safari Zone'],['Sinnoh','Great Marsh']]){
  const row={region_name:region,location_name:area,type:'Surf',rarity_day:'100%'};
  a.equal(D.isSafariEncounter(row),true);
  const record=D.encounterConditionRecord(row);
  a.ok(record.conditions.some(c=>c.key==='condition_safari'&&/not capture or flee probability/.test(c.value)));
  a.equal(D.encounterWindow(record,{time:'day'}).status,'review');
  const spot=D.resultEncounterAreas([row]).single;
  a.equal(spot.rate.percent,100);a.equal(D.isSafariEncounter(spot),true);
  a.equal(D.encounterConditionRecord({...row,condition_safari:'Imported note'}).conditions.filter(c=>c.key==='condition_safari').length,1);
 }
 for(const area of ['Safari Zone Gate','Route 1','Marsh Path'])a.equal(D.isSafariEncounter({location_name:area}),false);
 const records=D.displayEncounterRows({id:54,locations:[]}).filter(r=>r.location_name==='Great Marsh');
 a.ok(records.length>0);a.ok(records.every(r=>D.encounterConditionRecord(r).conditions.some(c=>c.key==='condition_safari')));
});
