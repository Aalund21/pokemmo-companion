'use strict';
const {test}=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),raids=require('../v5-raid-reference.js');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),ui=read('v5-starter-dex-ui.js');
const dexTools=require('../v5-starter-dex.js');
const routes=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const roaming=require('../v5-roaming-calendar.js');
function view(reference,calendar=roaming){
 const helper=ui.indexOf('\nfunction encounterMapLink(');
 a.ok(helper>=0,'encounter map helper exists');
 const declaration=ui.lastIndexOf('\n',helper-1),mapEnd=ui.indexOf('\n}',helper)+2;
 a.match(ui.slice(declaration,helper),/let encounter(?:MapCatalog|Destination);/);
 a.ok(mapEnd>helper,'encounter map helper ends before the surrounding UI');
 const start=ui.indexOf('function permanentRaidEncounterPanel'),end=ui.indexOf('function trackerSpeciesMeta',start);
 return new Function('V5RaidReference','V5RoamingCalendar','D','V','esc','L','encounterFilterValues','encounterFilterSummary','rankedEncounterRows','regions','encounterSeasons','encounterKinds','V5Routes','window','V5Locations',ui.slice(declaration,mapEnd)+'\n'+ui.slice(start,end)+';return (x,hunt,other)=>encounterAreaPanel(x,hunt,other,{rows:[],methods:[]});')(reference,calendar,dexTools,()=>({ui:{}}),String,(url,label)=>'<a href="'+url+'">'+label+'</a>',()=>({methods:[]}),()=>'',()=>'<p>No wild rows</p>',[],[],[],routes,{},require('../v5-locations.js'));
}
test('Where to find it shows six permanent raid references even without imported encounters',()=>{
 const h=read('index.html'),s=h.indexOf('const names='),e=h.indexOf(';',s);
 const names=new Function(h.slice(s,e)+';return names;')(),dex=require('../v5-starter-dex.js').build(names,[],[]);
 const ids=new Set(),panel=view(raids);
 for(const row of raids.rows){
  const x=[...dex.values()].find(p=>p.name===row.boss);a.ok(x);
  const html=panel(x,'','');ids.add(x.id);
  a.equal((html.match(/data-dex-permanent-raid/g)||[]).length,1);
  a.ok(html.includes(row.region+' · '));a.ok(html.includes(row.area));a.ok(html.includes(row.extra));
  const target={'Stark Mountain':'sinnoh:stark-mountain','Anville Town':'unova:anville-town','Victory Road':'unova:victory-road','Pinwheel Forest':'unova:pinwheel-forest'}[row.area];
  if(target)a.ok(html.includes('data-dex-area-map="'+target+'"'));else a.ok(!html.includes('data-dex-area-map='));
  a.ok(html.includes('not a wild encounter'));a.ok(html.includes('No wild rows'));a.deepEqual(x.locations,[]);
 }
 a.equal(ids.size,6);
 const entry=ui.match(/^[ \t]*const encounter\s*=\s*encounterAreaPanel\([^;]+\);/m);
 a.ok(entry,'detail renders the shared encounter panel');
 const snapshot={rows:[{location_name:'Fixture'}],methods:['Grass']};
 const args=new Function('encounterAreaPanel','encounterEvolutionLead','x','hunt','trade','other','encounterSnapshot',entry[0]+'\nreturn encounter;')((...args)=>args,(x,rows)=>{a.equal(rows,snapshot.rows);return '<evolution>';},{id:1},'<hunt>','<trade>','<other>',snapshot);
 a.equal(args[0].id,1);a.equal(args[1],'<hunt>');a.equal(args[3],snapshot);
 a.ok(args[2].includes('<trade>')&&args[2].includes('<other>'));
 a.ok(h.includes('src="v5-roaming-calendar.js"'));
 a.ok(h.includes('src="v5-raid-reference.js"'));
});
test('raid location never leaks to another Pokémon and works without the provider',()=>{
 const panel=view(raids);
 a.ok(!panel({id:25,name:'Pikachu',locations:[]},'','').includes('data-dex-permanent-raid'));
 a.ok(!view(undefined)({id:485,name:'Heatran',locations:[]},'','').includes('data-dex-permanent-raid'));
});

test('rotating birds and beasts show regional rules without becoming raid or timed entries',()=>{
 const panel=view(raids);
 for(const [name,region,gate] of [['Articuno','Kanto','8 Kanto badges'],['Zapdos','Kanto','8 Kanto badges'],['Moltres','Kanto','8 Kanto badges'],['Entei','Johto','Defeat Ho-Oh'],['Raikou','Johto','Defeat Ho-Oh'],['Suicune','Johto','Defeat Ho-Oh']]){
  const x={id:1,name,locations:[]},html=panel(x,'','');
  a.equal((html.match(/data-dex-rotating-legendary/g)||[]).length,1);
  a.ok(html.includes(region+' · Outdoor roaming'));a.ok(html.includes(gate));a.ok(html.includes('not a fixed route or a live sighting'));
  a.ok(!html.includes('data-dex-permanent-raid'));a.ok(!html.includes('data-dex-area-map'));a.ok(!html.includes('data-roamer-rollover'));
 }
 for(const name of ['Pikachu','Lugia','Ho-Oh','Mewtwo','Heatran'])a.ok(!panel({id:1,name,locations:[]},'','').includes('data-dex-rotating-legendary'));
 a.equal(roaming.speciesReference('Pikachu'),null);
});

test('historical seasonal and story-only legends stay separate from permanent raids and wild rows',()=>{
 const panel=view(raids);
 for(const [name,label,area] of [['Jirachi','Seasonal event unlock','Birth Island'],['Shaymin','Seasonal event unlock','Flower Paradise'],['Darkrai','Seasonal summon unlock','Newmoon Island'],['Zekrom','Story-only encounter',"N's Castle"]]){
  const html=panel({id:1,name,locations:[]},'','');
  a.equal((html.match(/data-dex-special-legendary/g)||[]).length,1);
  a.ok(html.includes(label));a.ok(html.includes(area));a.ok(html.includes(raids.specialAcquisition(name).source));
  a.ok(!html.includes('data-dex-permanent-raid'));a.ok(!html.includes('data-dex-rotating-legendary'));
  if(name==='Zekrom')a.ok(html.includes('data-dex-area-map="unova:n-s-castle"'));else a.ok(!html.includes('data-dex-area-map'));
 }
 for(const name of ['Raikou','Heatran','Pikachu'])a.ok(!panel({id:1,name,locations:[]},'','').includes('data-dex-special-legendary'));
 a.equal(raids.rows.length,6);
});

test('four catch-and-hold legendaries are temporary and Keldeo remains historical only',()=>{
 const panel=view(raids);
 for(const [name,id] of [['Mewtwo','kanto:cerulean-cave'],['Lugia','johto:whirl-islands'],['Rayquaza','hoenn:sky-pillar'],['Arceus','sinnoh:mt-coronet']]){
  const html=panel({id:1,name,locations:[]},'','');
  a.ok(html.includes('Temporary hold (King of the Hill)'));
  a.ok(html.includes('rather than expecting a spawn'));
  a.ok(html.includes('logging out ends your hold'));
  a.ok(html.includes('data-dex-area-map="'+id+'"'));
  a.ok(!html.includes('data-dex-permanent-raid'));
  if(name==='Arceus')a.ok(html.includes('Map overview'));
 }
 const former=panel({id:1,name:'Keldeo',locations:[]},'','');
 a.ok(former.includes('Retired encounter reference'));
 a.ok(former.includes('not a current acquisition location'));
 a.ok(!former.includes('King of the Hill'));a.ok(!former.includes('data-dex-area-map'));
});

test('all 28 remaining legendary cards distinguish sighting, story, archival PvP and unknown status from acquisition',()=>{
 const panel=view(raids), groups={
  'seen-reference':['Mew','Regirock','Regice','Registeel','Latias','Latios','Manaphy'],
  'story-reference':['Ho-Oh','Kyogre','Groudon','Uxie','Mesprit','Azelf','Dialga','Palkia','Giratina','Reshiram'],
  'historical-registration':['Genesect'],
  'unconfirmed':['Celebi','Deoxys','Regigigas','Phione','Victini','Tornadus','Thundurus','Landorus','Kyurem'],
  'retired':['Keldeo']
 };
 const names=Object.values(groups).flat();a.equal(new Set(names).size,28);
 for(const [kind,group] of Object.entries(groups))for(const name of group){
  const q=raids.specialAcquisition(name),html=panel({id:1,name,locations:[]},'','');
  a.ok(q);a.equal(q.status,kind);a.equal((html.match(/data-dex-special-legendary/g)||[]).length,1);
  a.ok(html.includes(q.label));a.ok(html.includes(q.source));
  a.ok(!html.includes('data-dex-permanent-raid'));a.ok(!html.includes('data-dex-rotating-legendary'));
  if(['historical-registration','unconfirmed','retired'].includes(kind))a.ok(!html.includes('data-dex-area-map'));
 }
 for(const [name,id] of [['Mew','unova:castelia-city'],['Manaphy','sinnoh:pokemon-mansion'],['Latias','unova:pokemon-league'],['Dialga','sinnoh:spear-pillar'],['Uxie','sinnoh:distortion-world']]){
  a.ok(panel({id:1,name,locations:[]},'','').includes('data-dex-area-map="'+id+'"'));
 }
});
