/* Character profile and setup hubs; underlying tools retain their original routes. */
(()=>{
'use strict';
function availableLink(label,module,route){
 return moduleTabs[module]?.includes(route)?btn('go',label,module+'|'+route):'';
}
function characterProfile(){
 const [seen,ot,shiny,alpha]=counts();
 const progress='<p><b>'+seen+'</b> seen · <b>'+ot+'</b> OT caught · <b>'+shiny+'</b> shiny · <b>'+alpha+'</b> alpha</p>';
 const links=availableLink('Pokédex progress','Adventure','Pokédex')+
  availableLink('Collections','Adventure','Collections')+
  availableLink('Profile setup','Settings','Profile setup');
 const hunter=renderers['Hunter profile'];
 return section('Character profile','Progress saved in this browser for the selected character.')+
  card('Current character','<p><b>'+esc(state.current)+'</b></p>'+progress+
   '<p class="muted">Use the character selector at the top to switch profiles. Pokédex and hunt totals are tracked separately.</p>'+
   '<div class="flex vactions">'+links+'</div>')+
  (typeof hunter==='function'?hunter():'');
}
function setupCard(title,description,route){
 const link=availableLink(title,'Settings',route);
 return link?card(title,'<p>'+description+'</p>'+link):'';
}
function profileSetup(){
 return section('Profile setup','Imports and backups for this browser.')+
  card('Selected character','<p><b>'+esc(state.current)+'</b></p><p class="muted">Personal progress and snapshots stay with the selected character. Files are not uploaded.</p>')+
  setupCard('Import game exports','Open the existing importer for official resource ZIPs or JSON, owned Pokémon, and encounter snapshots.','Game exports')+
  card('Private walkthrough',privateGuide?'<p>Walkthrough imported on this browser.</p>'+availableLink('Open Guide','Adventure','Guide'):'<p>Optional. Choose your private walkthrough JSON. It stays in this browser.</p><label>Choose private walkthrough file<input id="guideImport" type="file" accept=".json,application/json" style="width:100%;margin-top:10px"></label>')+
  setupCard('Import private assets','Add local sprite and story resources without publishing your files.','Private assets')+
  setupCard('Back up or restore progress','Save or transfer companion progress with the existing backup tools.','Backup')+
  setupCard('Review offline logs','Review a redacted text snapshot you select yourself. This does not watch the game or automatically update trackers.','Offline log review')+
  setupCard('Check artwork coverage','Check which artwork is available in this browser.','Artwork coverage');
}
for(const [route,renderer] of [['Character profile',characterProfile],['Profile setup',profileSetup]]){
 if(!moduleTabs.Settings.includes(route))moduleTabs.Settings.push(route);
 renderers[route]=renderer;
}
})();
