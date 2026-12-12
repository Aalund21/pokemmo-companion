import { wealthPlotSeries, renderWealthPlot } from '../v5-preview/inventory-wealth-plot.mjs';
function plotTests(plot,render){
 const p=(day,n,complete=true)=>({at:`2026-12-0${day}T12:00:00Z`,knownEstimatedValue:n,totalEstimatedValue:complete?n:null});
 const data=[p(1,"100"),p(2,"200",false),p(4,"300"),p(5,"400")],r=plot(data),throws=f=>{try{f();return false}catch{return true}};
 const cases=[["known all points",()=>r.known.length===4],["gap separates lines",()=>r.complete.length===2&&r.complete[0].length===1&&r.complete[1].length===2],["actual time spacing",()=>r.known[1].x===25&&r.known[2].x===75],["scale",()=>r.known[0].y===75&&r.known[3].y===0],["unknown indicated",()=>r.hasUnknown],["zero values",()=>plot([p(1,"0")]).known[0].y===100],["one point centered",()=>plot([p(1,"1")]).known[0].x===50],["huge exact values",()=>plot([p(1,"999999999999999999999999999999999999")]).known[0].y===0],["chronological",()=>throws(()=>plot([p(2,"1"),p(1,"1")]))],["empty",()=>plot([]).complete.length===0]];
 let n=0;for(const [name,f] of cases){if(!f())throw Error(name);n++;}
 class N{constructor(tag){this.tag=tag;this.children=[];this.attrs={}}append(...x){this.children.push(...x)}setAttribute(k,v){this.attrs[k]=v}}
 const svg=render({createElementNS:(ns,tag)=>new N(tag)},data);
 if(svg.attrs.role!=="img"||svg.children.filter(x=>x.tag==="polyline").length!==2)throw Error("SVG lines");return n+1;
}
console.log('Wealth plot: '+plotTests(wealthPlotSeries,renderWealthPlot)+' checks passed');
