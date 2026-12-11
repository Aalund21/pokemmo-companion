import { farmPlotCapacityReference } from '../v5-preview/farm-plot-capacity-reference.mjs';
import { renderPlotCapacity } from '../v5-preview/farm-plot-capacity-ui.mjs';
function capacityUiTests(render,reference){
 class N{constructor(tag){this.tag=tag;this.children=[];}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x;}}
 const doc={createElement:t=>new N(t)},panel=new N("section"),all=n=>[n,...n.children.flatMap(all)];
 render(panel,reference(),doc);
 const rows=all(panel),cases=[rows.some(n=>n.textContent?.includes("291 reported plots")),rows.some(n=>n.textContent==="Not established"),rows.some(n=>n.textContent?.includes("alternative 77")),rows.filter(n=>n.tag==="a").length===3,rows.some(n=>n.textContent?.includes("not available stock")),rows.some(n=>n.tag==="details")];
 if(cases.some(x=>!x))throw Error("capacity panel check");return cases.length;
}
console.log('Capacity UI: '+capacityUiTests(renderPlotCapacity,farmPlotCapacityReference)+' checks passed');
