/* Manual market observations, no GTL requests or account access. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MarketSummary=api})(globalThis,function(){
'use strict';
const norm=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
function group(rows,query='',now=Date.now()){
 const q=norm(query),groups=new Map();
 for(const row of rows||[]){
  if(!row||typeof row.name!=='string'||!norm(row.name)||!Number.isFinite(row.price)||row.price<0||!Number.isFinite(row.at)||row.at<=0||row.at>now)continue;
  const name=norm(row.name),note=norm(row.note);
  if(q&&!(name+' '+note).includes(q))continue;
  const key=JSON.stringify([name,note]),g=groups.get(key)||{key,rows:[]};g.rows.push(row);groups.set(key,g);
 }
 return [...groups.values()].map(g=>{const sorted=g.rows.slice().sort((a,b)=>b.at-a.at),last=sorted[0],prior=sorted.find(x=>x.at<last.at),latestPrices=[...new Set(sorted.filter(x=>x.at===last.at).map(x=>x.price))],priorPrices=prior?[...new Set(sorted.filter(x=>x.at===prior.at).map(x=>x.price))]:[];return {key:g.key,name:last.name,note:last.note||'',last,prior:prior||null,count:sorted.length,latestPrices,change:prior&&latestPrices.length===1&&priorPrices.length===1?last.price-prior.price:null}}).sort((a,b)=>b.last.at-a.last.at||a.name.localeCompare(b.name));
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
