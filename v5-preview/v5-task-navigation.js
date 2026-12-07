/* Task destinations on the original route registry. Existing links, scroll and saves are unchanged. */
(()=>{
'use strict';
const legacy=sectionNavigation;
const groups={
 Adventure:[
  ['Guide','Guide',[['Route library','Routes & areas'],['Regions','Regional progress'],['Playthrough','Playthrough rules']]],
  ['Pokédex','Pokédex',[['Find Pokémon','Reference search'],['Linked reference','Linked details'],['Official Dex','Imported reference'],['Advanced Dex','Advanced search'],['Encounters','Encounter records']],true],
  ['Map','Map',[['Map atlas','Atlas'],['Locations','Area search'],['Location atlas','Location index'],['Walking & Fly','Plan a route'],['Map connections','Connections'],['Regional travel','Region travel'],['Multi-stop trips','Multi-stop'],['Timed trips','Timed trips'],['Interior layouts','Interiors'],['Town terrain evidence','Map review']],true],
  ['Hunting','Hunting',[['Hunt journal','Journal'],['Hunting resources','Hunting guides']]],
 ],
 Workshop:[
  ['Farming','Farming',[['Rock revisit timers','Rock revisit timers'],['Recovery farming loops','Recovery loops'],['Party PP farming','Party PP planning'],['Field healer review','Field healers']],true],
  ['Breeding','Breeding',[]],['Pokémon','Builds',[]],['Teams','Teams',[]],
 ],
 World:[
  ['Sightings','Alerts',[['Rotating encounters','Rotating encounters'],['Community callouts','Community callouts'],['Raid reference','Raids']]],
  ['Companion wiki','Wiki',[['Find items & moves','Items & moves'],['Reference','Reference library']]],
  ['Market','Market',[]],
 ],
 Settings:[
  ['Character profile','Character profile',[['Hunter profile','Hunter profile'],['Collections','Collections']]],
  ['Profile setup','Profile setup',[['Import center','Choose a file'],['Game exports','Game exports'],['Private assets','Private assets'],['Backup','Backup'],['Profile transfer','Profile transfer'],['Offline log review','Offline log review']],true],
  ['Preferences','Preferences',[]],
 ],
};
const moves={
 'Rock revisit timers':['Workshop','Farming'],'Recovery farming loops':['Workshop','Farming'],'Party PP farming':['Workshop','Farming'],'Field healer review':['Workshop','Farming'],
 'Rotating encounters':['World','Sightings'],'Companion wiki':['World','Companion wiki'],'Find items & moves':['World','Companion wiki'],
 'Hunter profile':['Settings','Character profile'],'Collections':['Settings','Character profile'],
};
function add(module,route){if(!moduleTabs[module].includes(route))moduleTabs[module].push(route);}
for(const [route,[dest]] of Object.entries(moves))if(moduleTabs.Adventure.includes(route))add(dest,route);
if(typeof V5HuntingTaskUI!=='undefined')renderers.Hunting=V5HuntingTaskUI.panel;
for(const route of ['Map','Hunting'])if(typeof renderers[route]==='function')add('Adventure',route);
for(const route of ['Map','Hunting','Profile setup','Character profile'])v5ReadPanels.add(route);
if(moduleTabs.Settings.includes('Character profile')){
 const tabs=moduleTabs.Settings;
 tabs.splice(tabs.indexOf('Character profile'),1);
 tabs.unshift('Character profile');
}
const journal=renderers['Hunt journal'];
if(typeof journal==='function')renderers['Hunt journal']=()=>journal().replace('data-value="Adventure|Hunter profile"','data-value="Settings|Character profile"');
const wiki=renderers['Companion wiki'];
if(typeof wiki==='function')renderers['Companion wiki']=()=>card('Items & moves','<p>Search for a move or item, then open its acquisition details.</p>'+btn('go','Find items & moves','World|Find items & moves','primary'))+wiki();
const sight=renderers.Sightings;
if(typeof sight==='function')renderers.Sightings=()=>sight()+card('Rotating encounters','<p>Browse known rotations without treating missing reports as inactive.</p>'+btn('go','Open rotations','World|Rotating encounters'));
const navButton=(m,route,label,active)=>btn('go',label,m+'|'+route,active===route?'active':'');
function grouped(m,active){
 const pages=[...new Set(moduleTabs[m])], available=groups[m]?.filter(([route])=>pages.includes(route));
 if(!available?.length)return legacy(m,active);
 const handled=new Set(available.flatMap(([route,,children])=>[route,...children.map(([id])=>id)]));
 if(m==='Adventure')for(const route of Object.keys(moves))handled.add(route);
 const current=available.find(([id,,children])=>id===active||children.some(([r])=>r===active));
 const primary='<div class="vsub-primary" data-task-nav>'+available.map(([id,label])=>navButton(m,id,label,active)).join('')+'</div>';
 const dex=current?.[0]==='Pokédex';
 const views=dex?'<div class="vsub-extra" data-dex-task-view>'+ (active==='Pokédex'?navButton(m,'Find Pokémon','Reference',active):navButton(m,'Pokédex','My progress',active))+ (active==='Find Pokémon'?navButton(m,'Find Pokémon','Reference',active):'')+'</div>':'';
 const children=current?.[2].filter(([id])=>pages.includes(id)&&(!dex||id!=='Find Pokémon'))||[];
 const menu=children.length?'<div class="vsub-extra" data-task-children aria-label="'+esc(current[1]==='Character profile'?'Character views':current[1]+' views')+'">'+children.map(([id,label])=>navButton(m,id,label,active)).join('')+'</div>':'';
 const subNav=current?.[3]&&menu?'<details class="task-disclosure" '+(active!==current[0]?'open':'')+'><summary>'+esc(current[1])+' tools</summary>'+menu+'</details>':menu;
 const other=pages.filter(r=>!handled.has(r));
 const rest=other.length?'<details class="task-disclosure" '+(other.includes(active)?'open':'')+'><summary>'+esc({Workshop:'Workshop reference',World:'World reference',Settings:'Advanced settings'}[m]||'Additional Adventure views')+'</summary><div class="vsub-extra">'+other.map(r=>navButton(m,r,r,active)).join('')+'</div></details>':'';
 const moved=m==='Adventure'&&moves[active];
 const migrated=moved?'<div class="vsub-extra">'+navButton(moved[0],moved[1],moved[0]+' → '+moved[1],null)+navButton(m,active,active,active)+'</div>':'';
 const wikiLink=m==='Adventure'?'<div class="vsub-extra" data-task-wiki>'+navButton('World','Companion wiki','Wiki: items & moves',null)+'</div>':'';
 return primary+views+subNav+migrated+rest+wikiLink;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-task-hunt-species]');
 if(b&&typeof window.v5OpenHuntingTask==='function')window.v5OpenHuntingTask(b.dataset.taskHuntSpecies);
});
sectionNavigation=function(m,active){return groups[m]?grouped(m,active):legacy(m,active)};
})();
