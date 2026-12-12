import { mountOwnedTradeActions } from '../v5-preview/owned-trade-actions.mjs';
function testTradeActions(mount){
 const doc={createElement(tag){return {tag,children:[],setAttribute(){},appendChild(x){this.children.push(x)},addEventListener(name,fn){this[name]=fn},remove(){this.removed=true}}}};
 const container=doc.createElement("div");container.ownerDocument=doc;
 let selected={record:{object_id:"test-owned",species_id:130,iv:[31,0,31,0,31,31],ev:[0,0,0,0,0,0]},reviewedAttributes:{nature:"adamant"}};
 let context={scope:"test",ownershipReviewed:true,tradeable:true};const events=[];
 const controls=mount(container,{getSelected:()=>selected,getContext:()=>context,openSearch:q=>events.push(["search",q]),openListingDraft:o=>events.push(["draft",o]),showError:e=>events.push(["error",e])});
 let count=0;const check=(v,n)=>{if(!v)throw Error(n);count++};
 check(container.children[0]===controls.panel,"panel mounted");
 check(controls.search.type==="button","non-submitting button");
 controls.search.click();check(events.at(-1)[1].ivs.hp.min===31&&events.at(-1)[1].ivs.attack.max===31,"similar stats");
 controls.exact.click();check(events.at(-1)[1].ivs.attack.max===0&&events.at(-1)[1].evs.speed.max===0,"exact stats");
 controls.listing.click();check(events.at(-1)[0]==="draft"&&events.at(-1)[1].privateSpecimenId==="test-owned","private draft only");
 context={...context,tradeable:false};controls.listing.click();check(events.at(-1)[0]==="error","untradeable blocked");
 selected=null;controls.search.click();check(events.at(-1)[0]==="error","no selection");
 controls.remove();check(controls.panel.removed,"cleanup");
 return count;
}
console.log('Trade action controls: '+testTradeActions(mountOwnedTradeActions)+' checks passed');
