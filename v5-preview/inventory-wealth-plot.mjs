// Chart for local estimated inventory snapshots. Known subtotal and fully priced total separated; unknown totals produce gaps, never zero. BigInt normalization preserves large integer estimates. No external scripts or network.
export function wealthPlotSeries(points){
 if(!Array.isArray(points)||points.length>365)throw Error("Invalid chart points");
 const decimal=x=>typeof x==="string"&&/^(0|[1-9]\d{0,35})$/.test(x);
 const rows=points.map(p=>{
   const time=Date.parse(p.at);
   if(!Number.isFinite(time)||!decimal(p.knownEstimatedValue)||p.totalEstimatedValue!==null&&(!decimal(p.totalEstimatedValue)||p.totalEstimatedValue!==p.knownEstimatedValue))throw Error("Invalid wealth chart point");
   return {time,known:BigInt(p.knownEstimatedValue),complete:p.totalEstimatedValue===null?null:BigInt(p.totalEstimatedValue)};
 });
 if(rows.some((p,i)=>i&&p.time<=rows[i-1].time))throw Error("Chart points out of order");
 const max=rows.reduce((n,p)=>p.known>n?p.known:n,0n),den=max||1n,first=rows[0]?.time??0,last=rows.at(-1)?.time??first;
 const coord=(p,v)=>({x:last===first?50:Math.round((p.time-first)/(last-first)*10000)/100,y:100-Number(v*10000n/den)/100});
 const known=rows.map(p=>coord(p,p.known)),complete=[];
 let segment=[];
 for(const p of rows){
   if(p.complete===null){if(segment.length)complete.push(segment);segment=[];}
   else segment.push(coord(p,p.complete));
 }
 if(segment.length)complete.push(segment);
 return {known,complete,maximum:max.toString(),hasUnknown:rows.some(p=>p.complete===null)};
}
export function renderWealthPlot(doc,points){
 const data=wealthPlotSeries(points),ns="http://www.w3.org/2000/svg",svg=doc.createElementNS(ns,"svg");
 const make=(tag,attrs)=>{const n=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n};
 for(const [k,v] of Object.entries({viewBox:"-4 -8 108 116",width:"100%",height:"200",role:"img","aria-label":"Estimated wealth history. Dashed line is known subtotal; solid line is complete valuation, with gaps for unpriced assets."}))svg.setAttribute(k,v);
 const title=make("title",{});title.textContent="Estimated wealth (not realized profit)";svg.append(title);
 for(const y of [0,25,50,75,100])svg.append(make("line",{x1:0,y1:y,x2:100,y2:y,stroke:"currentColor","stroke-opacity":0.15,"stroke-width":0.4}));
 const draw=(rows,color,dash)=>{if(rows.length>1)svg.append(make("polyline",{points:rows.map(p=>`${p.x},${p.y}`).join(" "),fill:"none",stroke:color,"stroke-width":1.3,"stroke-linejoin":"round",...(dash?{"stroke-dasharray":"2 2"}:{})}));for(const p of rows)svg.append(make("circle",{cx:p.x,cy:p.y,r:1.4,fill:color}));};
 draw(data.known,"#8497a7",true);for(const segment of data.complete)draw(segment,"#3bc894",false);
 return svg;
}
