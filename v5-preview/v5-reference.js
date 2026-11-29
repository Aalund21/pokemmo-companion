/* Cross-linked official reference indexes, no game data bundled. */
const V5Reference=(function reference(){
'use strict';
const list=x=>Array.isArray(x)?x:[],norm=x=>String(x??'').trim().toLowerCase().replace(/\s+/g,' '),id=x=>Number.isInteger(x)&&x>=0;
function index(species,items,moves){
 const sp=new Map(),it=new Map(),mv=new Map(),holders=new Map(),learners=new Map(),incoming=new Map(),evolutionItems=new Map(),abilityUsers=new Map(),places=new Map(),machines=new Map(),forms=[],unresolvedMoves=new Set();
 const put=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 for(const [data,m] of [[species,sp],[items,it],[moves,mv]])for(const x of list(data)){if(!id(x.id)||m.has(x.id))throw Error('Invalid or duplicate reference ID');m.set(x.id,x)}
 for(const x of it.values()){const match=/^(TM|HM)\s*-\s*(.+)$/i.exec(x.name);if(match)put(machines,norm(match[2]),{item:x,kind:match[1].toUpperCase()})}
 for(const p of sp.values()){
  for(const f of list(p.forms))forms.push({speciesId:p.id,...f});
  const seenAbilities=new Set();for(const a of list(p.abilities)){if(!id(a.id)||seenAbilities.has(a.id))continue;seenAbilities.add(a.id);put(abilityUsers,a.id,{species:p,ability:a})}
  for(const x of list(p.held_items))if(id(x.id))put(holders,x.id,{species:p,record:x});
  for(const e of list(p.evolutions)){if(id(e.id))put(incoming,e.id,{species:p,record:e});if(id(e.val)&&/ITEM/.test(e.type)&&e.item_name)put(evolutionItems,e.val,{species:p,record:e})}
  for(const x of list(p.moves)){if(!id(x.id))continue;if(!mv.has(x.id))unresolvedMoves.add(x.id);put(learners,x.id,{species:p,record:x})}
  for(const l of list(p.locations)){const place=l.location_name_full||l.location_name;if(!place)continue;const key=JSON.stringify([l.region_name??'',place]);put(places,key,{species:p,record:l})}
 }
 return {sp,it,mv,holders,learners,incoming,evolutionItems,abilityUsers,places,machines,forms,unresolvedMoves};
}
function evolutionText(e,idx){const code=e.type||'UNKNOWN',v=e.val;switch(code){
 case 'LEVEL':return 'Level '+v;
 case 'LEVEL_MALE':return 'Level '+v+' · male';
 case 'LEVEL_FEMALE':return 'Level '+v+' · female';
 case 'ITEM':case 'ITEM_MALE':case 'ITEM_FEMALE':return 'Use '+(e.item_name||idx.it.get(v)?.name||'item #'+v)+(code==='ITEM_MALE'?' · male':code==='ITEM_FEMALE'?' · female':'');
 case 'TRADE':return 'Trade (verify current in-game method)';
 case 'TRADE_WITH_ITEM':return 'Trade with '+(e.item_name||idx.it.get(v)?.name||'item #'+v);
 case 'LEVEL_WITH_SKILL':return 'Level up knowing '+(idx.mv.get(v)?.name||'move #'+v);
 case 'LEVEL_WITH_MONSTER':return 'Level up with species '+(idx.sp.get(v)?.name||'#'+v)+' (check conditions in game)';
 case 'HAPPINESS':case 'HAPPINESS_DAY':case 'HAPPINESS_NIGHT':return 'Friendship'+(code==='HAPPINESS_DAY'?' · day':code==='HAPPINESS_NIGHT'?' · night':'')+' (threshold not in export)';
 default:return code+' · export value '+String(v??'unknown')+(e.item_name?' · '+e.item_name:'')+' (verify detailed requirements)';
 }}
function itemLinks(idx,itemId){const item=idx.it.get(itemId);if(!item)return null;const match=/^(TM|HM)\s*-\s*(.+)$/i.exec(item.name);const candidates=match?[...idx.mv.values()].filter(m=>norm(m.name)===norm(match[2])):[];return {item,held:idx.holders.get(itemId)||[],evolutions:idx.evolutionItems.get(itemId)||[],machine:candidates.length===1?{kind:match[1],move:candidates[0],learners:(idx.learners.get(candidates[0].id)||[]).filter(x=>x.record.type==='TM??')}:null,machineUnresolved:!!match&&candidates.length!==1};}
function collectionCount(idx,tracked,kind){const map=kind==='items'?idx.it:idx.sp;let marked=0,available=0,availableMarked=0;for(const [k,p] of map){let r=tracked[String(k)];if(r?.collected===true)marked++;if(kind==='species'&&p.obtainable===true){available++;if(r?.collected===true)availableMarked++}}return {total:map.size,marked,available,availableMarked};}
function record(input,idx){if(!['items','species'].includes(input.kind)||!id(input.id)||!(input.kind==='items'?idx.it:idx.sp).has(input.id))throw Error('Unknown catalog record');const quantity=Number(input.quantity);if(!Number.isSafeInteger(quantity)||quantity<0||quantity>1e9)throw Error('Quantity must be a nonnegative whole number');return {collected:input.collected===true,quantity,note:String(input.note??'').slice(0,500)}}
function acquisition(input,idx){const item=Number(input.itemId);if(!id(item)||!idx.it.has(item))throw Error('Unknown item');if(!['Shop','Wild held item','Ground item','Hidden item','NPC gift','Reward','Crafting','Other'].includes(input.method))throw Error('Choose acquisition method');let location=String(input.location??'').trim(),source=String(input.source??'').trim(),note=String(input.note??'').trim(),region=String(input.region??'').trim();if(!location||!source||location.length>200||source.length>500||note.length>1000||region.length>80)throw Error('Location and source required');return {itemId:item,method:input.method,region,location,source,note,verification:input.confirmed===true?'Player confirmed':'Unverified reference'};}
return {index,evolutionText,itemLinks,collectionCount,record,acquisition};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Reference;
