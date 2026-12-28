/* Task destinations on the original route registry. Existing links, scroll and saves are unchanged. */
(()=>{
'use strict';
const legacy=sectionNavigation;
const dexTools=[['Linked reference','Linked details'],['Official Dex','Imported reference'],['Advanced Dex','Advanced search'],['Encounters','Encounter records']];
const legacyMapRoutes=new Set(window.v5LegacyMapResearchRoutes||[]);
const wikiGroup=['Companion wiki','Wiki',[['Area browser','Find an area',true],['Walkthrough reference','Walkthrough reference'],['Route library','Area details',true],['Find items & moves','Items & moves'],['Reference','Reference library'],['Seasonal event archive','Event archive'],['Raid reference','Raid guides']]];
const groups={
 Adventure:[
  ['Guide','Guide',[['Regions','Regional progress'],['Playthrough','Guide',true]]],
  ['Pokédex','Pokédex',[['Find Pokémon','Pokédex']]],
  wikiGroup,
  ['Map','Map',[['Map atlas','Atlas'],['Locations','Area search'],['Location atlas','Location index'],['Walking & Fly','Plan a route'],['Map connections','Connections'],['Regional travel','Region travel'],['Multi-stop trips','Multi-stop'],['Timed trips','Timed trips'],['Interior layouts','Interiors'],['Town terrain evidence','Map review']],true],
  ['Hunting','Hunting',[['Hunt journal','Journal'],['Hunting resources','Hunting guides']]],
 ],
 Workshop:[
  ['Farming','Farming',[['Rock revisit timers','Rock revisit timers'],['Recovery farming loops','Recovery loops'],['Party PP farming','Party PP planning'],['Field healer review','Field healers']],true],
  ['Breeding','Breeding',[]],['Pokémon','Builds',[]],['Teams','Teams',[]],
 ],
 World:[
  ['Market','Market',[]],['Community','Leaderboard',[]],
 ],
 Settings:[
  ['Character profile','Character profile',[['Hunter profile','Hunter profile'],['Collections','Collections']]],
  ['Profile setup','Profile setup',[['Import center','Imports'],['Game exports','Game exports'],['Private assets','Private assets'],['Backup','Backup'],['Profile transfer','Profile transfer'],['Offline log review','Chat log review',true]],true],
  ['Preferences','Preferences',[]],
 ],
};
const moves={
 'Rock revisit timers':['Workshop','Farming'],'Recovery farming loops':['Workshop','Farming'],'Party PP farming':['Workshop','Farming'],'Field healer review':['Workshop','Farming'],
 'Hunter profile':['Settings','Character profile'],'Collections':['Settings','Character profile'],
};
function place(from,to,key){
 const ix=moduleTabs[from].indexOf(key);if(ix!==-1)moduleTabs[from].splice(ix,1);
 if(typeof renderers[key]==='function')add(to,key);
}
for(const route of [wikiGroup[0],'Find items & moves','Reference','Seasonal event archive','Raid reference'])place('World','Adventure',route);
for(const [route] of dexTools)place('Adventure','Settings',route);
function add(module,route){if(!moduleTabs[module].includes(route))moduleTabs[module].push(route);}
for(const [route,[dest]] of Object.entries(moves))if(moduleTabs.Adventure.includes(route))add(dest,route);
if(typeof V5HuntingTaskUI!=='undefined')renderers.Hunting=V5HuntingTaskUI.panel;
for(const route of ['Map','Hunting'])if(typeof renderers[route]==='function')add('Adventure',route);
for(const route of ['Map','Map research','Hunting','Profile setup','Character profile'])v5ReadPanels.add(route);
if(moduleTabs.Settings.includes('Character profile')){
 const tabs=moduleTabs.Settings;
 tabs.splice(tabs.indexOf('Character profile'),1);
 tabs.unshift('Character profile');
}
const journal=renderers['Hunt journal'];
if(typeof journal==='function')renderers['Hunt journal']=()=>journal().replace('data-value="Adventure|Hunter profile"','data-value="Settings|Character profile"');
const wiki=renderers['Companion wiki'];
if(typeof wiki==='function')renderers['Companion wiki']=()=>card('Find a reference','<div class="flex vactions"><button type="button" class="primary" data-wiki-area-search>Find an area</button>'+btn('go','Find items & moves','Adventure|Find items & moves')+'</div><p>Look up area trainers, Pokémon, NPCs, items and exits, or search by item or move.</p>')+wiki();
document.addEventListener('click',e=>{if(e.target.closest('[data-wiki-area-search]'))window.v5OpenCompactSearch?.()});

const navButton=(m,route,label,active)=>btn('go',label,m+'|'+route,active===route?'active':'');
function grouped(m,active){
 const pages=[...new Set(moduleTabs[m])], available=groups[m]?.filter(([route])=>pages.includes(route));
 if(!available?.length)return legacy(m,active);
 const handled=new Set(available.flatMap(([route,,children])=>[route,...children.map(([id])=>id)]));
 if(m==='Adventure')for(const route of Object.keys(moves))handled.add(route);
 const mapDetail=m==='Adventure'&&active==='Route library'&&V().ui.routeLibraryV5?.focusMode==='map';
 const current=available.find(([id,,children])=>mapDetail?id==='Map':id===active||children.some(([r])=>r===active));
 const primary='<div class="vsub-primary" data-task-nav="'+esc(m)+'">'+available.map(([id,label])=>navButton(m,id,label,(id==='Guide'||id==='Companion wiki'||id==='Map')&&current?.[0]===id?id:id==='Pokédex'&&active==='Find Pokémon'?'Pokédex':active)).join('')+'</div>';
 if(m==='Adventure'&&['Playthrough','Route library','Map'].includes(active))return primary;
 const dex=current?.[0]==='Pokédex';
 const children=current?.[2].filter(([id,,hidden])=>pages.includes(id)&&!hidden&&(!dex||id!=='Find Pokémon')&&(m!=='Adventure'||!legacyMapRoutes.has(id)||id===active))||[];
 const menu=children.length?'<div class="vsub-extra" data-task-children aria-label="'+esc(current[1]==='Character profile'?'Character views':current[1]+' views')+'">'+children.map(([id,label])=>navButton(m,id,label,active)).join('')+'</div>':'';
 const subNav=current?.[3]&&menu?'<details class="task-disclosure" '+(active!==current[0]&&!(dex&&active==='Find Pokémon')?'open':'')+'><summary>'+esc(current[1])+' tools</summary>'+menu+'</details>':menu;
 const settingsDex=m==='Settings'?dexTools.filter(([id])=>pages.includes(id)):[];
 settingsDex.forEach(([id])=>handled.add(id));
 const other=pages.filter(r=>!handled.has(r)&&(m!=='Adventure'||!legacyMapRoutes.has(r)||r===active));
 const rest=other.length?'<details class="task-disclosure" '+(other.includes(active)?'open':'')+'><summary>'+esc({Workshop:'Workshop reference',World:'World reference',Settings:'Advanced settings'}[m]||'Additional Adventure views')+'</summary><div class="vsub-extra">'+other.map(r=>navButton(m,r,r,active)).join('')+'</div></details>':'';
 const moved=m==='Adventure'&&moves[active];
 const migrated=moved?'<div class="vsub-extra">'+navButton(moved[0],moved[1],moved[0]+' → '+moved[1],null)+navButton(m,active,active,active)+'</div>':'';
 if(m==='Settings'){
  const setup=available.find(([id])=>id==='Profile setup')?.[2].filter(([id,,hidden])=>!hidden&&pages.includes(id))||[];
  const tools=[...setup,...settingsDex,...other.map(id=>[id,id])];
  const shelf=tools.length?'<details class="task-disclosure" data-settings-tools '+(tools.some(([id])=>active===id)?'open':'')+'><summary>More tools</summary><div class="vsub-extra" aria-label="Settings tools">'+tools.map(([id,label])=>navButton(m,id,label,active)).join('')+'</div></details>':'';
  return primary+(current?.[0]==='Character profile'?subNav:'')+shelf;
 }
 return primary+subNav+migrated+rest;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-task-hunt-species]');
 if(b&&typeof window.v5OpenHuntingTask==='function')window.v5OpenHuntingTask(b.dataset.taskHuntSpecies);
});
sectionNavigation=function(m,active){return groups[m]?grouped(m,active):legacy(m,active)};
})();
