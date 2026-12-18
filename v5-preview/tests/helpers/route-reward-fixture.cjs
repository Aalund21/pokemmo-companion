const fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../../v5-route-reward-ui.js'),'utf8');
/* Evaluate the actual browser factory, not disconnected source slices. Dispatch all
   registered handlers in order using the test's existing synthetic document. */
module.exports=function rewardFixture(deps){
 const {document:doc,...globals}=deps,listeners=[];
 const context={...globals,document:{addEventListener(type,fn){if(type!=='click')throw Error('Unexpected reward event');listeners.push(fn)}}};
 const factory=new Function(...Object.keys(context),source+'\nreturn V5RouteRewardUI;')(...Object.values(context));
 const api=factory({A:deps.A,rs:deps.rs,checks:deps.checks,prefs:deps.prefs});
 api.registerBattleRewardLinks();
 if(doc)doc.addEventListener('click',e=>listeners.forEach(fn=>fn(e)));
 return api;
};
