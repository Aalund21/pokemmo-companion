(function(){
'use strict';
// Preserve native form controls, values and validation. Suggestions never commit implicitly.
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const loose=s=>norm(s).replace(/[^\p{L}\p{N}♀♂]/gu,'');
function near(a,b){
 if(a.length<3||a.length>80||Math.abs(a.length-b.length)>1||a===b)return false;
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
 const [long,short]=a.length>b.length?[a,b]:[b,a];return long.slice(i+1)===short.slice(i);
}
const species=()=>names.map((n,i)=>({value:n,label:n,search:String(i+1)}));
function nativeSuggestions(el,rows,shared){
 const id='v5-native-'+(shared||++lookupSequence);
 let list=document.getElementById(id);
 if(!list){list=make('datalist');list.id=id;(shared?document.body:el.parentNode).append(list)}
 const update=()=>{list.replaceChildren(...[...new Set(rows().map(r=>r.value))].filter(Boolean).map(v=>{const o=make('option');o.value=v;return o}))};
 if(!list.options.length)update();
 el.setAttribute('list',id);
 return update;
}
const numericLabelOrder=new Intl.Collator(undefined,{numeric:true}).compare;
// A null result leaves suggestions to the browser when the input already matches a label.
function matches(rows,q,typos=false,typoOnly=false){
 const query=norm(q),words=query.split(/\s+/).filter(Boolean);if(!words.length)return [];
 const ask=typos?loose(query):'',found=[];
 for(const r of rows){
  const haystack=norm(r.label+' '+(r.search||'')),plain=words.every(w=>haystack.includes(w));
  if(typoOnly&&(plain||norm(r.value)===query))return null;
  if(plain){
   const label=norm(r.label),name=norm(r.label.split(' · ').at(-1));
   if(label===query||name===query){found.push({r,rank:0});continue}
   const tokens=haystack.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
   found.push({r,rank:words.every(w=>tokens.includes(w))?1:label.startsWith(query)||name.startsWith(query)?2:3});
  }else if(typos){
   const option=loose(r.value);
   if(ask&&option===ask)found.push({r,rank:0});
   else if(near(ask,option))found.push({r,rank:4});
   else if(near(ask,option.slice(0,ask.length)))found.push({r,rank:5});
  }
 }
 return found.sort((a,b)=>a.rank-b.rank||numericLabelOrder(a.r.label,b.r.label)).map(x=>x.r);
}
const done=new WeakSet();let activeLookup=null,lookupSequence=0;
// A null focusout.relatedTarget is common on iOS when tapping a button.
// Close from an actual outside pointer or keyboard focus transfer, not a transient blur.
// Keep an in-flow list visible until the form control's click lands; dismissing
// it during pointerdown moves the checkbox or submit out from under a tap.
function ownCommit(wrap,target){
 const form=wrap.closest('form'),selector='button[type="submit"],input[type="submit"],input[type="checkbox"],input[type="radio"]';
 const control=target?.closest?.(selector)||target?.closest?.('label')?.control;
 return !!(form&&control?.matches(selector)&&control.form===form);
}
document.addEventListener('change',e=>{if(activeLookup&&e.target.matches?.('input[type="checkbox"],input[type="radio"]')&&ownCommit(activeLookup.wrap,e.target))activeLookup.hide()});
document.addEventListener('pointerdown',e=>{if(activeLookup&&!activeLookup.wrap.contains(e.target)&&!ownCommit(activeLookup.wrap,e.target))activeLookup.hide()},true);
function make(tag,txt){const n=document.createElement(tag);if(txt)n.textContent=txt;return n}
function attach(control,rows,onPick,search,render=null,settings={}){
 if(done.has(control))return;done.add(control);
 const label=control.closest('label'),anchor=label||control;
 const wrap=make('div');wrap.className='v5-lookup';anchor.before(wrap);wrap.append(anchor);
 const results=make('div');results.className='v5-lookup-results';results.hidden=true;results.id='v5-lookup-'+(++lookupSequence);search.setAttribute('aria-controls',results.id);search.setAttribute('aria-expanded','false');search.autocomplete='off';search.setAttribute('autocorrect','off');search.setAttribute('autocapitalize','none');search.spellcheck=false;
 const status=make('small');status.setAttribute('role','status');status.className='v5-lookup-status';
 if(search!==control){const searchLabel=make('label','Search '+(label?.querySelector('span')?.textContent||control.getAttribute('aria-label')||control.name||'options'));searchLabel.className='vfield v5-lookup-search';searchLabel.append(search);wrap.prepend(searchLabel)}
 wrap.append(results,status);
 if(settings.native){const refresh=nativeSuggestions(search,settings.nativeRows||rows,settings.native===true?null:settings.native);if(settings.dynamic)control.form?.addEventListener('change',e=>{if(e.target!==search){refresh();if(document.activeElement===search)update()}})}
 let suppressFocus=false;
 const current={wrap,hide};
 function hide(){results.hidden=true;search.setAttribute('aria-expanded','false');status.textContent='';if(activeLookup===current)activeLookup=null}
 function update(){
  results.replaceChildren();const q=search.value.trim();if(!q){hide();return}
  const options=rows(),query=norm(q);
  if(settings.native&&!settings.typoOnly&&options.some(r=>norm(r.value)===query||norm(r.label)===query)){hide();return}
  const all=matches(options,q,!!settings.native,!!settings.typoOnly);
  if(all===null){hide();return}
  if(activeLookup&&activeLookup!==current)activeLookup.hide();activeLookup=current;
  const found=all.slice(0,settings.native?5:12);results.hidden=false;search.setAttribute('aria-expanded','true');status.textContent=all.length?all.length+(all.length===1?' matching suggestion':' matching suggestions')+(all.length>found.length?' · showing '+found.length+', type more to narrow':''):'No matching suggestions';
  if(!found.length){results.append(make('small','Try another spelling'+(search===control?' or keep your typed value.':'.')));return}
  for(const item of found){const b=make('button',item.label);b.type='button';if(render){const html=render(item);if(html){b.innerHTML=html;b.classList.add('dex-result-card');b.setAttribute('aria-label',item.label)}}b.addEventListener('click',e=>{e.preventDefault();hide();suppressFocus=true;if(search!==control)search.value='';if(e.detail!==0)search.blur();onPick(item);if(e.detail===0&&control.isConnected)search.focus({preventScroll:true});hide();suppressFocus=false});results.append(b)}
 }
 search.addEventListener('input',e=>{if(!e.isComposing)update()});
 search.addEventListener('compositionend',update);
 search.addEventListener('focus',()=>{if(!suppressFocus)update()});
 if(settings.commitExact)search.addEventListener('change',()=>{
  const query=norm(search.value),exact=rows().filter(r=>norm(r.value)===query||norm(r.label)===query);
  if(exact.length===1){hide();if(search!==control)search.value='';onPick(exact[0])}
 });
 wrap.addEventListener('keydown',e=>{if(e.key==='Escape'&&!results.hidden){e.preventDefault();e.stopPropagation();suppressFocus=true;hide();search.focus({preventScroll:true});suppressFocus=false}else if(e.key==='ArrowDown'&&e.target===search&&!results.hidden){const b=results.querySelector('button');if(b){e.preventDefault();b.focus()}}});
 wrap.addEventListener('focusout',e=>{if(e.relatedTarget&&!wrap.contains(e.relatedTarget)&&!ownCommit(wrap,e.relatedTarget))hide()});
 if(search!==control)search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.focus()}});
}
function enhanceSelect(el){
 const berryLabel=v=>/\bberry$/i.test(v)?v:v+' Berry';
 const berry=el.matches('[data-berry-plan-crop],form[data-farm-patch="plant"] select[name="berry"]');
 if(el.hasAttribute('data-v5-native-select')||el.multiple||el.size>1||(el.options.length<25&&!berry&&!el.hasAttribute('data-v5-search-select')&&!el.form?.matches('form[data-workspace-area-switch]'))||done.has(el))return;
 const search=make('input');search.type='search';search.placeholder='Type to find an option';search.autocomplete='off';search.setAttribute('data-v5-option-search','');
 attach(el,()=>Array.from(el.options).filter(o=>o.value&&!o.disabled&&!o.parentElement.disabled).map(o=>({value:o.value,label:(o.parentElement.tagName==='OPTGROUP'?o.parentElement.label+' · ':'')+(berry?berryLabel(o.textContent):o.textContent),search:o.parentElement.tagName==='OPTGROUP'?o.parentElement.label:''})),r=>{el.value=r.value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));if(el.isConnected&&el.form?.matches('form[data-workspace-area-switch]'))el.form.requestSubmit()},search,null,berry?{native:'berries',commitExact:true,nativeRows:()=>Array.from(el.options).filter(o=>o.value).map(o=>({value:berryLabel(o.value)}))}:{});
}
function areaRows(region){
 if(typeof V5Routes==='undefined')return [];
 const out=new Map();
 for(const r of V5Routes){if(region&&r.region!==region)continue;const key=r.region+'|'+r.name;if(!out.has(key))out.set(key,{id:r.id,value:r.name,label:r.region+' · '+r.name,search:r.name})}
 return [...out.values()];
}
function enhanceText(el,kind,regionName,native=false){
 if(done.has(el))return;
 const rows=kind==='species'?species:()=>areaRows(el.form?.elements.namedItem(regionName)?.value||'');
 attach(el,rows,r=>{el.value=r.value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))},el,null,native?{native:'species'}:{});
}
function enhanceNamedSpecies(el,main){
 attach(el,species,r=>{el.value=r.value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))},
  el,null,{native:'species',typoOnly:main});
}
function enhance(){
 const root=document.getElementById('content');if(!root)return;
 root.querySelectorAll('select').forEach(enhanceSelect);
 for(const f of root.querySelectorAll('form[data-vform="sighting"],form[data-event-hub="report"]')){
  const loc=f.elements.namedItem('location')||f.elements.namedItem('area'),sp=f.elements.namedItem('species')||f.elements.namedItem('label');
  if(loc)enhanceText(loc,'area','region');if(sp)enhanceText(sp,'species');
 }
 for(const f of root.querySelectorAll('form[data-vform="breed"]')){
  const el=f.elements.namedItem('species');
  if(el&&typeof names!=='undefined'){
   enhanceText(el,'species',null,true);
  }
 }
 for(const f of root.querySelectorAll('form[data-hunting-task-search]')){
  const el=f.elements.namedItem('species');
  if(el&&typeof names!=='undefined')attach(el,()=>species().map(r=>({...r,label:r.label+' · #'+r.search})),r=>{el.value=r.value;f.requestSubmit()},el,null,{native:'species',nativeRows:species});
 }
 for(const el of root.querySelectorAll('form[data-starter-dex] input[name="query"],[data-dex-compare-input]')){
  const main=el.name==='query';
  enhanceNamedSpecies(el,main);
 }
 for(const f of root.querySelectorAll('form[data-wiki-acquisition-search]')){
  const el=f.elements.namedItem('query');
  if(!el||typeof window.v5WikiNameSuggestions!=='function')continue;
  const rows=()=>window.v5WikiNameSuggestions(f.elements.namedItem('kind')?.value||'all');
  attach(el,rows,r=>{el.value=r.value;f.requestSubmit()},el,null,{native:true,dynamic:true});
 }
 for(const f of root.querySelectorAll('form[data-route-library]')){const el=f.elements.namedItem('q');if(el)attach(el,()=>areaRows(f.elements.namedItem('region')?.value||''),r=>{el.value=r.value;const region=f.elements.namedItem('region');if(region)region.value=r.label.split(' · ')[0];if(r.id)window.v5OpenAreaWorkspace?.(r.id)},el)}
 for(const f of root.querySelectorAll('form[data-pathgraph="add"]')){
  for(const name of ['from','to']){const el=f.elements.namedItem(name);if(el)enhanceText(el,'area',name+'Region')}
 }
}
const root=document.getElementById('content');if(root){new MutationObserver(enhance).observe(root,{childList:true});enhance()}
})();
