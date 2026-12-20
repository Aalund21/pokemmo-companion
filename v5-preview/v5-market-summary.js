/* Manual market observations, no GTL requests or account access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MarketSummary=api})(globalThis,function(){
'use strict';
const norm=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
const quote=row=>({row,prices:new Set([row.price])});
function group(rows,query='',now=Date.now()){
 const q=norm(query),groups=new Map();
 for(const row of rows||[]){
  if(!row||typeof row.name!=='string'||!Number.isFinite(row.price)||row.price<0||!Number.isFinite(row.at)||row.at<=0||row.at>now)continue;
  const name=norm(row.name),note=norm(row.note);
  if(!name||(q&&!(name+' '+note).includes(q)))continue;
  const key=JSON.stringify([name,note]);
  let g=groups.get(key);
  if(!g){g={key,count:0,last:null,prior:null};groups.set(key,g);}
  g.count++;
  // Keep only the two newest distinct timestamps. A tie retains its first row.
  if(!g.last||row.at>g.last.row.at){
   g.prior=g.last;
   g.last=quote(row);
  }else if(row.at===g.last.row.at){
   g.last.prices.add(row.price);
  }else if(!g.prior||row.at>g.prior.row.at){
   g.prior=quote(row);
  }else if(row.at===g.prior.row.at){
   g.prior.prices.add(row.price);
  }
 }
 return [...groups.values()].map(({key,count,last:latest,prior:previous})=>{
  const last=latest.row,prior=previous?.row??null;
  const change=previous&&latest.prices.size===1&&previous.prices.size===1?last.price-prior.price:null;
  return {key,name:last.name,note:last.note||'',last,prior,count,latestPrices:[...latest.prices],change};
 }).sort((a,b)=>b.last.at-a.last.at||a.name.localeCompare(b.name));
}
return {group};
});
(function(){
'use strict';
if(typeof document==='undefined'||typeof renderers==='undefined')return;
const old=renderers.Market,api=V5MarketSummary;
function panel(){
 const u=V().ui.marketSummaryV5??={q:'',page:0},now=Date.now(),rows=api.group(V().prices,u.q,now),page=V5Catalog.page(rows,u.page,12);
 const text=rows.length?'':'<p>No matching manual price observations. No additional entry is required to use this summary.</p>';
 return card('GTL reference · local observations','<p><b>No live GTL feed connected.</b> These are your own recorded quotes, not listing availability, a market-wide price or completed sales. Different notes (IVs, nature, item variant) are kept separate.</p><form data-market-summary><label>Find item or Pokémon<input type="search" name="q" placeholder="e.g. Leppa" value="'+esc(u.q)+'"></label><button type="submit">Search quotes</button></form><p>'+rows.length+' distinct quote groups · '+(page.index+1)+' / '+page.pages+'</p>'+page.rows.map(x=>'<div class="vrow" data-market-quote><div><b>'+esc(x.name)+' · '+(x.latestPrices.length>1?'Conflicting latest quotes':money(x.last.price))+'</b><small>'+esc(x.note||'Unspecified variant')+' · '+esc(timeText(x.last.at))+'</small><small>'+x.count+' manual observations'+(x.change!==null?' · change from prior '+(x.change>0?'+':'')+money(x.change):'')+'</small></div></div>').join('')+text+'<div class="flex"><button type="button" data-market-page="'+(page.index-1)+'" '+(!page.index?'disabled':'')+'>Previous</button><button type="button" data-market-page="'+(page.index+1)+'" '+(page.index+1>=page.pages?'disabled':'')+'>Next</button></div>');
}
document.addEventListener('submit',e=>{if(sub!=='Market'||!e.target.hasAttribute('data-market-summary'))return;e.preventDefault();const u=V().ui.marketSummaryV5??={};u.q=String(formData(e.target).q||'').slice(0,160);u.page=0;save();rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-market-page]');if(sub!=='Market'||!b)return;const u=V().ui.marketSummaryV5??={q:''};u.page=Math.max(0,Number(b.dataset.marketPage)||0);save();rerender()});
if(typeof old==='function')renderers.Market=()=>old()+panel();
})();
