(function(){
'use strict';
// Preserve native form controls, values and validation. Suggestions never commit implicitly.
const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function matches(rows,q){
 const query=norm(q),words=query.split(/\s+/).filter(Boolean);if(!words.length)return [];
 const tokens=s=>norm(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
 const rank=r=>{const label=norm(r.label),name=norm(r.label.split(' · ').at(-1)),all=tokens(r.label+' '+(r.search||''));
  if(label===query||name===query)return 0;
  if(words.every(w=>all.includes(w)))return 1;
  if(label.startsWith(query)||name.startsWith(query))return 2;
  return 3;
 };
 return rows.filter(r=>words.every(w=>norm(r.label+' '+(r.search||'')).includes(w))).map(r=>({r,rank:rank(r)})).sort((a,b)=>a.rank-b.rank||a.r.label.localeCompare(b.r.label,undefined,{numeric:true})).map(x=>x.r);
}
const done=new WeakSet();
function make(tag,txt){const n=document.createElement(tag);if(txt)n.textContent=txt;return n}
function attach(control,rows,onPick,search,limit=12){
 if(done.has(control))return;done.add(control);
 const label=control.closest('label'),anchor=label||control;
 const wrap=make('div');wrap.className='v5-lookup';anchor.before(wrap);wrap.append(anchor);
 const results=make('div');results.className='v5-lookup-results';results.hidden=true;
 const status=make('small');status.setAttribute('role','status');status.className='v5-lookup-status';
 if(search!==control){const searchLabel=make('label','Search '+(label?.querySelector('span')?.textContent||control.getAttribute('aria-label')||control.name||'options'));searchLabel.className='vfield v5-lookup-search';searchLabel.append(search);wrap.prepend(searchLabel)}
 wrap.append(results,status);
 function hide(){results.hidden=true;status.textContent=''}
 function update(){
  results.replaceChildren();const q=search.value.trim();if(!q){hide();return}
  const all=matches(rows(),q),found=all.slice(0,limit);results.hidden=false;status.textContent=all.length?all.length+' matching suggestions'+(all.length>found.length?' · showing '+found.length+', type more to narrow':''):'No matching suggestions';
  if(!found.length){results.append(make('small','Try another spelling'+(search===control?' or keep your typed value.':'.')));return}
  for(const item of found){const b=make('button',item.label);b.type='button';b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')e.preventDefault()});b.addEventListener('click',()=>{hide();if(search!==control)search.value='';onPick(item);if(control.isConnected)(search===control?control:search).focus({preventScroll:true})});results.append(b)}
 }
 search.addEventListener('input',update);search.addEventListener('focus',update);
 wrap.addEventListener('keydown',e=>{if(e.key==='Escape'&&!results.hidden){e.preventDefault();hide();search.focus()}else if(e.key==='ArrowDown'&&e.target===search&&!results.hidden){const b=results.querySelector('button');if(b){e.preventDefault();b.focus()}}});
 wrap.addEventListener('focusout',e=>{if(!wrap.contains(e.relatedTarget))hide()});
 if(search!==control)search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.focus()}});
}
function enhanceSelect(el){
 if(el.name==='nature'||Array.from(el.options).every(o=>typeof NATURES!=='undefined'&&NATURES.includes(o.textContent.trim()))||el.multiple||el.size>1||(el.options.length<25&&!el.form?.matches('form[data-workspace-area-switch]'))||done.has(el))return;
 const search=make('input');search.type='search';search.placeholder='Type to find an option';search.autocomplete='off';search.setAttribute('data-v5-option-search','');
 attach(el,()=>Array.from(el.options).filter(o=>o.value&&!o.disabled&&!o.parentElement.disabled).map(o=>({value:o.value,label:(o.parentElement.tagName==='OPTGROUP'?o.parentElement.label+' · ':'')+o.textContent,search:o.parentElement.tagName==='OPTGROUP'?o.parentElement.label:''})),r=>{el.value=r.value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));if(el.isConnected&&el.form?.matches('form[data-workspace-area-switch]'))el.form.requestSubmit()},search);
}
function areaRows(region){
 if(typeof V5Routes==='undefined')return [];
 const out=new Map();
 for(const r of V5Routes){if(region&&r.region!==region)continue;const key=r.region+'|'+r.name;if(!out.has(key))out.set(key,{id:r.id,value:r.name,label:r.region+' · '+r.name,search:r.name})}
 return [...out.values()];
}
function enhanceText(el,kind,regionName){
 if(done.has(el))return;
 const rows=()=>kind==='species'?names.map(n=>({value:n,label:n})):areaRows(el.form?.elements.namedItem(regionName)?.value||'');
 attach(el,rows,r=>{el.value=r.value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))},el);
}
function commitText(el,r){el.value=r.value;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}
function enhanceDatalist(el){
 if(done.has(el)||!el.list)return;
 const values=Array.from(el.list.options).filter(o=>o.value&&!o.disabled).map(o=>({value:o.value,label:o.label||o.value}));
 if(!values.length)return;
 el.removeAttribute('list');attach(el,()=>values,r=>commitText(el,r),el,Infinity);
}
function enhanceCatalog(el){
 if(done.has(el)||el.readOnly||el.disabled)return;
 const name=el.name;
 let rows;
 if(['species','pokemon','boss'].includes(name))rows=()=>names.map(n=>({value:n,label:n}));
 else if(['item','ability','move'].includes(name))rows=()=>{
  const kind=name==='item'?'items':name==='move'?'moves':'species',records=typeof v5Data==='function'?v5Data(kind):null;
  if(!Array.isArray(records))return [];
  const values=name==='ability'?records.flatMap(x=>Array.isArray(x.abilities)?x.abilities.map(a=>typeof a==='string'?a:a?.name):[]):records.map(x=>x.name);
  return [...new Set(values.filter(x=>typeof x==='string'&&x.trim()))].map(n=>({value:n,label:n}));
 };
 else if(['area','location'].includes(name)&&el.form?.elements.namedItem('region'))rows=()=>areaRows(el.form.elements.namedItem('region').value);
 if(rows&&rows().length)attach(el,rows,r=>commitText(el,r),el,Infinity);
}
function enhance(){
 const root=document.getElementById('content');if(!root)return;
 root.querySelectorAll('select').forEach(enhanceSelect);
 root.querySelectorAll('input[list]').forEach(enhanceDatalist);
 for(const f of root.querySelectorAll('form[data-vform="sighting"]')){
  const loc=f.elements.namedItem('location'),sp=f.elements.namedItem('species');
  if(loc)enhanceText(loc,'area','region');if(sp)enhanceText(sp,'species');
 }
 for(const f of root.querySelectorAll('form[data-route-library]')){const el=f.elements.namedItem('q');if(el)attach(el,()=>areaRows(f.elements.namedItem('region')?.value||''),r=>{if(r.id)window.v5OpenAreaWorkspace?.(r.id)},el)}
 for(const f of root.querySelectorAll('form[data-pathgraph="add"]')){
  for(const name of ['from','to']){const el=f.elements.namedItem(name);if(el)enhanceText(el,'area',name+'Region')}
 }
 root.querySelectorAll('input[type="text"],input[type="search"],input:not([type])').forEach(enhanceCatalog);
}
const root=document.getElementById('content');if(root){new MutationObserver(enhance).observe(root,{childList:true});enhance()}
})();
