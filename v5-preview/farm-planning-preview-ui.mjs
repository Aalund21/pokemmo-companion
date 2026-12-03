import { runFarmPreview } from './farm-planning-preview.mjs';
export function parseRows(raw,columns){
 if(typeof raw!=="string")throw Error("Enter comma-separated rows");
 return raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>{const values=line.split(",").map(x=>x.trim());if(values.length!==columns||values.some(x=>!x))throw Error("Invalid comma-separated row: "+line);return values;});
}
export function mountFarmPreview(doc,scheduler,run,FormDataClass=FormData){
 const form=doc.getElementById("planner"),crops=doc.getElementById("crops"),results=doc.getElementById("results"),add=doc.getElementById("add"),week=doc.getElementById("week");
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 const field=(parent,name,label,value,type="text",min,max)=>{
   const l=el("label",label),i=el(type==="textarea"?"textarea":"input");
   i.name=name;if(type!=="textarea")i.type=type;else i.rows=3;
   if(type==="checkbox")i.checked=!!value;else i.value=String(value);
   if(min!==undefined)i.min=String(min);if(max!==undefined)i.max=String(max);if(type!=="checkbox"&&name!=="water"&&!/^day[0-6]$/.test(name))i.required=true;
   l.append(i);parent.append(l);return i;
 };
 const fmt=x=>x===null?"Unknown":"₽"+BigInt(x).toLocaleString();
 const localTime=t=>new Date(t).toLocaleString();
 let counter=0;
 scheduler.days.forEach((day,i)=>field(week,"day"+i,day,"00:00-24:00"));
 const d=new Date(Math.ceil(Date.now()/900000)*900000);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());form.elements.start.value=d.toISOString().slice(0,16);
 function addCrop(){
   if(crops.children.length>=8)return;
   const id=++counter,fs=el("fieldset"),legend=el("legend","Candidate "+id),g=el("div");g.className="fields";fs.append(legend,g);
   const fields=[
     ["cropId","Crop asset key","example-berry"],["plotGroup","Plot group","patch-a"],["plots","Number of plots",12,"number",1,180],["earliestHours","Earliest planting offset (h)",0,"number",0,168],
     ["low","Low yield / plot",3,"number",0,100],["expected","Expected yield / plot",5,"number",0,100],["high","High yield / plot",7,"number",0,100],["reserve","Berries reserved",12,"number",0,18000],
     ["salePrice","Estimated sale per berry",200,"number",0,1000000000],["saleFee","Fixed total selling fee",100,"number",0,1000000000],["otherCost","Other batch cash cost",100,"number",0,1000000000],
     ["growth","Growth hours",20,"number",1,168],["wilt","Harvest window hours",8,"number",1,24],["maxGap","Max watering gap hours",12,"number",1,48],["water","Water windows after planting (hours)","8-12"],
     ["plant","Plant visit (min)",10,"number",1,120],["waterMinutes","Water visit (min)",10,"number",1,120],["harvest","Harvest visit (min)",10,"number",1,120],["buffer","Safety buffer (min)",30,"number",0,120]
   ];
   for(const args of fields)field(g,...args);
   const initial=field(fs,"initial","Include initial watering",true,"checkbox");initial.parentElement.className="check";
   field(fs,"seeds","Seed inputs: key, seeds per plot, owned quantity used, buy price, owned value","seed-a,3,12,100,80","textarea");
   const remove=el("button","Remove candidate");remove.type="button";remove.addEventListener("click",()=>{fs.remove();results.replaceChildren(el("h2","Results"),el("p","Candidates changed. Run comparison again."));add.disabled=false});fs.append(remove);fs.dataset.id="candidate-"+id;crops.append(fs);add.disabled=crops.children.length>=8;
 }
 add.addEventListener("click",()=>{addCrop();results.replaceChildren(el("h2","Results"),el("p","Candidates changed. Run comparison again."));});addCrop();
 function collect(){
   const data=new FormDataClass(form),n=k=>{const v=data.get(k);if(typeof v!=="string"||v.trim()==="")throw Error("Missing "+k);return Number(v)};
   const stock=parseRows(String(data.get("stock")??""),2).map(([assetKey,quantity])=>({assetKey,quantity:Number(quantity)}));
   const list=[...crops.children].map(fs=>{
     const f=k=>fs.querySelector('[name="'+k+'"]').value,num=k=>{const v=f(k);if(v.trim()==="")throw Error("Missing "+k);return Number(v)};
     return {id:fs.dataset.id,cropId:f("cropId").trim(),plotGroup:f("plotGroup").trim(),plots:num("plots"),earliestHours:num("earliestHours"),low:num("low"),expected:num("expected"),high:num("high"),reserve:num("reserve"),salePrice:num("salePrice"),saleFee:num("saleFee"),otherCost:num("otherCost"),timing:{growth:num("growth"),wilt:num("wilt"),maxGap:num("maxGap"),water:f("water"),initial:fs.querySelector('[name="initial"]').checked,duration:10,durations:{plant:num("plant"),water:num("waterMinutes"),harvest:num("harvest")},buffer:num("buffer")},seeds:parseRows(f("seeds"),5).map(([assetKey,perPlot,owned,purchasePrice,ownedValue])=>({assetKey,perPlot:Number(perPlot),owned:Number(owned),purchasePrice:Number(purchasePrice),ownedValue:Number(ownedValue)}))};
   });
   return {planningOnly:data.has("planningOnly"),start:Date.parse(String(data.get("start"))),hours:n("hours"),cashBudget:n("cashBudget"),objective:String(data.get("objective")),week:scheduler.days.map((_,i)=>String(data.get("day"+i)??"")),stock,crops:list};
 }
 function render(out){
   results.replaceChildren(el("h2","Results"));
   const line=(label,value)=>{const row=el("div");row.className="row";row.append(el("span",label),el("strong",value));results.append(row)};
   const p=out.result.portfolio;
   line("Selected candidates",out.result.selectedIds.join(", ")||"None");
   line("Cash reserved",fmt(p.cashReserved));line("Cash remaining",fmt(p.cashRemaining));
   for(const scenario of ["low","expected","high"])line(scenario+" economic profit",fmt(p.estimatedEconomicProfit[scenario]));
   results.append(el("p","Projection only. Owned seed value is included in economic cost; future sales are not assumed to fund later crops. One candidate schedule per crop, not a global schedule search."));
   results.append(el("h3","Selected visit timeline"));
   for(const v of out.visits)line(v.kind+" · "+v.cropId,localTime(v.start)+" – "+localTime(v.end));
   if(!out.visits.length)results.append(el("p","No selected visits."));
   const excluded=[...out.skipped,...out.result.excluded];
   if(excluded.length){results.append(el("h3","Excluded candidates"));for(const x of excluded)line(x.id,x.reason)}
   const unselected=[...crops.children].map(x=>x.dataset.id).filter(id=>!out.result.selectedIds.includes(id)&&!excluded.some(x=>x.id===id));
   if(unselected.length)line("Not selected by optimizer",unselected.join(", "));
 }
 form.addEventListener("input",()=>results.replaceChildren(el("h2","Results"),el("p","Inputs changed. Run comparison again.")));
 form.addEventListener("submit",e=>{e.preventDefault();try{render(run(collect(),scheduler))}catch(err){results.replaceChildren(el("h2","Results"));const p=el("p",err instanceof Error?err.message:"Unable to plan");p.className="error";results.append(p)}});
}
if(typeof document!=='undefined')mountFarmPreview(document,V5BerrySchedule,runFarmPreview);
