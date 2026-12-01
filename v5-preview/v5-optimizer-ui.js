(function(){
'use strict';
const stats=['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'],items=['Power Weight','Power Bracer','Power Belt','Power Lens','Power Band','Power Anklet'],nameItem=i=>i===-1?'None':i===-2?'Everstone':items[i],number=(k,l,v)=>field(k,l,v,'number','min="0" required');
function tree(t){if(t.kind==='owned'||t.kind==='market')return '<li>'+(t.kind==='market'?'Buy for '+money(t.price)+' · ':'Owned · ')+esc(t.name)+' · '+esc(t.gender===-1?'Genderless / Ditto':t.gender===1?'Female':'Male')+' · '+esc(t.ivs.join('/'))+' · '+esc(t.nature)+' · ID '+esc(t.id)+'</li>';return '<li><b>'+esc(t.species)+'</b> · '+esc(t.gender===null?'Any final gender':t.gender===1?'Select female':'Select male')+' · '+esc(t.guaranteed.map(i=>stats[i]).join(', '))+(t.nature?' · '+esc(t.nature):'')+'<br>Parent items: '+esc(t.items.map(nameItem).join(' / '))+' · subtotal '+money(t.cost)+'<ul>'+t.parents.map(tree).join('')+'</ul></li>'}
// Original responsive visual tree; source inspiration: Mieszko's community breeding guide.
// Node paths match projectSteps, while status remains read-only.
// Shared palette: every Power item matches its corresponding IV.
const breedColors=['#147d52','#aa3939','#a85b22','#7951a0','#947016','#23649c'],breedShort=['HP','Atk','Def','SpA','SpD','Spe'],natureColor='#087c91',neutralBreedColor='#465365';
const heldColor=i=>Number.isInteger(i)&&i>=0&&i<6?breedColors[i]:i===-2?natureColor:neutralBreedColor;
function heldBadge(i){
 const name=i===null?'Final result':nameItem(i)||'Unknown item';
 return '<span style="display:inline-block;padding:3px 8px;margin:2px;border-radius:5px;background:'+heldColor(i)+';color:white;font-size:12px;font-weight:bold">'+esc(name)+'</span>';
}
function breedingColorLegend(){
 return '<div style="display:flex;flex-wrap:wrap;gap:5px;margin:8px 0">'+items.map((n,i)=>heldBadge(i)).join('')+heldBadge(-2)+heldBadge(-1)+'</div>';
}
function pairingGenderNotice(t,reference){
 if(t.kind!=='breed')return '';
 const [a,b]=t.parents,refs=reference||[],ditto=p=>refs.find(x=>x.id===p.speciesId)?.egg_groups?.includes('ditto')===true;
 const nm=p=>p.kind==='breed'?p.species:p.name,gender=p=>p.gender===1?'Female':p.gender===0?'Male':p.gender===-1?'Genderless':'Not selected';
 let family='Family rule needs review against imported species data.';
 if(ditto(a)!==ditto(b))family=nm(ditto(a)?b:a)+' (non-Ditto parent) determines the offspring family.';
 else if(!ditto(a)&&!ditto(b)&&[a.gender,b.gender].includes(1)&&[a.gender,b.gender].includes(0))family=nm(a.gender===1?a:b)+' (female parent) determines the offspring family.';
 const select=t.gender===null?'Final gender unrestricted in this plan.':t.gender===1?'Select FEMALE for this offspring.':t.gender===0?'Select MALE for this offspring.':'Review genderless offspring.';
 const price=Number.isFinite(t.genderFee)?' Modeled gender fee: '+money(t.genderFee)+'.':' Gender fee not recorded.';
 const tag=p=>'<span style="display:inline-block;border:1px solid currentColor;border-radius:4px;padding:2px 6px;font-weight:bold">'+esc((p.gender===1?'♀ ':p.gender===0?'♂ ':'')+gender(p))+'</span>';
 return '<div style="border:1px solid #8885;border-radius:6px;padding:8px"><p>Parent A '+tag(a)+' · Parent B '+tag(b)+'</p><p><b>Both parents are consumed.</b> '+esc(family)+'</p><p><b>'+esc(select)+'</b>'+esc(price)+' Verify the in-game selection before confirming the breed.</p></div>';
}
function breedingMoveName(id){return (v5Data('moves')||[]).find(x=>x.id===id)?.name||'Move #'+id;}
function plannedMoveNotice(t){
 if(t.requiredMove==null)return '';
 const carriers=t.parents.map((p,i)=>p.requiredMove===t.requiredMove?'Parent '+(i?'B':'A'):null).filter(Boolean);
 return '<p><b>Required egg move: '+esc(breedingMoveName(t.requiredMove))+'</b> · '+esc(carriers.join(' / ')||'Donor unresolved')+'. Confirm the donor knows the move and check the daycare preview.</p>';
}
function plannedPairInstructions(t){
 if(t.kind!=='breed')return '';
 const parentValue=(p,i)=>p.kind==='breed'?(p.guaranteed.includes(i)?31:null):p.ivs?.[i]??null;
 const rows=t.parents.map((p,j)=>{
  const held=t.items[j],name=p.kind==='breed'?p.species:p.name,iv=held>=0?parentValue(p,held):null;
  const note=held>=0?(iv===null?'Exact inherited IV not established':stats[held]+' = '+iv+' passed from this parent'):held===-2?(p.nature?p.nature+' nature passed':'Parent nature not established'):'No forced IV or nature from an item';
  return '<div class="vrow"><div><b>'+esc('Parent '+(j===0?'A':'B')+' · '+name)+'</b><small>'+esc(note)+'</small></div>'+heldBadge(held)+'</div>';
 });
 const shared=t.guaranteed.filter(i=>parentValue(t.parents[0],i)===31&&parentValue(t.parents[1],i)===31);
 const forced=t.guaranteed.filter(i=>!shared.includes(i)&&t.items.some((item,j)=>item===i&&parentValue(t.parents[j],i)===31));
 const unknown=t.guaranteed.filter(i=>!shared.includes(i)&&!forced.includes(i));
 const tags=arr=>arr.map(i=>'<span style="display:inline-block;margin:2px;padding:3px 7px;border-radius:4px;color:white;background:'+breedColors[i]+'">'+esc(stats[i]+' 31')+'</span>').join('');
 return '<div style="border:1px solid #8885;border-radius:8px;padding:8px;margin:8px 0">'+pairingGenderNotice(t,v5Data('species')||[])+plannedMoveNotice(t)+rows.join('')+'<p><b>Shared perfect IVs</b> '+(shared.length?tags(shared):'None')+'</p><p><b>Additional perfect IVs forced by items</b> '+(forced.length?tags(forced):'None')+'</p>'+(unknown.length?'<p>Review unresolved guarantee: '+tags(unknown)+'</p>':'')+'<p><b>Nature:</b> '+esc(t.nature||'Not guaranteed')+' · <b>Offspring gender:</b> '+esc(t.gender===null?'Any':t.gender===1?'Female':t.gender===0?'Male':'Genderless')+'</p></div>';
}
function pairingChecklist(t){
 const rows=compactPairRows(t);
 return rows.length?'<details><summary>Color-matched pairing instructions ('+rows.length+' steps)</summary>'+breedingColorLegend()+rows.map(n=>'<details><summary>Step '+n.number+' · '+esc(n.node.species)+'</summary>'+plannedPairInstructions(n.node)+pairHandoff(n,rows)+'</details>').join('')+'</details>':'';
}
function visualBreedingTree(root,progress=null){
 const nodes=[],edges=[],statuses=new Map((progress?.rows||[]).map((x,i)=>[x.id,{...x,number:i+1}]));
 const colors=breedColors,short=breedShort;
 let leaf=0,step=0,maxDepth=0;
 function visit(t,id,depth,held){
  if(!t||depth>12||nodes.length>=511||!['breed','owned','market'].includes(t.kind))throw Error('Invalid visual tree');
  const n={t,id,depth,held,x:0,number:null};nodes.push(n);maxDepth=Math.max(maxDepth,depth);
  if(t.kind==='breed'){
   if(!Array.isArray(t.parents)||t.parents.length!==2||!Array.isArray(t.items)||t.items.length!==2)throw Error('Invalid pairing');
   const children=t.parents.map((p,i)=>visit(p,id+'.'+i,depth+1,t.items[i]));n.x=(children[0].x+children[1].x)/2;n.number=++step;children.forEach(c=>edges.push([n,c]));
  }else n.x=leaf++;
  return n;
 }
 visit(root,'root',0,null);
 const w=Math.max(250,leaf*230+16),h=(maxDepth+1)*160+16,X=n=>n.x*230+123,Y=n=>n.depth*160+8;
 const line=(x,y,value,size=12,color='#e8edf3',weight='normal')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-weight="'+weight+'" text-anchor="middle">'+esc(String(value))+'</text>';
 const clipText=(v,n=27)=>String(v??'Unknown').length>n?String(v).slice(0,n-1)+'…':String(v??'Unknown');
 const body=nodes.map(n=>{
  const t=n.t,x=X(n),y=Y(n),breed=t.kind==='breed',p=statuses.get(n.id),status=breed?(p?.record?(p.record.matches?'Confirmed match':'Unexpected offspring'):p?(p.ready?'Ready for review':'Waiting'):'Planned'):(t.kind==='owned'?'Owned parent':'Market parent');
  const border=p?.record?(p.record.matches?'#51c695':'#e78b78'):p?.ready?'#e6b76b':'#63768b';
  const gender=t.gender===null?'Any gender':t.gender===1?'Female':t.gender===0?'Male':'Genderless';
  const name=breed?t.species:t.name,iv=breed?short.map((_,i)=>t.guaranteed.includes(i)?31:null):t.ivs;
  const cost=breed?'Branch: '+money(t.cost):t.kind==='market'?'Purchase: '+money(t.price):'Owned · opportunity cost '+money(t.opportunityCost??0);
  const local=breed&&Number.isFinite(t.itemCost)&&Number.isFinite(t.genderFee)?'Items + gender: '+money(t.itemCost+t.genderFee):'';
  const item=n.held===null?'Final result':('Hold: '+nameItem(n.held));
  return '<g><title>'+esc([name,gender,status,item,cost,local,t.nature||'Nature not guaranteed'].join(' · '))+'</title><rect x="'+(x-106)+'" y="'+y+'" width="212" height="136" rx="8" fill="#253345" stroke="'+border+'" stroke-width="2"/>'+line(x,y+15,breed?'Step '+n.number+' · '+status:status,11,'#cdd8e4','bold')+line(x,y+32,clipText(name),13,'#fff','bold')+line(x,y+47,gender+' · '+clipText(t.nature||(breed?'Nature not forced':'Unknown'),17),10)+short.map((label,i)=>{const xx=x-96+i*32,value=iv?.[i];return '<rect x="'+xx+'" y="'+(y+54)+'" width="30" height="30" rx="3" fill="'+(value==null?'#465365':colors[i])+'"/>'+line(xx+15,y+65,label,9,'#fff')+line(xx+15,y+79,value==null?'?':value,12,'#fff','bold')}).join('')+'<rect x="'+(x-96)+'" y="'+(y+87)+'" width="192" height="17" rx="4" fill="'+heldColor(n.held)+'"/>'+line(x,y+99,clipText(item,31),11,'#fff','bold')+line(x,y+113,clipText(cost,33),10)+line(x,y+127,local,10)+'</g>';
 }).join('');
 return '<div style="overflow:auto;max-width:100%;border:1px solid #8888;border-radius:8px" tabindex="0" aria-label="Scrollable breeding tree"><svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Breeding tree: final offspring at top, starting parents below" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" style="display:block;max-width:none;background:#182333">'+edges.map(([a,b])=>{const x=X(a),y=Y(a)+136,xx=X(b),yy=Y(b);return '<path d="M'+x+' '+y+'V'+(y+12)+'H'+xx+'V'+yy+'" fill="none" stroke="'+heldColor(b.held)+'" stroke-width="2.5"/>'}).join('')+body+'</svg></div>';
}
// Compact, one-step-at-a-time view. Artwork stays in the existing private asset store.
let compactTreeSequence=0;
// The tree's stable postorder IDs identify exactly which later pairing consumes each offspring.
function pairHandoff(row,rows){
 const t=row.node,gender=g=>g===1?'♀ Female':g===0?'♂ Male':g===-1?'Genderless':'Any gender';
 if(row.id==='root')return '<p><b>Final offspring — retain this Pokémon.</b> '+esc(t.gender===null?'No gender restriction in this breeding plan.':'Required final gender: '+gender(t.gender)+'.')+' Review any evolution or additional build requirements separately.</p>';
 const cut=row.id.lastIndexOf('.'),parent=rows.find(x=>x.id===row.id.slice(0,cut)),slot=Number(row.id.slice(cut+1));
 if(!parent||![0,1].includes(slot))return '<p>Next use unresolved; review this branch before breeding.</p>';
 const other=parent.node.parents[1-slot],held=parent.node.items[slot],partner=other.kind==='breed'?other.species:other.name;
 const target=parent.node.species,ref=(v5Data('species')||[]),ditto=ref.find(x=>x.id===other.speciesId)?.egg_groups?.includes('ditto')===true;
 const role=ditto?'This offspring supplies the non-Ditto family.':t.gender===1&&other.gender===0?'This offspring supplies the female family.':t.gender===0&&other.gender===1?'The female partner supplies the family.':'Confirm gender and compatibility before continuing.';
 return '<div style="border:1px solid #8885;border-radius:8px;padding:8px;margin:8px 0"><b>Keep for Step '+parent.number+' — Parent '+(slot?'B':'A')+'</b><p>Select '+esc(gender(t.gender))+' now. Later, pair this offspring with '+esc(gender(other.gender)+' '+partner)+' to produce '+esc(target)+'.</p><p>Held item at that later pairing: '+heldBadge(held)+'</p><small>'+esc(role)+' Both will be consumed in that later pairing, not now.</small></div>';
}
function actualOffspringDifferences(t,record){
 if(!record)return '';
 const a=record.offspring||{},g=x=>x===1?'Female':x===0?'Male':x===-1?'Genderless':'Any',issues=[];
 if(t.speciesId!==a.speciesId)issues.push('Species: expected '+t.species+', recorded '+(a.name||'unknown'));
 if(t.gender!==null&&t.gender!==a.gender)issues.push('Gender: expected '+g(t.gender)+', recorded '+g(a.gender));
 if(t.nature&&t.nature!==a.nature)issues.push('Nature: expected '+t.nature+', recorded '+(a.nature||'unknown'));
 if(t.requiredMove!=null&&!a.moveIds?.includes(t.requiredMove))issues.push('Required egg move missing: '+breedingMoveName(t.requiredMove));
 for(const i of t.guaranteed||[])if(a.iv?.[i]!==31)issues.push(stats[i]+': expected 31, recorded '+(a.iv?.[i]??'unknown'));
 return issues.length?'<div style="border:1px solid #c47853;border-radius:8px;padding:8px"><b>Unexpected offspring — review before continuing</b>'+issues.map(x=>'<p>'+esc(x)+'</p>').join('')+'<p>Do not use this offspring as the planned parent without reviewing a new plan. Dependent steps remain locked by the existing progress rules.</p></div>':record.matches===true?'<p>Recorded offspring matches the planned species, selected gender, nature, required egg move (if selected) and guaranteed IVs.</p>':'<p>Recorded result is not confirmed as a match; review the saved record.</p>';
}
function compactPairRows(root,progress=null){
 const out=[],by=new Map((progress?.rows||[]).map(x=>[x.id,x]));
 function visit(n,id,depth){if(!n||depth>12||!['breed','owned','market'].includes(n.kind))throw Error('Invalid breeding tree');if(n.kind!=='breed')return;if(n.parents?.length!==2||n.items?.length!==2)throw Error('Invalid pairing');n.parents.forEach((p,i)=>visit(p,id+'.'+i,depth+1));if(out.length>=255)throw Error('Too many steps');const p=by.get(id);out.push({id,node:n,number:out.length+1,status:p?.record?(p.record.matches?'Confirmed match':'Unexpected offspring'):p?(p.ready?'Ready for review':'Waiting on prior steps'):'Planned',ready:p?.ready===true,record:p?.record||null});}
 visit(root,'root',0);return out;
}
function compactArtwork(node,held){
 if(typeof V5ArtUI==='undefined')return '';
 const reference=(v5Data('species')||[]).find(x=>x.id===node.speciesId);
 // Optimizer only plans ordinary base forms. Use confirmed normal mappings, never filename guesses.
 const pokemon=reference?V5ArtUI.rosterSprite(reference,{form_id:0,shiny:false}):'';
 const name=nameItem(held),matches=held>=0||held===-2?(v5Data('items')||[]).filter(x=>String(x.name).trim().toLowerCase()===String(name).toLowerCase()):[];
 const item=matches.length===1?V5ArtUI.item(matches[0]):'';
 return (pokemon||item)?'<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11px"><div style="max-width:68px;overflow-wrap:anywhere">'+pokemon+'</div>'+(item?'<div style="max-width:100%;overflow-wrap:anywhere">'+item+'</div>':'')+'</div>':'';
}
function compactPairCard(row,artwork=false,rows=[row]){
 const t=row.node;
 const gender=p=>p.gender===1?'Female':p.gender===0?'Male':p.gender===null?'Any gender':'Genderless';
 const statCells=p=>breedShort.map((label,i)=>{const v=p.kind==='breed'?(p.guaranteed.includes(i)?31:null):p.ivs?.[i];return '<div style="background:'+(v==null?neutralBreedColor:breedColors[i])+';color:white;border-radius:4px;padding:4px 1px;text-align:center;min-width:0"><span style="display:block;font-size:10px">'+label+'</span><b>'+(v==null?'?':esc(v))+'</b></div>'}).join('');
 const statGrid=p=>'<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px">'+statCells(p)+'</div>';
 const parents=t.parents.map((p,i)=>'<div style="border:1px solid #8885;border-radius:8px;padding:8px;min-width:0"><b>'+esc('Parent '+(i?'B':'A')+' · '+(p.kind==='breed'?p.species:p.name))+'</b><small>'+esc(gender(p)+' · '+(p.nature||'Nature not guaranteed')+' · '+(p.kind==='breed'?'Prior offspring':p.kind==='owned'?'Owned':'Market'))+'</small>'+statGrid(p)+'<p>'+heldBadge(t.items[i])+'</p>'+(artwork?compactArtwork(p,t.items[i]):'')+'</div>').join('');
 return '<p><b>Step '+row.number+' · '+esc(row.status)+'</b></p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:8px">'+parents+'</div><div style="text-align:center;margin:6px">↓</div><div style="border:1px solid #8885;border-radius:8px;padding:8px"><b>'+esc('Planned offspring · '+t.species)+'</b><small>'+esc(gender(t)+' · '+(t.nature||'Nature not guaranteed'))+'</small>'+statGrid(t)+(artwork?compactArtwork(t,null):'')+'<p>'+esc('Branch total '+money(t.cost))+(Number.isFinite(t.itemCost)&&Number.isFinite(t.genderFee)?' · '+esc('This pairing items + gender '+money(t.itemCost+t.genderFee)):'')+'</p></div>'+plannedPairInstructions(t)+pairHandoff(row,rows)+actualOffspringDifferences(t,row.record)+(row.record?'<p>Recorded actual offspring: '+esc(row.record.offspring?.iv?.join('/')||'IVs unavailable')+' · '+esc(row.status)+'</p>':'');
}
function compactTreePanel(t,p=null){
 const rows=compactPairRows(t,p?V5Optimizer.stepProgress(p):null);if(!rows.length)return '';
 const id='v5-compact-breed-'+(++compactTreeSequence),owner=state.current,first=rows.findIndex(x=>x.ready),initial=first<0?0:first;
 // Keep a single selected pairing mounted. Large saved trees do not load every sprite.
 queueMicrotask(()=>{const el=document.getElementById(id);if(!el||state.current!==owner)return;const sel=el.querySelector('select'),body=el.querySelector('[data-compact-breed-body]'),art=el.querySelector('[data-compact-breed-art]'),prev=el.querySelector('[data-compact-breed-prev]'),next=el.querySelector('[data-compact-breed-next]');let active=false;
  const draw=()=>{if(!el.isConnected||state.current!==owner)return;const i=Number(sel.value);if(!rows[i])return;body.innerHTML=compactPairCard(rows[i],art.checked,rows);prev.disabled=i===0;next.disabled=i===rows.length-1;active=true;};
  const shift=d=>{const i=Number(sel.value)+d;if(rows[i]){sel.value=String(i);draw()}};
  el.addEventListener('toggle',()=>{if(el.open&&!active)draw()});sel.addEventListener('change',draw);art.addEventListener('change',draw);prev.addEventListener('click',()=>shift(-1));next.addEventListener('click',()=>shift(1));if(el.open)draw();
 });
 return '<details id="'+id+'"><summary>Mobile pairing view · '+rows.length+' steps</summary><p>One pairing at a time; no horizontal tree scrolling. Starts at the next reviewable step in a saved plan when available. Read-only: actual breeding is recorded separately.</p><label>Pairing<select>'+rows.map((x,i)=>'<option value="'+i+'" '+(i===initial?'selected':'')+'>'+esc('Step '+x.number+' · '+x.node.species+' · '+x.status)+'</option>').join('')+'</select></label><div style="display:flex;gap:8px"><button type="button" data-compact-breed-prev>Previous</button><button type="button" data-compact-breed-next>Next</button></div><label class="check"><input type="checkbox" data-compact-breed-art>Show private linked Pokémon sprites and exact item icons</label><div data-compact-breed-body></div></details>';
}
function visualTreePanel(t,p=null){
 return '<details><summary>Visual breeding tree</summary><p>Scroll horizontally for large plans. Final offspring at the top; starting parents below. Read the step numbers from lowest to highest. Colored IV cells show parent values or guaranteed target values; ? is not guaranteed, not zero. Each held item matches its IV color; cyan is Everstone and gray means no item. Colored connectors identify the held item, not a guaranteed offspring stat. Each held item belongs to the node that will consume it in the next pairing. Branch totals include prior steps, so do not add them together. Progress is based only on manually recorded actual offspring.</p>'+breedingColorLegend()+visualBreedingTree(t,p?V5Optimizer.stepProgress(p):null)+'</details>'+compactTreePanel(t,p)+pairingChecklist(t);
}
const projects=()=>V().drafts.savedBreedingPlansV5??=[];
function search(f){const list=v5Data('owned')?.records||[],ref=v5Data('species')||[];const pool=V5Optimizer.availableParents(list,f.useMarket===true?market():[],projects());const result=V5Optimizer.optimize({records:pool.records,reference:ref,targetId:Number(f.target),generations:Number(f.generations??2),maxParents:Number(f.maxParents??24),selection:f.selection||'diverse',budget:f.budget==null||f.budget===''?null:f.budget,listings:pool.listings,wanted:stats.map((_,i)=>i).filter(i=>f['iv'+i]===true),nature:(f.nature||'').trim(),requiredMove:f.requiredMove==null||f.requiredMove===''?null:Number(f.requiredMove),costs:{brace:f.brace,stone:f.stone,gender:f.gender??5000,maleGender:f.maleGender??f.gender??5000,femaleGender:f.femaleGender??f.gender??5000,parent:f.parent,finalGender:f.finalFee===''?undefined:f.finalFee},finalGender:f.finalGender==null||f.finalGender===''?null:Number(f.finalGender),protectedIds:V().protectedV5||[]});return {...result,reserved:pool.reserved,reservedListings:pool.reservedListings}}
function syncProject(p,enable=false){
 const d=V().drafts.supplyV5??={stock:[],requests:[]};
 d.requests=V5Supply.syncBreedingRequest(d.requests,p,v5Data('items')||[],{enable});
}
function projectSupplies(p){
 if(typeof V5Supply==='undefined')return '';
 const d=V().drafts.supplyV5,linked=d?.requests.some(x=>x.source===V5Supply.projectSource(p)),needs=V5Supply.remainingBreedingNeeds(p),totals=new Map();
 for(const x of needs)totals.set(x.name,(totals.get(x.name)||0)+x.qty);
 return '<h3>Outstanding breeding items</h3><p>'+esc([...totals].map(([name,qty])=>name+' × '+qty).join(' · ')||'No planned breeding items remaining')+'</p><p>Forecast of unfinished steps only, including steps blocked by unexpected offspring. Review whether the rest of the plan is still usable. Market purchases and gender fees are not included. Selected evolution items are included in linked requests; review their exact IDs and update stock manually. Stock is not automatically reduced; update actual stock after using items.</p><button type="button" data-breed-supply="'+esc(p.id)+'">'+(linked?'Refresh linked supply request':'Link remaining items to Supply list')+'</button>'+(d?.requests.some(x=>x.source==='breeding')?'<p>Warning: an older standalone breeding estimate is still in Supply list. Remove it if it duplicates this project.</p>':'');
}
function evolutionPanel(p){
 if(typeof V5Reference==='undefined')return '';
 const reference=v5Data('species')||[],I=V5Reference.index(reference,v5Data('items')||[],v5Data('moves')||[]),r=V5Optimizer.evolutionRoutes(p,reference),selected=V5Optimizer.selectedEvolution(p,reference),progress=V5Optimizer.stepProgress(p);
 const key=selected.path?V5Optimizer.evolutionKey(selected.path):null,root=p.completedSteps?.find(x=>x.stepId==='root'),actual=p.evolutionCompletion;
 let h='<h3>Evolution to requested species</h3><p>'+esc(r.status)+(r.limited?' · Search bounded':'')+' · '+esc(selected.status)+'</p>';
 if(r.from!==r.target)h+=r.paths.map((path,i)=>'<details><summary>Evolution option '+(i+1)+' · '+path.steps.length+' steps · '+esc(path.genders.map(g=>g===0?'Male':'Female').join(' / '))+(V5Optimizer.evolutionKey(path)===key?' · Selected':'')+'</summary>'+path.steps.map(s=>'<p>'+esc((I.sp.get(s.from)?.name||'#'+s.from)+' → '+(I.sp.get(s.to)?.name||'#'+s.to)+' · '+V5Reference.evolutionText(s.record,I))+'</p>').join('')+(!actual?'<button type="button" data-breed-evolution-select="'+esc(JSON.stringify([p.id,V5Optimizer.evolutionKey(path)]))+'">Select this evolution route</button>':'')+'</details>').join('');
 if(p.evolutionPath&&!actual)h+='<p>Selected route item requirements: '+esc(V5Supply.remainingEvolutionNeeds(p).map(x=>(I.it.get(x.id)?.name||'Unresolved item #'+x.id)+' × '+x.qty).join(' · ')||'No explicit item requirements')+'</p>';
 if(actual)h+='<p>Final evolution recorded: '+esc(timeText(actual.at))+' · '+money(actual.cash)+' evolution cash · '+money(progress.actualCash+actual.cash)+' total recorded cash.</p><button type="button" data-breed-evolution-undo="'+esc(p.id)+'">Correct evolution record</button>';
 else if(progress.complete&&selected.path?.steps.length&&root)h+='<form data-breed-evolution-complete="1"><input type="hidden" name="projectId" value="'+esc(p.id)+'"><p>Import the evolved Pokémon with object ID '+esc(root.offspring.id)+'.</p>'+field('at','Actual evolution time',dt(Date.now()),'datetime-local','required')+field('cash','Actual evolution cash (not already recorded)','','number','required min="0" max="1000000000" step="1"')+'<label class="check"><input type="checkbox" name="confirmed" required>Confirmed this offspring evolved to the requested species along the selected route</label><button type="submit">Record final evolution</button></form>';
 return h+'<p>Exported relationships only. Confirm all conditions in game. Selected item requirements are estimates; trade-held items may not be consumed. No evolution is performed automatically.</p>';
}
function costPanel(p){
 const x=V5Optimizer.projectCosts(p),fmt=v=>v===null?'Unknown':money(v),variance=x.breedingVariance===null?'Unknown':(x.breedingVariance>0?'+':'')+money(x.breedingVariance);
 return '<h3>Project costs</h3><div class="vrow"><span>Original modeled breeding cost</span><b>'+fmt(x.originalModeled)+'</b></div><div class="vrow"><span>Estimated breeding cash / item value</span><b>'+fmt(x.estimatedBreedingCash)+'</b></div><div class="vrow"><span>Owned-parent opportunity cost (not cash)</span><b>'+fmt(x.opportunityCost)+'</b></div><div class="vrow"><span>Actual breeding + evolution cash</span><b>'+fmt(x.actualCash)+'</b></div><div class="vrow"><span>Actual minus estimated cash on recorded breeds</span><b>'+variance+'</b></div><div class="vrow"><span>Remaining modeled breeding cash</span><b>'+fmt(x.remainingBreedingCash)+'</b></div><div class="vrow"><span>Remaining evolution cash estimate</span><b>'+fmt(x.remainingEvolutionCash)+'</b></div><div class="vrow"><span>Projected final cash total</span><b>'+fmt(x.projectedCash)+'</b></div><p>Item estimates assume entered purchase prices even if already owned; actual cash can differ. Market parent costs are assigned to the step using the parent. '+(x.estimatedBreedingCash===null?'Older snapshots lack component prices; original modeled total is preserved. ':'')+(x.blocked?'Unexpected offspring: remaining plan may not be feasible, so final projection is withheld. ':'')+'Do not count the same purchase twice or treat this estimate as a live market quote.</p>'+(p.evolutionPath&&!p.evolutionCompletion?'<form data-breed-evolution-estimate="1"><input type="hidden" name="projectId" value="'+esc(p.id)+'">'+field('cash','Estimated total remaining evolution cash (blank = unknown)',p.evolutionCashEstimate??'','number','min="0" max="1000000000" step="1"')+'<button type="submit">Save evolution cash estimate</button></form>':'');
}
function progressPanel(p){
 const r=V5Optimizer.stepProgress(p),handoffs=compactPairRows(p.tree,r),records=v5Data('owned')?.records||[],opts=records.filter(x=>x.form_id===0).map(x=>[x.object_id,x.species_name+' · '+x.iv.join('/')+' · ID '+x.object_id]);
 return '<h3>Actual breeding progress</h3><p>'+r.completed+'/'+p.steps+' steps recorded · '+r.matched+' matching predicted offspring · '+money(r.actualCash)+' actual cash spent so far. Original modeled total '+money(p.cost)+' includes opportunity costs; it is not a cash-only budget. '+(r.complete?'All planned steps recorded; any evolution to the requested species is separate.':'')+'</p><p>Import a new inventory after breeding, select the actual offspring, and confirm both parents were used. Market parents require their actual Pokémon object IDs, not listing references. Count purchase costs only once in actual cash. Unexpected offspring are recorded but cannot unlock dependent planned steps.</p>'+r.rows.map((s,i)=>'<details><summary>Step '+(i+1)+' · '+esc(s.node.species)+' · '+(s.record?(s.record.matches?'Confirmed match':'Unexpected offspring'):s.ready?'Ready for review':'Waiting on prior steps')+'</summary><p>Parents: '+esc(s.parents.map(x=>x.name+' ('+x.kind+' '+x.id+')').join(' + '))+' · '+esc(s.node.items.map(nameItem).join(' / '))+'</p>'+plannedPairInstructions(s.node)+pairHandoff(handoffs[i],handoffs)+actualOffspringDifferences(s.node,s.record)+(s.record?'<p>'+esc(s.record.offspring.name+' · '+s.record.offspring.id+' · '+s.record.offspring.iv.join('/')+' · '+timeText(s.record.at))+' · '+money(s.record.cash)+'</p><button type="button" data-breed-step-undo="'+esc(JSON.stringify([p.id,s.id]))+'">Remove actual step record</button>':s.ready&&opts.length?'<form data-breed-step="1"><input type="hidden" name="projectId" value="'+esc(p.id)+'"><input type="hidden" name="stepId" value="'+esc(s.id)+'">'+select('offspringId','Actual offspring from latest import',[[ '', 'Choose offspring'],...opts],'')+s.parents.map((x,j)=>x.kind==='market'?field('market'+j,'Actual purchased parent '+(j+1)+' object ID','','text','required maxlength="150"'):'').join('')+field('at','Actual completion time',dt(Date.now()),'datetime-local','required')+field('cash','Actual cash spent for this step','','number','required min="0" max="1000000000" step="1"')+'<label class="check"><input type="checkbox" name="confirmed" required>Confirmed these exact parents were consumed to produce this offspring</label><button type="submit">Record actual breeding step</button></form>':s.ready?'<p>Import actual offspring first.</p>':'')+'</details>').join('');
}
function reservationPanel(p,ps){
 const q=V5Optimizer.reservationReview(p,ps);
 return '<h3>Parent reservations</h3><p>'+esc(q.active?'Reserved for this project':'Alternative / unreserved plan')+' · '+q.rows.length+' outstanding parent identities · '+q.conflicts+' conflict(s).</p>'+q.rows.filter(x=>x.conflicts.length||x.consumed).map(x=>'<p>'+esc(x.kind+' '+x.id+' · '+(x.consumed?'Already recorded as consumed':x.conflicts.map(y=>y.targetName+' / '+y.projectId).join(', ')))+'</p>').join('')+q.rows.filter(x=>x.intermediate&&!x.consumed).map(x=>'<p>'+esc('Actual intermediate offspring reserved when active: '+x.id)+'</p>').join('')+(q.active?'<button type="button" data-breed-reservation="release" data-breed-reservation-id="'+esc(p.id)+'">Release remaining parents</button>':q.rows.length?'<button type="button" data-breed-reservation="reserve" data-breed-reservation-id="'+esc(p.id)+'" '+(q.conflicts?'disabled':'')+'>Reserve outstanding parents</button>':'')+'<p>Local planning only. Listing availability, parent protection and actual breeding must still be checked in-game.</p>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-breed-reservation]');if(!b)return;try{const ps=projects(),p=ps.find(x=>x.id===b.dataset.breedReservationId);if(!p)throw Error('Saved project missing');const enabled=b.dataset.breedReservation==='reserve';if(!confirm(enabled?'Reserve outstanding parents for this plan? They will be excluded from other breeding searches.':'Release this project’s outstanding parent reservations? Actual consumption history stays.'))return;const next=V5Optimizer.reserveProject(p,enabled,ps);V().drafts.savedBreedingPlansV5=ps.map(x=>x.id===p.id?next:x);save();rerender()}catch(err){alert(err.message)}});

function recoveryPanel(p){
 const q=V5Optimizer.stepProgress(p),bad=q.rows.filter(x=>x.record&&x.record.matches===false);if(!bad.length&&!p.closedForRecoveryV5)return '';
 if(p.closedForRecoveryV5)return '<h3>Closed for recovery — history retained</h3><p>'+esc(money(q.actualCash))+' recorded breeding cash spent. Consumed parents remain excluded; outstanding reservations and linked shopping needs are released. This project is not an active plan.</p><button type="button" data-breed-recovery="load" data-breed-recovery-id="'+esc(p.id)+'">Load original target into a fresh search</button>';
 return '<h3>Recover from unexpected offspring</h3><p>'+bad.length+' mismatched step(s). Import the latest inventory before searching again. A fresh plan can use an eligible surviving offspring or other unused Pokémon, but never recorded consumed parents. Protected Pokémon and reservations belonging to other projects remain excluded.</p><button type="button" data-breed-recovery="close" data-breed-recovery-id="'+esc(p.id)+'">Close blocked plan and preserve history</button>';
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-breed-recovery]');if(!b)return;try{
 const p=projects().find(x=>x.id===b.dataset.breedRecoveryId);if(!p)throw Error('Saved project missing');
 if(b.dataset.breedRecovery==='close'){
  if(!confirm('Close this blocked plan? Keep all actual spending and consumed-parent records, release its outstanding reservations, and remove its linked shopping request. This does not undo any in-game breed.'))return;
  updateProject(V5Optimizer.closeBlockedProject(p));
 }else if(b.dataset.breedRecovery==='load'){
  const g=V5Optimizer.recoveryGoal(p),f=V().drafts.optimizerV5||{};
  if(!confirm('Replace the current search target with this project’s original goal? Review current inventory, prices and budget before running a new search.'))return;
  V().drafts.optimizerV5={...f,target:g.target,nature:g.nature,requiredMove:g.requiredMove==null?'':String(g.requiredMove),finalGender:g.finalGender,budget:'',...Object.fromEntries(stats.map((_,i)=>['iv'+i,g.wanted.includes(i)])),recoveryPendingV5:true};
  V().ui['detail:v5optimizer']=true;rerender();
 }
 }catch(err){alert(err.message)}});
function projectPanel(){
 const ps=projects();return details('Saved breeding plan snapshots','<p>Save a proposed tree for later review. Saved plans are alternatives by default. Explicitly reserve outstanding parents for the plan you intend to pursue; reservations exclude them from other searches but never change actual inventory. Release a reservation to explore an alternative. Recheck all parents, listings, fees and exact offspring in-game.</p>'+ps.map(p=>{try{const r=V5Optimizer.reviewPlan(p,{records:v5Data('owned')?.records??null,listings:market(),protectedIds:V().protectedV5||[],projects:ps});return '<details><summary>'+esc(p.targetName)+' · '+money(p.cost)+' · '+p.steps+' breeds'+(p.closedForRecoveryV5?' · Closed for recovery':'')+'</summary><p>Saved '+esc(timeText(p.at))+' · '+r.needsReview+' parents need review · '+r.shared+' shared parent identities</p>'+recoveryPanel(p)+reservationPanel(p,ps)+r.rows.map(x=>'<p>'+esc(x.name+' · '+x.id+' · '+x.status+(x.overlap?' · Also used in another saved plan':''))+'</p>').join('')+visualTreePanel(p.tree,p)+'<ul>'+tree(p.tree)+'</ul>'+progressPanel(p)+(p.closedForRecoveryV5?'':evolutionPanel(p))+costPanel(p)+(p.closedForRecoveryV5?'':projectSupplies(p))+'<button type="button" data-breed-project-remove="'+esc(p.id)+'">Remove saved plan</button></details>'}catch(e){return '<p>'+esc(e.message)+'</p><button type="button" data-breed-project-remove="'+esc(p.id)+'">Remove invalid saved plan</button>'}}).join(''),'v5breed-projects')
}
function panel(){const list=v5Data('owned')?.records||[],ref=v5Data('species')||[],f=V().drafts.optimizerV5||{};if(!ref.length)return card('Multi-generation breeding search','Import Possessed Pokémon and Pokédex Data first.');const opts=ref.filter(x=>x.obtainable&&x.gender_ratio>0&&x.gender_ratio<254).map(x=>[String(x.id),x.name]);let out='';if(f.recoveryPendingV5===true)out='<p>Original goal loaded. Review current prices, inventory and budget, then select Find guaranteed plans.</p>';else if(f.target)try{const r=search(f);out='<p>'+r.eligible+' eligible inventory Pokémon; '+r.affordable+' within entered budget; '+r.considered+' considered; '+r.evaluated+' pair checks. '+(r.limited?'Search bounded/truncated. ':'')+'No result does not prove no possible breed. Confirmed consumed parents and active reservations are excluded from fresh searches, even if still present in imported data. '+r.reserved+' owned and '+r.reservedListings+' listing candidates reserved for active plans.</p>'+ (r.existing.length?'<p><b>Already owned — no breeding needed for these exact-species matches:</b></p>'+r.existing.map(p=>'<div class="vrow"><span>'+esc(p.name+' · '+p.ivs.join('/')+' · '+p.nature)+'</span><small>ID '+esc(p.id)+'</small></div>').join(''):'')+ (r.direct.length?'<p><b>Matching reviewed listings — purchase without breeding:</b></p>'+r.direct.map(x=>'<p>'+esc(x.id+' · '+x.iv.join('/')+' · '+x.nature)+' · '+money(x.price)+'</p>').join(''):'')+ (r.rows.length?r.rows.map((x,i)=>'<details><summary>Plan '+(i+1)+' · '+money(x.cost)+' · '+x.steps+' breeds</summary><p>'+x.resources.parents+' consumed Pokémon · '+x.resources.purchased+' to purchase ('+money(x.resources.purchaseCost)+') · '+x.resources.braces+' braces · '+x.resources.everstones+' Everstones · '+money(x.resources.genderFees)+' gender fees</p>'+visualTreePanel(x.tree)+'<ul>'+tree(x.tree)+'</ul><button type="button" data-breed-project-save="'+i+'" data-plan-signature="'+esc(JSON.stringify(x.tree))+'">Save plan snapshot</button>'+(typeof V5SupplyUI!=='undefined'?V5SupplyUI.button('breeding','Selected breeding plan '+(i+1),V5Supply.breedingNeeds(x.tree)):'')+'</details>').join(''):'<p>No guaranteed plan found within '+r.generations+' generations.</p>')}catch(e){out='<p>'+esc(e.message)+'</p>'}return details('Multi-generation breeding search','<p>Choose two to five generations. The fifth generation is bounded to at most 30 distinct starting parents; intermediate candidate lists are capped. Diversity-first selection retains distinct useful IV/gender combinations before filling remaining slots. A ranked-only alternative is available. Budget includes modeled opportunity cost, purchases, items and fees. Intermediate candidate lists are capped at 250; the search is bounded and may miss valid or cheaper plans. Ordinary mixed-gender target families, including eligible owned Ditto parents; no special forms or global market optimum. Optional single explicit egg move is tracked through every target-family pairing from a confirmed owned donor. Market listings are not assumed to know the move. Other-family chains remain a separate reference. Verify daycare preview; other untracked moves or special cases may affect actual inheritance. Optional manually reviewed listings are treated as distinct purchases, not owned inventory or live GTL quotes. Excludes protected Pokémon; confirm exact child, breeding eligibility and fees in game. Costs use manually entered male and female selection fees for the target family, plus optional opportunity cost per owned parent. Check actual daycare fees for the species and gender. Final gender is optional, with a separately entered fee. Both parents are consumed. Already-owned exact-species matches are shown separately, including protected Pokémon (not consumed).</p><form data-optimize="1">'+grid(select('target','Target species',opts,f.target||opts[0]?.[0])+select('generations','Maximum generations',[['2','2 (up to 4 parents)'],['3','3 (up to 8 parents)'],['4','4 (up to 16 parents)'],['5','5 (up to 30 selected parents)']],f.generations??'2')+field('nature','Desired nature (optional)',f.nature||'')+select('requiredMove','Required egg move (optional; must be listed for base species)',[['','None'],...[...new Set(ref.flatMap(p=>(p.moves||[]).filter(m=>m.type==='EGG').map(m=>m.id)))].filter(Number.isInteger).map(id=>[String(id),breedingMoveName(id)]).sort((a,b)=>a[1].localeCompare(b[1]))],f.requiredMove??'')+field('maxParents','Maximum candidates',f.maxParents??24,'number','min="2" max="30" step="1" required')+select('selection','Candidate selection',[['diverse','Diversity first'],['ranked','Highest ranked first']],f.selection||'diverse')+field('budget','Optional maximum total modeled cost',f.budget??'','number','min="0" step="1"')+number('brace','Brace price',f.brace??10000)+number('stone','Everstone price',f.stone??0)+number('maleGender','Select male offspring fee',f.maleGender??f.gender??5000)+number('femaleGender','Select female offspring fee',f.femaleGender??f.gender??5000)+number('parent','Opportunity cost per parent',f.parent??0)+select('finalGender','Final gender',[['','Any'],['0','Male'],['1','Female']],f.finalGender??'')+field('finalFee','Final gender fee override (blank = matching male/female fee)',f.finalFee??'','number','min="0" step="1"'))+'<label class="check"><input type="checkbox" name="useMarket" '+(f.useMarket?'checked':'')+'>Include manually reviewed market listings</label>'+stats.map((s,i)=>'<label class="check"><input type="checkbox" name="iv'+i+'" '+(f['iv'+i]?'checked':'')+'>31 '+s+'</label>').join('')+'<button type="submit" class="primary">Find guaranteed plans</button></form>'+out,'v5optimizer')}
const market=()=>V().drafts.breedingListingsV5??=[];
function marketPanel(){const ref=v5Data('species')||[],opts=ref.filter(x=>x.obtainable).map(x=>[String(x.id),x.name]);if(!opts.length)return '';return details('Reviewed GTL parent candidates','<p>Manually enter actual individual listings, with unique references, exact IVs, gender and asking price. No live market connection, purchase or availability verification. Recheck listings in game. Do not enter the same Pokémon twice.</p><form data-breed-listing="1">'+grid(field('id','Unique listing reference','','text','required maxlength="100"')+select('speciesId','Species',opts,opts[0][0])+select('gender','Gender',[['0','Male'],['1','Female'],['-1','Genderless / Ditto']],'0')+field('iv','Six IVs separated by / (HP/Atk/Def/SpA/SpD/Spe)','31/0/0/0/0/0','text','required')+field('nature','Nature (optional)','','text','maxlength="50"')+number('price','Asking price',0))+'<label class="check"><input type="checkbox" name="confirmed" required>Reviewed listing details</label><button type="submit">Save listing</button></form>'+market().map(x=>'<div class="vrow"><span>'+esc((ref.find(p=>p.id===x.speciesId)?.name||x.speciesId)+' · '+x.iv.join('/')+' · '+x.id)+' · '+money(x.price)+'</span><button type="button" data-breed-listing-remove="'+esc(x.id)+'">Remove</button></div>').join(''),'v5breed-listings')}
// Source: supplied Breeding - PokeMMO Wiki (nonshiny/shiny IV tables).
// Marginal probabilities only: no independence or joint-success assumption.
function inheritancePreview(a,b,heldA,heldB,shiny=false){
 const validIV=x=>Array.isArray(x)&&x.length===6&&x.every(n=>Number.isInteger(n)&&n>=0&&n<=31);
 if(!validIV(a)||!validIV(b)||![heldA,heldB].every(n=>Number.isInteger(n)&&n>=-2&&n<=5)||heldA>=0&&heldA===heldB||heldA===-2&&heldB===-2)throw Error('Enter all twelve IVs and choose distinct forced stats or one Everstone.');
 const forced=[heldA,heldB].filter(x=>x>=0).length,remaining=6-forced;
 const weights=shiny?{high:(2+(remaining-4)/2)/remaining,avg:2/remaining,low:(remaining-4)/2/remaining}:{high:(3-forced)/2/remaining,avg:3/remaining,low:(3-forced)/2/remaining};
 return a.map((x,i)=>{
  const y=b[i],lo=Math.min(x,y),hi=Math.max(x,y),avg=Math.floor((x+y)/2),d=new Map(),add=(v,p)=>{if(p>0)d.set(v,(d.get(v)||0)+p)};
  if(heldA===i)add(x,1);else if(heldB===i)add(y,1);else{add(lo,weights.low);add(avg,weights.avg);add(hi,weights.high);}
  const outcomes=[...d].sort((a,b)=>a[0]-b[0]).map(([iv,probability])=>({iv,probability}));
  return {stat:i,forced:heldA===i?'A':heldB===i?'B':null,outcomes,min:outcomes[0].iv,max:outcomes.at(-1).iv,perfect:d.get(31)||0,guaranteed:outcomes.length===1};
 });
}
function inheritancePanel(){
 const f=V().drafts.inheritanceV5||{},a=stats.map((_,i)=>f['a'+i]??(i===1?31:20)),b=stats.map((_,i)=>f['b'+i]??(i===5?31:20)),ha=f.heldA??'1',hb=f.heldB??'5',mode=f.mode||'normal',options=[['-1','None'],['-2','Everstone'],...items.map((n,i)=>[String(i),n])];
 let result='';try{const rows=inheritancePreview(a.map(Number),b.map(Number),Number(ha),Number(hb),mode==='shiny'),pct=p=>Number((p*100).toFixed(3))+'%';result='<div style="overflow:auto"><table class="vtable"><thead><tr><th>IV</th><th>Parent A / B</th><th>Possible offspring IVs</th><th>31 chance</th></tr></thead><tbody>'+rows.map((x,i)=>'<tr><td>'+esc(stats[i])+'</td><td>'+esc(a[i]+' / '+b[i])+'</td><td>'+x.outcomes.map(o=>esc(o.iv+' ('+pct(o.probability)+')')).join(' · ')+(x.guaranteed?' <b>Guaranteed</b>':'')+'</td><td>'+pct(x.perfect)+'</td></tr>').join('')+'</tbody></table></div><p><b>'+rows.filter(x=>x.perfect===1).length+' guaranteed perfect IVs.</b> '+(Number(ha)===-2?'Parent A nature forced.':Number(hb)===-2?'Parent B nature forced.':'Nature not forced.')+'</p>'}catch(e){result='<p>'+esc(e.message)+'</p>'}
 const iv=(prefix,i,x)=>field(prefix+i,stats[i],x,'number','min="0" max="31" step="1" required');
 return card('Single-pair IV inheritance simulator','<p>Compare any two sets of six IVs and held items, including 0 IV targets, overlapping values and shiny mechanics. Both parents are consumed in a real breed. This is an IV preview only: confirm compatibility, species, shiny status, OT, ability and move inheritance in game.</p><form data-inheritance-v5="1">'+select('mode','Parent variant',[['normal','Two nonshiny parents'],['shiny','Two shiny / secret shiny parents']],mode)+'<h3>Parent A</h3>'+grid(a.map((x,i)=>iv('a',i,x)).join(''))+select('heldA','Parent A held item',options,String(ha))+'<h3>Parent B</h3>'+grid(b.map((x,i)=>iv('b',i,x)).join(''))+select('heldB','Parent B held item',options,String(hb))+'<button type="submit" class="primary">Preview inheritance</button></form>'+result+'<p>Nonshiny: three directly inherited IVs, including forced IVs; three rounded-down averages. Shiny: two unbraced maxima, two unbraced averages, remaining unbraced values have a 50/50 min/max split. Equal outcomes are combined. Probabilities are per stat, not independent or joint success odds. Two Everstones or two braces for the same stat are outside this preview.</p><small>'+L('https://pokemmo.shoutwiki.com/wiki/Breeding','PokeMMO Wiki — Breeding (community reference)')+' · '+L('https://pokemmo.shoutwiki.com/wiki/Guide:Money_Making/Breeding_for_Profit','Breeding for profit')+'</small>');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.inheritanceV5)return;e.preventDefault();const f=formData(e.target);try{const a=stats.map((_,i)=>f['a'+i]===''?NaN:Number(f['a'+i])),b=stats.map((_,i)=>f['b'+i]===''?NaN:Number(f['b'+i]));if(!['normal','shiny'].includes(f.mode))throw Error('Choose parent variant');inheritancePreview(a,b,Number(f.heldA),Number(f.heldB),f.mode==='shiny');V().drafts.inheritanceV5=f;rerender()}catch(err){alert(err.message)}});
// Budget reference assumes independent purchased single-perfect-IV parents and one nature-only parent.
function breedingBudgetCounts(k,nature){
 if(!Number.isInteger(k)||k<1||k>6)throw Error('Choose one to six target perfect IVs');
 const plain=n=>({parents:2**(n-1),steps:2**(n-1)-1,braces:2*(2**(n-1)-1),stones:0,natureParents:0});
 if(!nature)return plain(k);
 let q={parents:0,steps:0,braces:0,stones:0,natureParents:1};
 for(let n=1;n<=k;n++){const p=plain(n);q={parents:q.parents+p.parents,steps:q.steps+p.steps+1,braces:q.braces+p.braces+1,stones:q.stones+1,natureParents:1};}
 return q;
}
function breedingBudgetScenario(k,nature,prices){
 const c=breedingBudgetCounts(k,nature),keys=['brace','stone','parent','natureParent','gender','finalGender'];
 if(keys.some(x=>!Number.isSafeInteger(prices[x])||prices[x]<0||prices[x]>1e9))throw Error('Enter nonnegative whole-number prices');
 const items=c.braces*prices.brace+c.stones*prices.stone,purchases=c.parents*prices.parent+c.natureParents*prices.natureParent,gender=Math.max(0,c.steps-1)*prices.gender+(c.steps?prices.finalGender:0);
 return {...c,items,purchases,gender,total:items+purchases+gender};
}
function breedingBudgetPanel(){
 const f=V().drafts.breedingBudgetV5||{},defaults={brace:10000,stone:7500,parent:5000,natureParent:5000,gender:5000,finalGender:0},labels={brace:'Power item',stone:'Everstone',parent:'Single-IV starting parent',natureParent:'Nature-only parent',gender:'Intermediate offspring gender',finalGender:'Final offspring gender'};
 const read=(k,i)=>Number(f[k+i]??(k==='gender'?[0,5000,25000][i]:k==='parent'||k==='natureParent'?[2500,5000,10000][i]:defaults[k]));
 const scenarios=[0,1,2].map(i=>Object.fromEntries(Object.keys(defaults).map(k=>[k,read(k,i)])));
 let results='';try{results='<div style="overflow:auto"><table class="vtable"><thead><tr><th>Target</th><th>Starting parents</th><th>Pairings</th><th>Braces / Stones</th><th>Low</th><th>Typical</th><th>High</th></tr></thead><tbody>'+[false,true].flatMap(n=>Array.from({length:6},(_,j)=>{const k=j+1,q=scenarios.map(p=>breedingBudgetScenario(k,n,p)),c=q[0];return '<tr><td>'+k+'×31'+(n?' + Nature':'')+'</td><td>'+(c.parents+c.natureParents)+'</td><td>'+c.steps+'</td><td>'+c.braces+' / '+c.stones+'</td>'+q.map(x=>'<td>'+money(x.total)+'</td>').join('')+'</tr>'})).join('')+'</tbody></table></div>'}catch(e){results='<p>'+esc(e.message)+'</p>'}
 return details('Breeding cost reference — low / typical / high','<p>Configurable estimates inspired by the supplied community cost chart. Starts with purchased single-IV parents and, when selected, one nature-only parent. Assumes compatible ordinary mixed-gender pairings. Costs of starting parents include their already-selected gender; separate gender fees apply only to generated offspring. Not a live GTL quote or a global cost optimum. Defaults are editable scenarios, not verified current prices.</p><form data-breeding-budget="1">'+[0,1,2].map(i=>'<h4>'+['Low scenario','Typical scenario','High scenario'][i]+'</h4>'+grid(Object.keys(defaults).map(k=>field(k+i,labels[k],read(k,i),'number','min="0" max="1000000000" step="1" required')).join(''))).join('')+'<button type="submit">Recalculate scenarios</button></form>'+results+'<p>One non-natured perfect IV means buying a qualifying parent, not breeding. Final gender is charged only when the plan has a pairing. Evolution, ability, egg moves, incense and special-family mechanics are excluded.</p>','v5-breeding-budget');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.breedingBudget)return;e.preventDefault();const f=formData(e.target),keys=['brace','stone','parent','natureParent','gender','finalGender'];try{for(let i=0;i<3;i++){const p=Object.fromEntries(keys.map(k=>[k,f[k+i]===''?NaN:Number(f[k+i])]));breedingBudgetScenario(6,true,p);}for(const k of keys)if(Number(f[k+0])>Number(f[k+1])||Number(f[k+1])>Number(f[k+2]))throw Error('Keep each low, typical and high price in ascending order');V().drafts.breedingBudgetV5=f;rerender()}catch(err){alert(err.message)}});
// Reference-only egg move discovery, using imported PokeMMO learnsets.
function eggDonorReview(reference,records,targetId,moveId,protectedIds=[]){
 const idx=V5Planner.familyIndex(reference),roots=idx.roots(targetId),child=roots.length===1?idx.by.get(roots[0]):null;
 if(!child||!child.moves?.some(m=>m.id===moveId&&m.type==='EGG'))throw Error('Choose an explicitly listed base offspring egg move');
 const groups=p=>(p.egg_groups||[]).filter(x=>!['cannot breed','ditto','genderless'].includes(x)),can=(p,g)=>Number.isInteger(p.gender_ratio)&&p.gender_ratio>=0&&p.gender_ratio<255&&(g===0?p.gender_ratio<254:p.gender_ratio>0);
 const available=records.filter(p=>p.form_id===0&&Array.isArray(p.moves)&&p.moves.some(m=>m.move_id===moveId)),rows=[];
 for(const p of reference){
  if(!p.obtainable||!groups(p).some(g=>groups(child).includes(g))||p.egg_groups.includes('cannot breed'))continue;
  const roles=[0,1].filter(g=>can(p,g)&&can(child,1-g)&&V5Planner.compatible({object_id:'donor',species_id:p.id,gender:g,form_id:0},{object_id:'mate',species_id:child.id,gender:1-g,form_id:0},idx)===child.id);
  if(!roles.length)continue;
  const methods=[...new Map((p.moves||[]).filter(m=>m.id===moveId).map(m=>[JSON.stringify([m.type,m.level]),{type:m.type,level:m.level??null}])).values()];
  const owned=available.filter(x=>x.species_id===p.id&&roles.includes(x.gender)).map(x=>({id:x.object_id,gender:x.gender,protected:V5Planner.protectedMon(x,protectedIds)}));
  if(methods.length||owned.length)rows.push({id:p.id,name:p.name,roles,methods,owned,listedNonEgg:methods.some(m=>['level','TUTOR','TM??','EVOLVE','PREVO'].includes(m.type)),eggOnly:methods.length>0&&methods.every(m=>m.type==='EGG')});
 }
 rows.sort((a,b)=>Number(b.owned.some(x=>!x.protected))-Number(a.owned.some(x=>!x.protected))||Number(b.listedNonEgg)-Number(a.listedNonEgg)||a.name.localeCompare(b.name));return {child,rows};
}
// Backward single-move search. Intermediate cross-family carriers must be male.
function eggChainReview(reference,records,targetId,moveId,protectedIds=[],maxBreeds=4){
 if(!Number.isInteger(maxBreeds)||maxBreeds<2||maxBreeds>5)throw Error('Choose two to five maximum pairings');
 const idx=V5Planner.familyIndex(reference),first=eggDonorReview(reference,records,targetId,moveId,protectedIds),cache=new Map([[first.child.id,first]]),queue=[{child:first.child,tail:[],seen:new Set([first.child.id])}],results=[],keys=new Set();
 let visited=0,limited=false;
 while(queue.length){
  if(visited++>=250||results.length>=20){limited=true;break}
  const q=queue.shift();let review=cache.get(q.child.id);
  if(!review){review=eggDonorReview(reference,records,q.child.id,moveId,protectedIds);cache.set(q.child.id,review)}
  for(const donor of review.rows){
   if(q.seen.has(donor.id))continue;
   // No female cross-family links, no assumed baby evolution or special-family paths.
   if(!donor.roles.includes(0))continue;
   const step={donorId:donor.id,donor:donor.name,donorGender:0,mateId:q.child.id,mate:q.child.name,mateGender:1,offspringId:q.child.id,offspring:q.child.name,offspringGender:q.tail.length?0:null};
   const steps=[step,...q.tail],owned=donor.owned.filter(x=>x.gender===0&&!x.protected),methods=donor.methods.filter(m=>['level','TUTOR','TM??','EVOLVE','PREVO'].includes(m.type));
   if(steps.length>=2&&(owned.length||methods.length)){
    const key=steps.map(x=>x.donorId+':'+x.offspringId).join('|');
    if(!keys.has(key)){keys.add(key);results.push({steps,source:{id:donor.id,name:donor.name,owned,methods}});if(results.length>=20){limited=true;break}}
   }
   const p=idx.by.get(donor.id),roots=idx.roots(donor.id);
   if(steps.length<maxBreeds&&roots.length===1&&roots[0]===donor.id&&p?.moves?.some(m=>m.id===moveId&&m.type==='EGG')){
    if(queue.length>=500){limited=true;continue}
    queue.push({child:p,tail:steps,seen:new Set([...q.seen,donor.id])});
   }
  }
 }
 results.sort((a,b)=>a.steps.length-b.steps.length||Number(b.source.owned.length>0)-Number(a.source.owned.length>0)||a.source.name.localeCompare(b.source.name));
 return {rows:results,visited,limited,maxBreeds};
}
function eggChainPanel(q){
 const method=m=>m.type+(m.level===null?'':' '+m.level);
 return '<h3>Multi-generation egg move chains</h3><p>Up to '+q.maxBreeds+' pairings; '+q.visited+' search states reviewed. '+(q.limited?'Search capped; other routes may exist. ':'')+'These are reference-backed single-move routes, not IV or price-optimized projects. Each pairing needs a separate compatible female and consumes both parents. Choose a male intermediate so it can carry the move to the next family. Final gender is unrestricted here.</p>'+(q.rows.length?q.rows.map((r,i)=>'<details><summary>Chain '+(i+1)+' · '+r.steps.length+' pairings · '+esc(r.source.name)+'</summary><p>Starting male donor: '+esc(r.source.name)+' · '+esc(r.source.methods.map(method).join(' / ')||'Known move in inventory')+'</p>'+r.source.owned.map(o=>'<p>'+esc('Eligible owned donor ID '+o.id)+'</p>').join('')+r.steps.map((x,j)=>'<div style="border:1px solid #8885;border-radius:8px;padding:8px;margin:8px 0"><b>Step '+(j+1)+'</b><p>'+esc('♂ '+x.donor+' + ♀ '+x.mate)+'</p><p>'+esc('Offspring: '+x.offspring+' · '+(x.offspringGender===0?'Select MALE for next pairing':'Final gender as desired'))+'</p><small>Verify the move on the donor and daycare preview before consuming either parent.</small></div>').join('')+'</details>').join(''):'<p>No multi-generation chain found within this bounded ordinary-family search. Direct donors above may still work; unlisted moves, baby evolutions, Ditto and special families require separate review.</p>');
}
function eggMovePanel(){
 const ref=v5Data('species')||[],moves=v5Data('moves')||[],f=V().drafts.eggDonorV5||{},idx=V5Planner.familyIndex(ref);
 const targets=ref.filter(p=>p.obtainable&&p.gender_ratio>0&&p.gender_ratio<254&&idx.roots(p.id).length===1&&idx.by.get(idx.roots(p.id)[0])?.moves?.some(m=>m.type==='EGG')),target=targets.find(p=>p.id===Number(f.target))||targets[0];
 if(!target)return details('Egg move donor finder','Import Pokédex Data with egg-move learnsets.','v5egg-donors');
 const by=new Map(moves.map(m=>[m.id,m.name])),child=idx.by.get(idx.roots(target.id)[0]),opts=[...new Map(child.moves.filter(m=>m.type==='EGG').map(m=>[String(m.id),by.get(m.id)||m.name||'Move #'+m.id])).entries()];
 let out='';if(f.move&&String(target.id)===String(f.target))try{
 const pool=V5Optimizer.availableParents(v5Data('owned')?.records||[],[],projects()),q=eggDonorReview(ref,pool.records,target.id,Number(f.move),V().protectedV5||[]),chains=eggChainReview(ref,pool.records,target.id,Number(f.move),V().protectedV5||[],Number(f.maxBreeds||4));
 out='<p><b>'+esc(q.child.name)+' offspring · '+q.rows.length+' candidate donor species</b></p>'+q.rows.map(x=>'<details><summary>'+esc(x.name+' · '+x.roles.map(g=>g===1?'♀ female':'♂ male').join(' / '))+'</summary><p>'+esc(x.methods.map(m=>m.type+(m.level===null?'':' '+m.level)).join(' / ')||'No matching learnset entry')+'</p><p>'+esc(x.eggOnly?'Egg-only acquisition — earlier donor chain may be needed.':x.listedNonEgg?'Non-egg learning method listed; verify access and learn the move before breeding.':'Acquisition method requires review.')+'</p>'+x.owned.map(o=>'<p>'+esc('Owned ID '+o.id+' · '+(o.gender===1?'Female':'Male')+' · '+(o.protected?'Protected — do not consume':'Known move in eligible inventory snapshot'))+'</p>').join('')+'</details>').join('')+eggChainPanel(chains);
 }catch(e){out='<p>'+esc(e.message)+'</p>'}
 return details('Egg move donor finder','<p>Both parents may pass an eligible egg move; the donor must actually know it. Reference-only candidates, not an executable breeding chain. Verify move inheritance in the daycare preview. Special families, multiple move ordering and tutor access are not guaranteed. Consumed and reserved individuals are excluded; protected individuals are marked.</p><form data-egg-donor="target">'+select('target','Target species',targets.map(p=>[String(p.id),p.name]),String(target.id))+'<button type="submit">Load egg moves</button></form><form data-egg-donor="move"><input type="hidden" name="target" value="'+target.id+'">'+select('move','Base offspring egg move',opts,f.move||opts[0][0])+select('maxBreeds','Maximum chain pairings',['2','3','4','5'],f.maxBreeds||'4')+'<button type="submit">Find compatible donors and chains</button></form>'+out+'<small>'+L('https://mmobreeder.com/egg-moves','Community egg-move reference')+'</small>','v5egg-donors');
}
document.addEventListener('submit',e=>{const mode=e.target.dataset.eggDonor;if(!mode)return;e.preventDefault();const f=formData(e.target);V().drafts.eggDonorV5={target:f.target,move:mode==='move'?f.move:'',maxBreeds:mode==='move'?f.maxBreeds:'4'};V().ui['detail:v5egg-donors']=true;rerender()});
// Manual rare-trait review; never adds rare parents to the ordinary optimizer.
// Conservative caught-OT review from supplied PokeMMO Wiki Breeding, Maintaining Original Trainer.
function shinyOTReview(reference,a,b,childId){
 const child=reference.find(x=>x.id===childId),parents=[a,b];
 if(!child||parents.some(p=>!['caught','other','unknown'].includes(p.ot)))return 'OT evidence incomplete — confirm caught OT and exact species.';
 if(parents.some(p=>p.variant==='normal'))return 'Shiny OT rules do not apply to this pairing.';
 const matches=parents.map((p,i)=>p.ot==='caught'&&p.speciesId===childId?i:-1).filter(i=>i>=0);
 for(const i of matches){const p=parents[i],other=parents[1-i],mate=reference.find(x=>x.id===other.speciesId),ditto=mate?.egg_groups?.includes('ditto')===true;
  if(p.gender===1&&other.gender===0||p.gender===0&&(ditto||other.gender===1&&other.speciesId===childId))return 'Expected caught-OT preservation under the documented same-species rule. Verify actual daycare OT preview before consuming parents.';
 }
 if(matches.some(i=>parents[i].gender===-1)||matches.some(i=>parents[i].gender===1&&reference.find(x=>x.id===parents[1-i].speciesId)?.egg_groups?.includes('ditto')))return 'Exact-species caught OT identified, but this pairing is not explicitly covered by the supplied examples. Verify daycare preview.';
 if(parents.some(p=>p.ot==='caught'&&p.speciesId!==childId))return 'OT preservation not established: caught-OT parent species differs from expected hatch species (even within one family).';
 if(parents.some(p=>p.ot==='unknown'))return 'OT preservation unknown — confirm caught-OT parent status.';
 return 'No documented caught-OT preservation path established. Do not sacrifice a valuable shiny based on this review alone.';
}
function eggHatchEstimate(start,minutes){
 if(!Number.isFinite(start)||start<=0||!Number.isFinite(minutes)||minutes<=0||minutes>10080)throw Error('Enter a valid start and expected in-game hatch duration, up to seven days.');
 return start+Math.round(minutes*60000);
}
function eggHatchState(x,now){
 if(x.hatchedAt)return 'Hatched — manually confirmed';
 if(x.readyAt<=now)return 'Estimated time reached — verify in game';
 return Math.ceil((x.readyAt-now)/60000)+' min estimated remaining';
}
function eggHatchPanel(){
 const list=V().drafts.eggHatchesV5??=[],now=Date.now();
 return details('Egg hatching tracker','<p>Eggs hatch by elapsed in-game hatch time rather than walking steps. Flame Body or Magma Armor in the first party slot reduces hatch time; Donator Status also reduces it by 10% according to the supplied guide. Enter the expected total duration after any active bonuses; no unverified multiplier or stacking formula is applied. This wall-clock estimate assumes continued eligible hatch progress, not offline progress or a guaranteed hatch.</p><form data-egg-hatch="1">'+grid(field('name','Egg / species label','','text','required maxlength="100"')+field('start','Start time',dt(now),'datetime-local','required')+field('minutes','Expected minutes after bonuses','','number','min="1" max="10080" step="any" required'))+'<button type="submit">Track egg</button></form>'+list.map(x=>'<div class="vrow"><div><b>'+esc(x.name)+'</b><small>'+esc(eggHatchState(x,now))+'</small><small>Estimate: '+esc(timeText(x.readyAt))+'</small></div><div>'+(!x.hatchedAt?'<button type="button" data-egg-hatched="'+esc(x.id)+'">Confirm hatched</button>':'')+'<button type="button" data-egg-remove="'+esc(x.id)+'">Remove</button></div></div>').join('')+'<p>Estimates refresh when this page is rendered; no background alarm or game connection. Mark actual hatch only after checking the game.</p>','v5egg-hatch');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.eggHatch)return;e.preventDefault();try{const f=formData(e.target),name=String(f.name||'').trim(),start=Date.parse(f.start),minutes=Number(f.minutes),list=V().drafts.eggHatchesV5??=[];if(!name||name.length>100||list.length>=50||start>Date.now())throw Error('Enter an egg name and a start time not in the future; maximum 50 eggs.');list.push({id:uid(),name,start,minutes,readyAt:eggHatchEstimate(start,minutes)});V().ui['detail:v5egg-hatch']=true;rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-egg-hatched],[data-egg-remove]');if(!b)return;const list=V().drafts.eggHatchesV5??=[],id=b.dataset.eggHatched??b.dataset.eggRemove,x=list.find(z=>z.id===id);if(!x)return;if(b.dataset.eggHatched!==undefined){if(!confirm('Confirm this egg actually hatched in game?'))return;x.hatchedAt=Date.now()}else{if(!confirm('Remove this local egg tracker?'))return;V().drafts.eggHatchesV5=list.filter(z=>z.id!==id)}rerender()});
// Manual cosmetic inheritance review from the supplied Breeding Wiki and community guide.
function cosmeticInheritance(a,b,childId){
 const parents=[a,b],particles=new Map(),costumes=new Map(),warnings=[];
 for(const p of parents){
  if(!Array.isArray(p.particles)||!Array.isArray(p.costumes)||p.particles.length>40||p.costumes.length>40)throw Error('Enter up to 40 particle and costume names per parent');
  for(const name of p.particles){const n=String(name).trim();if(n&&n.length<=100)particles.set(n.toLowerCase(),n);}
  for(const name of p.costumes){const n=String(name).trim();if(!n||n.length>100)continue;if(p.speciesId===childId)costumes.set(n.toLowerCase(),n);else warnings.push(n+' — not established: parent and hatch species differ.');}
 }
 if(parents.some(p=>p.variant==='secret')){for(const k of [...particles.keys()])if(k==='shiny'||k==='shiny particle')particles.delete(k);warnings.push('Secret Shiny overrides the ordinary Shiny particle; verify the actual cosmetic preview.');}
 return {particles:[...particles.values()],costumes:[...costumes.values()],warnings};
}
function specialPairReview(reference,a,b){
 const idx=V5Planner.familyIndex(reference),parents=[a,b],spec=parents.map(p=>idx.by.get(p.speciesId)),validGender=(p,g)=>Number.isInteger(p?.gender_ratio)&&p.gender_ratio>=0&&p.gender_ratio<=255&&(p.gender_ratio===255?g===-1:p.gender_ratio===0?g===0:p.gender_ratio===254?g===1:[0,1].includes(g));
 if(spec.some((p,i)=>!p||!validGender(p,parents[i].gender)||!['normal','shiny','secret'].includes(parents[i].variant)||!['yes','no','unknown'].includes(parents[i].ha)||typeof parents[i].alpha!=='boolean'))throw Error('Choose actual species, valid genders and reviewed traits');
 const fail=reason=>({compatible:false,reason,child:null,traits:[]});
 if((a.variant==='normal')!==(b.variant==='normal'))return fail('Shiny and non-shiny parents cannot breed.');
 const roots=spec.map(p=>idx.roots(p.id)),ditto=spec.map(p=>p.egg_groups?.includes('ditto')===true);
 if(spec.some(p=>!p.egg_groups?.length||p.egg_groups.includes('cannot breed'))||ditto.every(Boolean))return fail('Non-breedable species or two Ditto.');
 let family=null,rule='';
 if(ditto.some(Boolean)){family=roots[ditto[0]?1:0];rule='Non-Ditto parent determines family';}
 else if(a.gender===-1&&b.gender===-1){if(roots[0].length!==1||roots[1].length!==1||roots[0][0]!==roots[1][0])return fail('Genderless parents must belong to the same evolutionary family, or use Ditto.');family=roots[0];rule='Same genderless evolutionary family';}
 else if([0,1].includes(a.gender)&&[0,1].includes(b.gender)&&a.gender!==b.gender&&spec[0].egg_groups.some(g=>!['ditto','genderless','cannot breed'].includes(g)&&spec[1].egg_groups.includes(g))){family=roots[a.gender===1?0:1];rule='Female parent determines family';}
 else return fail('No compatible gender and egg-group pairing.');
 const child=family?.length===1?idx.by.get(family[0]):null;if(!child)return fail('Offspring family ambiguous in imported reference.');
 const same=roots.map(x=>x.length===1&&x[0]===child.id),has=parents.some((p,i)=>same[i]&&p.ha==='yes'),unknown=parents.some((p,i)=>same[i]&&p.ha==='unknown');
 const traits=[{name:'Shiny status',result:a.variant==='normal'?'Normal parents; no guaranteed shiny':a.variant==='secret'||b.variant==='secret'?'Secret Shiny expected':'Shiny expected'},{name:'Alpha status',result:a.alpha&&b.alpha?'Alpha expected; confirm eligibility':a.alpha||b.alpha?'Alpha status lost — one Alpha is insufficient':'No Alpha inheritance'},{name:'Hidden ability access',result:has?'Same-family unlocked parent — expected access; verify daycare preview':unknown?'Same-family unlock status unknown — verify first':'No confirmed same-family unlocked parent; do not assume inheritance'}];
 if(a.variant!=='normal')traits.push({name:'Original Trainer',result:shinyOTReview(reference,a,b,child.id)});
 const cosmetics=cosmeticInheritance({...a,particles:a.particles||[],costumes:a.costumes||[]},{...b,particles:b.particles||[],costumes:b.costumes||[]},child.id);
 traits.push({name:'Particles',result:cosmetics.particles.length?cosmetics.particles.join(' · '):'No manually entered effects; absence not verified.'},{name:'Costumes',result:cosmetics.costumes.length?cosmetics.costumes.join(' · '):'No confirmed same-species costume entries.'});
 for(const warning of cosmetics.warnings)traits.push({name:'Cosmetic review',result:warning});
 traits.push({name:'Special held items',result:'Incense for certain baby Pokémon and Light Ball on Pikachu for Volt Tackle compete with IV braces and Everstone for the held-item slot. Confirm exact item and offspring in daycare; not automatically optimized.'});
 return {compatible:true,child:child.name,rule,traits};
}
function specialPairPanel(){
 const ref=v5Data('species')||[],f=V().drafts.specialPairV5||{},opts=ref.filter(p=>p.obtainable&&p.egg_groups?.length&&!p.egg_groups.includes('cannot breed')).map(p=>[String(p.id),p.name]);
 if(!opts.length)return details('Special breeding review','Import Pokédex Data to review rare traits.','v5-special-breed');
 const read=k=>({speciesId:Number(f[k+'species']),gender:Number(f[k+'gender']),variant:f[k+'variant'],alpha:f[k+'alpha']===true,ha:f[k+'ha'],ot:f[k+'ot']||'unknown',particles:String(f[k+'particles']||'').split(',').map(x=>x.trim()).filter(Boolean),costumes:String(f[k+'costumes']||'').split(',').map(x=>x.trim()).filter(Boolean)});
 const controls=k=>'<h4>Parent '+k.toUpperCase()+'</h4>'+grid(select(k+'species','Species',opts,f[k+'species']||opts[0][0])+select(k+'gender','Gender',[['0','Male'],['1','Female'],['-1','Genderless']],f[k+'gender']??'0')+select(k+'variant','Shiny variant',[['normal','Normal'],['shiny','Shiny'],['secret','Secret Shiny']],f[k+'variant']||'normal')+select(k+'ha','Hidden ability access (unlocked, not active ability)',[['unknown','Unknown'],['yes','Confirmed unlocked'],['no','Not unlocked']],f[k+'ha']||'unknown')+select(k+'ot','Shiny Original Trainer status',[['unknown','Unknown'],['caught','Personally caught OT shiny'],['other','Other / purchased / not confirmed caught OT']],f[k+'ot']||'unknown')+field(k+'particles','Confirmed particle effects (comma separated)',f[k+'particles']||'','text','maxlength="1000"')+field(k+'costumes','Confirmed costumes (comma separated)',f[k+'costumes']||'','text','maxlength="1000"'))+'<label class="check"><input type="checkbox" name="'+k+'alpha" '+(f[k+'alpha']?'checked':'')+'>Alpha</label>';
 let out='';if(f.aspecies&&f.bspecies)try{const q=specialPairReview(ref,read('a'),read('b'));out=q.compatible?'<p><b>Expected base family: '+esc(q.child)+'</b> · '+esc(q.rule)+'</p>'+q.traits.map(t=>'<div class="vrow"><div><b>'+esc(t.name)+'</b><small>'+esc(t.result)+'</small></div></div>').join(''):'<p><b>Incompatible:</b> '+esc(q.reason)+'</p>'}catch(e){out='<p>'+esc(e.message)+'</p>'}
 return details('Special breeding review — Alpha, shiny, HA and genderless','<p>Manual pre-breed review only; both parents are consumed if you proceed in game. Use actual trait information. This does not authorize use of protected Pokémon or guarantee special-family eligibility, exact child form, OT, or active ability. Confirm every trait in the daycare preview.</p><form data-special-pair="1">'+controls('a')+controls('b')+'<button type="submit">Review pairing</button></form>'+out+'<p>'+L('https://pokemmo.shoutwiki.com/wiki/Breeding','Breeding reference')+' · '+L('https://forums.pokemmo.com/index.php?/topic/150680-simply-explained-alphas-and-alpha-hordes-generalities/','Alpha breeding reference')+'</p>','v5-special-breed');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.specialPair)return;e.preventDefault();V().drafts.specialPairV5=formData(e.target);V().ui['detail:v5-special-breed']=true;rerender()});
// Manual market estimates; no live GTL prices or assumed listing-fee schedule.
function breedingProfit(cost,opportunity,extras,fee,rate,sale){
 if([cost,opportunity,extras,fee,sale].some(x=>!Number.isSafeInteger(x)||x<0||x>1e9)||!Number.isFinite(rate)||rate<0||rate>=100)throw Error('Enter valid whole-number Pokéyen costs and a fee rate from 0 to under 100 percent.');
 const cash=cost+extras+fee,net=sale-Math.ceil(sale*rate/100),cashProfit=net-cash,economicProfit=cashProfit-opportunity;
 const breakEven=base=>{let lo=0,hi=Math.ceil((base+1)/(1-rate/100));while(lo<hi){const m=Math.floor((lo+hi)/2);if(m-Math.ceil(m*rate/100)>=base)hi=m;else lo=m+1}return lo};
 return {cash,economic:cash+opportunity,net,cashProfit,economicProfit,cashBreakEven:breakEven(cash),economicBreakEven:breakEven(cash+opportunity),roi:cash+opportunity>0?economicProfit/(cash+opportunity)*100:null};
}
function profitPanel(){
 const f=V().drafts.breedProfitV5||{},ps=projects(),usable=ps.filter(p=>!p.closedForRecoveryV5&&V5Optimizer.projectCosts(p).projectedCash!==null&&V5Optimizer.projectCosts(p).opportunityCost!==null);
 const val=(k,d=0)=>f[k]??d,read=k=>f[k]===''?NaN:Number(f[k]);let out='';
 if(f.calculated)try{
  const sales=['low','typical','high'].map(read);if(sales[0]>sales[1]||sales[1]>sales[2])throw Error('Sale prices must be in ascending order');
  const scenarios=sales.map(x=>breedingProfit(read('cash'),read('opportunity'),read('extras'),read('fee'),read('rate'),x)),q=scenarios[1],sign=x=>(x>0?'+':'')+money(x);
  out='<div class="vrow"><span>Cash break-even sale</span><b>'+money(q.cashBreakEven)+'</b></div><div class="vrow"><span>Break-even including owned parent value</span><b>'+money(q.economicBreakEven)+'</b></div><div style="overflow:auto"><table class="vtable"><thead><tr><th>Sale scenario</th><th>Net sale proceeds</th><th>Cash profit</th><th>Profit incl. parent value</th><th>Economic ROI</th></tr></thead><tbody>'+scenarios.map((x,i)=>'<tr><td>'+['Low','Typical','High'][i]+' · '+money(sales[i])+'</td><td>'+money(x.net)+'</td><td>'+sign(x.cashProfit)+'</td><td>'+sign(x.economicProfit)+'</td><td>'+(x.roi===null?'N/A':x.roi.toFixed(1)+'%')+'</td></tr>').join('')+'</tbody></table></div>';
 }catch(err){out='<p>'+esc(err.message)+'</p>'}
 return details('Breeding profitability & break-even','<p>Research comparable GTL listings for the exact species, IV spread, gender, nature, moves, ability access and special traits. Asking price is not a completed sale. Consider target buyers, level caps, training costs and time to sell. Values and fees below are manual scenarios, not live quotes.</p>'+(usable.length?'<form data-breed-profit="load">'+select('project','Copy current cost estimate from saved project',usable.map(p=>[p.id,p.targetName+' · '+money(V5Optimizer.projectCosts(p).projectedCash)]),usable[0].id)+'<button type="submit">Copy costs</button></form>':'')+'<form data-breed-profit="calc">'+grid(number('cash','Total breeding/evolution cash estimate',val('cash'))+number('opportunity','Value of owned parents (non-cash)',val('opportunity'))+number('extras','Additional training / items / costs not already counted',val('extras'))+number('fee','Flat selling and relisting fees',val('fee'))+field('rate','Additional percentage selling fee, if applicable',val('rate'),'number','min="0" max="99.99" step="any" required')+number('low','Low expected sale price',val('low'))+number('typical','Typical expected sale price',val('typical'))+number('high','High expected sale price',val('high')))+field('audience','Target buyer / use case',val('audience',''),'text','maxlength="150"')+'<button type="submit">Calculate profit</button></form>'+out+'<p>Do not count purchase or listing fees twice. Copied project costs are snapshots; refresh if spending or remaining requirements change. Closed and blocked projects are excluded. No sale or profitability is guaranteed.</p>','v5-breed-profit');
}
document.addEventListener('submit',e=>{const mode=e.target.dataset.breedProfit;if(!mode)return;e.preventDefault();try{const f=formData(e.target);if(mode==='load'){const p=projects().find(x=>x.id===f.project),q=p?V5Optimizer.projectCosts(p):null;if(!q||p.closedForRecoveryV5||q.projectedCash===null||q.opportunityCost===null)throw Error('Project cost estimate unavailable');V().drafts.breedProfitV5={...(V().drafts.breedProfitV5||{}),cash:q.projectedCash,opportunity:q.opportunityCost,calculated:false}}else{const keys=['cash','opportunity','extras','fee','rate','low','typical','high'],values=keys.map(k=>f[k]===''?NaN:Number(f[k]));for(const sale of values.slice(5))breedingProfit(...values.slice(0,5),sale);if(values[5]>values[6]||values[6]>values[7])throw Error('Sale prices must be in ascending order');V().drafts.breedProfitV5={...f,calculated:true}}V().ui['detail:v5-breed-profit']=true;rerender()}catch(err){alert(err.message)}});
const old=renderers.Breeding;renderers.Breeding=()=>projectPanel()+marketPanel()+panel()+inheritancePanel()+eggMovePanel()+specialPairPanel()+eggHatchPanel()+breedingBudgetPanel()+profitPanel()+old();
document.addEventListener('submit',e=>{if(!e.target.dataset.breedListing)return;e.preventDefault();try{const x=V5Optimizer.listing(formData(e.target),v5Data('species')||[]),next=market().filter(p=>p.id!==x.id);if(next.length>=100)throw Error('Maximum 100 listings');V().drafts.breedingListingsV5=[...next,x];rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-breed-listing-remove]');if(!b)return;V().drafts.breedingListingsV5=market().filter(x=>x.id!==b.dataset.breedListingRemove);rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-breed-project-save],[data-breed-project-remove]');if(!b)return;try{if(b.dataset.breedProjectRemove!==undefined){const saved=projects().find(x=>x.id===b.dataset.breedProjectRemove);if(saved?.completedSteps?.length)throw Error('Keep actual breeding history; remove individual step records only to correct a mistake.');if(confirm('Remove this unstarted saved plan snapshot and its linked supply request?')){const d=V().drafts.supplyV5;if(d&&saved)d.requests=d.requests.filter(x=>x.source!==V5Supply.projectSource(saved));V().drafts.savedBreedingPlansV5=projects().filter(x=>x.id!==b.dataset.breedProjectRemove)}}else{const f=V().drafts.optimizerV5||{},row=search(f).rows[Number(b.dataset.breedProjectSave)];if(!row||JSON.stringify(row.tree)!==b.dataset.planSignature)throw Error('Search result changed; calculate again');if(projects().length>=20)throw Error('Maximum 20 saved breeding plans');if(projects().some(x=>!x.closedForRecoveryV5&&x.targetId===Number(f.target)&&JSON.stringify(x.tree)===JSON.stringify(row.tree)))throw Error('This exact plan is already saved');const target=v5Data('species').find(x=>x.id===Number(f.target));projects().push(V5Optimizer.savePlan(row,{id:uid(),targetId:target.id,targetName:target.name,snapshotAt:v5Loaded.owned?.importedAt??null}));V().ui['detail:v5breed-projects']=true}rerender()}catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{if(!e.target.dataset.breedStep)return;e.preventDefault();try{const f=formData(e.target),p=projects().find(x=>x.id===f.projectId);if(!p)throw Error('Saved plan missing');const next=V5Optimizer.recordStep(p,{...f,at:Date.parse(f.at),marketIds:[f.market0,f.market1]},{records:v5Data('owned')?.records||[],reference:v5Data('species')||[],projects:projects()});updateProject(next)}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-breed-step-undo]');if(!b)return;try{const [id,stepId]=JSON.parse(b.dataset.breedStepUndo),p=projects().find(x=>x.id===id);if(!p)return;if(!confirm('Remove this recorded step? This does not undo an in-game breed.'))return;const next=V5Optimizer.undoStep(p,stepId,projects());updateProject(next)}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-breed-supply]');if(!b)return;try{const p=projects().find(x=>x.id===b.dataset.breedSupply);if(!p)throw Error('Saved project missing');if(!confirm('Link this project’s unfinished item requirements to the shared Supply list? Future recorded steps update only this request, not your actual stock.'))return;syncProject(p,true);rerender()}catch(err){alert(err.message)}});
function updateProject(next){V().drafts.savedBreedingPlansV5=projects().map(x=>x.id===next.id?next:x);save();try{syncProject(next);save()}catch(err){alert('Project record saved. Linked supply refresh needs review: '+err.message)}rerender()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-breed-evolution-select],[data-breed-evolution-undo]');if(!b)return;try{if(b.dataset.breedEvolutionSelect!==undefined){const [id,key]=JSON.parse(b.dataset.breedEvolutionSelect),p=projects().find(x=>x.id===id);if(!p)throw Error('Saved project missing');updateProject(V5Optimizer.selectEvolution(p,key,v5Data('species')||[]))}else{const p=projects().find(x=>x.id===b.dataset.breedEvolutionUndo);if(p&&confirm('Remove the local evolution record? This does not undo an in-game evolution.'))updateProject(V5Optimizer.undoEvolution(p))}}catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{if(!e.target.dataset.breedEvolutionComplete)return;e.preventDefault();try{const f=formData(e.target),p=projects().find(x=>x.id===f.projectId);if(!p)throw Error('Saved project missing');updateProject(V5Optimizer.recordEvolution(p,{...f,at:Date.parse(f.at)},{records:v5Data('owned')?.records||[],reference:v5Data('species')||[],projects:projects()}))}catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{if(!e.target.dataset.breedEvolutionEstimate)return;e.preventDefault();try{const f=formData(e.target),p=projects().find(x=>x.id===f.projectId);if(!p)throw Error('Saved project missing');updateProject(V5Optimizer.setEvolutionEstimate(p,f.cash))}catch(err){alert(err.message)}});
document.addEventListener('submit',e=>{if(!e.target.dataset.optimize)return;e.preventDefault();V().drafts.optimizerV5=formData(e.target);rerender()});rerender();
})();
