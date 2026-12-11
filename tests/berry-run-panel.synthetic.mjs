import { mountBerryRunPanel } from '../v5-preview/berry-run-panel.mjs';
import { compileBerryWorkflow } from '../v5-preview/berry-run-workflow.mjs';
import evidence from '../v5-preview/v5-evidence.js';
function panelTests(mount,compile,evidence){
 class N{constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.dataset={};this.checked=false;}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}addEventListener(k,f){this.listeners[k]=f}}
 const doc={createElement:t=>new N(t)},panel=new N("section"),all=n=>[n,...n.children.flatMap(all)],find=text=>all(panel).find(n=>n.textContent===text);
 const start=1000000000,now=start+60000;
 const route={scope:"s",start,route:[{id:"bed",node:"farm",location:"Example farm",region:"Unova",action:"harvest",targetIds:["p"],arrive:start,end:start+60000,legs:[{steps:["Example travel"]}]}]};
 const visit={stopId:"bed",reviewed:true,actions:[{id:"h",plotId:"p",cycleId:"old",action:"harvest",seconds:10,requires:[],labels:[]},{id:"plant",plotId:"p",cycleId:"new",action:"plant",seconds:10,requires:["h"],labels:[]},{id:"water",plotId:"p",cycleId:"new",action:"water",seconds:10,requires:["plant"],labels:[]}]};
 const plan=compile(route,[visit],"run");let stored=null,fail=false,saves=0;
 const args={plan,evidence,document:doc,clock:()=>now,load:(s,id)=>{if(s!=="s"||id!=="run")throw Error();return stored},save:(s,id,state)=>{if(fail)throw Error();stored=JSON.parse(JSON.stringify(state));saves++}};
 let count=0;const check=(x,n)=>{if(!x)throw Error(n);count++};
 const doComplete=()=>{const c=all(panel).find(n=>n.type==="checkbox");c.checked=true;c.listeners.change();find("Confirm action & save").listeners.click()};
 mount(panel,args);check(!!find("Example travel"),"travel");check(find("Confirm action & save").disabled,"confirmation");find("Confirm action & save").listeners.click();check(saves===0,"no unconfirmed action");doComplete();check(!!find("PLANT · p · cycle new"),"next action");check(saves===1,"save");
 mount(panel,args);check(!!find("PLANT · p · cycle new"),"resume");fail=true;doComplete();check(!!find("Save failed. Progress was not advanced.")&&saves===1,"failed save");fail=false;doComplete();check(!!find("WATER · p · cycle new"),"water");find("Skip action & save").listeners.click();check(saves===2,"skip confirmation");find("Confirm skip (may block later actions)").listeners.click();check(!!find("Run complete. Review skipped actions before starting another run."),"skip done");check(stored.records.at(-1).status==="skipped","skip saved");mount(panel,{...args,load:()=>({...stored,scope:"other"})});check(all(panel).some(n=>n.textContent==="Run needs review: invalid-resume"),"scope reject");return count;
}
console.log('Berry panel: '+panelTests(mountBerryRunPanel,compileBerryWorkflow,evidence)+' checks passed');
