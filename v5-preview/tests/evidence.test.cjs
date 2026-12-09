const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-evidence.js');
test('owned name mapping never guesses form IDs or original trainer',()=>{const r=A.ownedFlags(['Bulbasaur','Ivysaur'],[{species_name:'Bulbasaur',species_id:999,shiny:true,alpha:false},{species_name:'Ivysaur',alpha:true,shiny:'false'},{species_name:'Unknown form'}]);assert.deepEqual(r.flags,{1:{seen:true,shiny:true},2:{seen:true,alpha:true}});assert.deepEqual(r.unmatched,['unknown form']);assert.deepEqual(A.mergeFlags({1:{ot:true,alpha:true},3:{seen:true}},r.flags),{1:{ot:true,alpha:true,seen:true,shiny:true},2:{seen:true,alpha:true},3:{seen:true}})});
test('log scanning creates candidates only and excludes obvious private lines',()=>{const r=A.scan('whisper: Alpha secret\nTrainer defeated\nBerry watered\nnoise');assert.equal(r.matched,2);assert.equal(r.rows[0].line,2);assert.deepEqual(r.rows[1].kinds,['berry']);assert.equal(r.skipped,1);assert.throws(()=>A.scan('x'.repeat(12000001)))});
test('reviewed event dedupes and excludes raw source text',()=>{const input={kind:'battle',label:'Reviewed trainer victory',at:'2020-01-01T00:00:00Z',raw:'secret'};const a=A.append([],input);assert.equal(a.rows.length,1);assert.equal(A.append(a.rows,input).duplicate,true);assert.ok(!JSON.stringify(a).includes('secret'));assert.throws(()=>A.append([], {...input,kind:'invalid'}));assert.throws(()=>A.append([], {...input,at:'invalid'}))});

test('strict log preview admits only recognized channel envelopes, never private or unknown channels',()=>{
 const x=A.structuredScan('[12:34:56] [Battle] Trainer defeated!\r\n[Whisper] Alpha secret\n[Global] I caught Pikachu\n[System] Berry watered\nTrainer defeated\n[Battle] Pikachu used Thunderbolt!\n[Battle] incomplete');
 assert.equal(x.rows.length,3);assert.equal(x.rows[0].printedTime,'12:34:56');assert.deepEqual(x.rows.map(r=>r.channel),['battle','system','battle']);assert.equal(x.partial,true);
 assert.ok(!JSON.stringify(x).includes('Alpha secret'));assert.ok(!JSON.stringify(x).includes('I caught Pikachu'));
});
test('incremental parser retains partial lines, handles split CRLF and discards oversized lines until newline',()=>{
 let q=A.streamChunk(A.streamState(),'[Battle] Trainer def');assert.equal(q.rows.length,0);
 q=A.streamChunk(q.state,'eated!\r');assert.equal(q.rows.length,0);
 q=A.streamChunk(q.state,'\n[System] '+ 'x'.repeat(2100));assert.equal(q.rows.length,1);assert.equal(q.rows[0].line,1);assert.equal(q.state.discard,true);
 q=A.streamChunk(q.state,'[Battle] Trainer defeated\n[System] Berry watered\n');assert.equal(q.rows.length,1);assert.equal(q.rows[0].line,3);
});

test('file identities are isolated by account and folder, new files require confirmation, and rotation stops old cursors',()=>{
 const a={id:'disk:1',name:'Élodie 🐉.log',size:100,modified:10},b={id:'disk:2',name:'Élodie 🐉.log',size:25,modified:20};
 const claims=A.claimFile({},'account-A','folder-A',a,true);
 assert.equal(A.discoverFiles('account-B','folder-B',[a,b],claims).length,1);
 assert.equal(A.discoverFiles('account-A','folder-A',[a,b],claims)[1].status,'New identity — approval required');
 assert.throws(()=>A.claimFile(claims,'account-B','folder-B',a,true));
 assert.throws(()=>A.claimFile(claims,'account-A','folder-A',b,false));
 assert.equal(A.readPlan('account-A','folder-A',a,claims).offset,100);
 assert.equal(A.readPlan('account-B','folder-B',a,claims).read,false);
 const cursor={account:'account-A',folder:'folder-A',id:a.id,offset:100,modified:10};
 assert.equal(A.readPlan('account-A','folder-A',{...a,size:110,modified:11},claims,cursor).read,true);
 assert.equal(A.readPlan('account-A','folder-A',{...a,size:50,modified:11},claims,cursor).read,false);
 assert.equal(A.readPlan('account-A','folder-A',b,claims,cursor).read,false);
 assert.equal(A.readPlan('account-A','folder-A',{...a,modified:11},claims,cursor).read,false);
 assert.equal(A.discoverFiles('account-A','folder-A',[{...a,name:'../other.log'}],claims).length,0);
});
test('UTF-8/UTF-16 decoding and incremental Unicode tolerate split code points but reject malformed bytes',()=>{
 const str='[Battle] Élodie’s 🐉 used Thunderbolt!\n',bytes=new TextEncoder().encode(str);
 const stream=A.byteStream(),index=bytes.findIndex(x=>x===0xf0)+2;
 assert.equal(stream.push(bytes.slice(0,index)).rows.length,0);
 const q=stream.push(bytes.slice(index));assert.equal(q.rows.length,1);assert.ok(q.rows[0].text.includes('🐉'));
 stream.close();assert.ok(stream.push(bytes).error);
 const malformed=A.byteStream();assert.ok(malformed.push(Uint8Array.of(255,255)).error);assert.equal(malformed.push(bytes).rows.length,0);
 assert.equal(A.snapshotText(bytes).text,str);
 assert.equal(A.snapshotText(Uint8Array.of(255,254,65,0)).text,'A');
 assert.ok(A.snapshotText(Uint8Array.of(0xff,0xff)).error);
 assert.equal(A.channelCandidate('[Battle] Trainer defeated\u202e!'),null);
 assert.throws(()=>A.append([],{kind:'battle',label:'bad\u0000label',at:'2020-01-01T00:00:00Z'}));
});

test('log location hints use exact provisional envelopes and never treat ordinary chat or trainer Pokémon as wild encounters',()=>{
 const q=A.structuredScan('[12:00:00] [Battle] A wild Pidgey appeared!\n[System] You entered Route 3!\n[Global] A wild Pidgey appeared!\n[Battle] Pidgey used Gust!\n');
 assert.equal(q.rows.length,3);
 assert.deepEqual(q.rows.map(A.logEncounter).filter(Boolean).map(x=>x.name),['Pidgey']);
 assert.deepEqual(q.rows.map(A.logLocation).filter(Boolean).map(x=>x.name),['Route 3']);
 assert.equal(A.logEncounter({channel:'global',text:'A wild Pidgey appeared!'}),null);
});
test('same-area inference intersects species references and preserves ambiguity, regional separation and duplicate observations',()=>{
 const loc=(region,base,method='Grass')=>({region_name:region,location_name:base,location_name_full:base,type:method,min_level:2,max_level:5});
 const species=[{id:16,name:'Pidgey',locations:[loc('Kanto','Route 3'),loc('Kanto','Route 4'),loc('Johto','Route 3')]},{id:19,name:'Rattata',locations:[loc('Kanto','Route 3'),loc('Johto','Route 3')]},{id:25,name:'Pikachu',locations:[loc('Kanto','Forest')]}];
 const routes=[{id:'k3',region:'Kanto',name:'Route 3'},{id:'j3',region:'Johto',name:'Route 3'}],assign={byKey:new Map([[JSON.stringify(['kanto','route 3','route 3']),'k3'],[JSON.stringify(['johto','route 3','route 3']),'j3']])};
 const obs=[{name:'Pidgey'},{name:'Rattata'},{name:'Pidgey'}];
 const q=A.locationCandidates(obs,species,routes,assign);
 assert.equal(q.status,'Multiple listed candidates');assert.equal(q.rows.length,2);assert.equal(q.resolved.length,2);
 const one=A.locationCandidates(obs,species,routes,assign,{region:'Kanto'});
 assert.equal(one.rows[0].routeId,'k3');assert.equal(one.status,'One listed candidate — not confirmed');
 assert.equal(A.locationCandidates([...obs,{name:'Unknown nickname'}],species,routes,assign).complete,false);
 assert.equal(A.locationCandidates([...obs,{name:'Unknown nickname'}],species,routes,assign).rows.length,0);
 assert.equal(A.locationCandidates([{name:'Pidgey'},{name:'Pikachu'}],species,routes,assign).rows.length,0);
 assert.equal(A.locationCandidates(obs,species,routes,assign,{method:'Surf'}).complete,false);
 assert.equal(A.explicitAreaCandidates({name:'Route 3'},routes).length,2);
 assert.equal(A.explicitAreaCandidates({name:'Route 3'},routes,'Kanto')[0].id,'k3');
});
test('encounter export shape review exposes only field names and counts, never private history values',()=>{
 const q=A.encounterExportShape({Wild:{total_encounter:12,history:[{species_name:'private-value',location:'private-area'}],data:[{species_id:16}]}});
 assert.equal(q[0].historyCount,1);assert.deepEqual(q[0].historyFields,['location','species_name']);
 assert.ok(!JSON.stringify(q).includes('private-value'));assert.ok(!JSON.stringify(q).includes('private-area'));
});

test('GTL candidate parsing accepts only explicit own completed system transactions',()=>{
 const q=A.structuredScan('[System] GTL: You bought 10 x Leppa Berry for ¥12,000 total!\n[System] GTL: You sold 2 × Leppa Berry for 1,300 Pokéyen each!\n[Global] GTL: You bought 10 x Leppa Berry for 12,000 total!\n[System] GTL: You listed Leppa Berry for 1,000!\n[System] GTL: You sold Leppa Berry for 1,000!\n');
 const t=q.rows.map(A.logTrade).filter(Boolean);assert.equal(t.length,3);
 assert.deepEqual(t.map(x=>[x.side,x.quantity,x.amount,x.basis]),[['buy',10,12000,'total'],['sell',2,1300,'each'],['sell',null,1000,null]]);
 assert.equal(A.logTrade({channel:'system',text:'GTL: You bought 0 x Leppa Berry for 500!'}),null);
 assert.equal(A.logTrade({channel:'system',text:'GTL: You bought Leppa Berry for 12,34!'}),null);
});
test('reviewed GTL amounts require exact identity, explicit quantity and basis; duplicate fills are not double-counted',()=>{
 const item=[{id:1,name:'Leppa Berry'}],candidate=A.logTrade({channel:'system',text:'GTL: You bought 10 x Leppa Berry for 12,000 total!'}),f={confirmed:true,quantity:'10',basis:'total',at:'2025-01-01T00:00:00Z',fee:'',reference:''};
 const x=A.reviewTrade(candidate,f,item,[]);assert.equal(x.unit,1200);assert.equal(x.fee,null);
 assert.throws(()=>A.reviewTrade(candidate,{...f,quantity:'1'},item,[]));
 assert.throws(()=>A.reviewTrade(candidate,{...f,basis:'each'},item,[]));
 assert.throws(()=>A.reviewTrade(candidate,{...f,at:'invalid'},item,[]));
 assert.throws(()=>A.reviewTrade(candidate,f,item,[{id:5,name:'Leppa Berry'}]));
 const q=A.appendTrade([],x);assert.equal(q.rows.length,1);assert.equal(A.appendTrade(q.rows,x).duplicate,true);
 assert.throws(()=>A.appendTrade(q.rows,{...x,reference:'second'}));
});
test('observed item prices separate buys and sells, weight by quantity and exclude unverified Pokémon',()=>{
 const items=[{id:1,name:'Leppa Berry'}],species=[{id:25,name:'Pikachu'}],f={confirmed:true,quantity:'2',basis:'each',at:'2025-01-01T00:00:00Z',fee:'0'};
 const make=(line,form)=>A.reviewTrade(A.logTrade({channel:'system',text:line}),form,items,species);
 const rows=[make('GTL: You bought 2 x Leppa Berry for 100 each!',f),make('GTL: You bought 8 x Leppa Berry for 200 each!',{...f,quantity:'8',at:'2025-01-02T00:00:00Z'}),make('GTL: You sold 2 x Leppa Berry for 300 each!',f),make('GTL: You sold 1 x Pikachu for 50000 total!',{...f,quantity:'1',basis:'total'})];
 const q=A.tradePrices(rows);assert.equal(q.length,2);assert.equal(q[0].weighted,180);assert.equal(q[0].latest.unit,200);assert.equal(q[1].weighted,300);assert.equal(rows[3].priceComparable,false);
 assert.equal(A.tradePrices([]).length,0);
});

test('planning quotes reject stale, future, mismatched and other-side observations; manual zero takes priority',()=>{
 const now=Date.UTC(2026,0,31),day=86400000,items=[{id:1,name:'Leppa Berry'},{id:2,name:'Everstone'}],base={source:'reviewed-local-gtl-log',kind:'item',subjectId:1,name:'Leppa Berry',priceComparable:true,side:'buy',quantity:2,total:201,at:now-day};
 const rows=[base,{...base,quantity:3,total:400,at:now-2*day},{...base,side:'sell',total:500},{...base,at:now-40*day,total:99999},{...base,at:now+day,total:99999},{...base,name:'Wrong identity',total:99999},{...base,source:'other',total:99999}];
 const q=A.planningQuotes(rows,items,{days:30},now);
 assert.equal(q[1].price,121);assert.equal(q[1].samples,2);
 assert.equal(A.planningQuotes(rows,items,{days:30,mode:'latest'},now)[1].price,101);
 const sell=A.planningQuotes(rows,items,{side:'sell',days:30},now);assert.equal(sell[1].price,250);
 const merged=A.planningPrices({1:0,2:''},q);assert.deepEqual(merged.prices,{1:0});assert.equal(merged.sources[1].source,'manual quote');
 assert.deepEqual(A.planningPrices({1:''},q).prices,{1:121});
 const inv=A.inventoryEstimate([{id:1,qty:4},{id:2,qty:2}],sell);assert.equal(inv.known,1000);assert.equal(inv.total,null);assert.equal(inv.unknown,1);
 assert.throws(()=>A.inventoryEstimate([{id:1,qty:1},{id:1,qty:1}],sell));
});

test('explicit purchase-lot links conserve gross and fee rounding across partial sales',()=>{
 const base={source:'reviewed-local-gtl-log',kind:'item',subjectId:1,name:'Leppa Berry',priceComparable:true,quantity:3,total:100,fee:2,at:1000,side:'buy',key:'b'};
 const a={...base,side:'sell',key:'s1',quantity:1,total:50,fee:2,at:2000},b={...a,key:'s2',quantity:2,total:100,fee:3,at:3000},rows=[base,a,b];
 let links=A.addTradeLink(rows,[],{buy:'b',sell:'s1',qty:1,confirmed:true});
 links=A.addTradeLink(rows,links,{buy:'b',sell:'s2',qty:2,confirmed:true});
 const q=A.tradeLots(rows,links);
 assert.equal(q.buys[0].remaining,0);assert.equal(q.sales[0].knownCost+q.sales[1].knownCost,102);
 assert.equal(q.knownProfit,43);assert.equal(q.unresolved,0);
 assert.throws(()=>A.addTradeLink(rows,links,{buy:'b',sell:'s1',qty:1,confirmed:true}));
 assert.equal(A.tradeLots(rows,links.slice(0,1)).sales[1].profit,null);
 assert.equal(A.tradeLots(rows,links.slice(0,1)).buys[0].remaining,2);
 assert.deepEqual(A.reconcileTradeStock(q,[{id:1,qty:5}]).map(x=>[x.unassigned,x.recordedStock,x.difference]),[[0,5,5]]);
});
test('unmatched sales, unknown fees, later purchases and species mismatches cannot produce known profit',()=>{
 const b={source:'reviewed-local-gtl-log',kind:'item',subjectId:1,name:'Leppa Berry',priceComparable:true,quantity:2,total:100,fee:null,at:1000,side:'buy',key:'b'},s={...b,side:'sell',key:'s',total:200,fee:0,at:2000},rows=[b,s];
 const input={buy:'b',sell:'s',qty:2,confirmed:true},links=A.addTradeLink(rows,[],input);
 assert.equal(A.tradeLots(rows,links).sales[0].profit,null);
 assert.equal(A.tradeLots(A.correctTradeFee(rows,'b','0',true),links).sales[0].profit,100);
 assert.equal(rows[0].fee,null);
 assert.throws(()=>A.addTradeLink(rows,[],{...input,qty:3}));
 assert.throws(()=>A.addTradeLink(rows,[],{...input,confirmed:false}));
 assert.throws(()=>A.addTradeLink([{...b,at:3000},s],[],input));
 assert.throws(()=>A.addTradeLink([b,{...s,subjectId:2}],[],input));
 assert.throws(()=>A.correctTradeFee(rows,'s','201',true));
});
test('Pokémon comparisons require complete verified exact attributes and never combine different sides or variants',()=>{
 const r={source:'reviewed-local-gtl-log',kind:'pokemon',quantity:1,subjectId:25,name:'Pikachu',side:'buy',total:1000,at:1000},f={confirmed:true,iv:'31/0/0/0/0/31',ev:'0/0/0/0/0/0',level:'1',form:'Base',nature:'Jolly',ability:'Static',gender:'male',variant:'ordinary',breed:'eligible'},a=A.pokemonTradeAttributes(r,f);
 const rows=[{...r,attributes:a},{...r,total:2000,at:2000,attributes:a},{...r,total:9000,attributes:{...a,variant:'shiny'}},{...r,total:4000,side:'sell',attributes:a},r];
 const q=A.pokemonTradeGroups(rows);
 assert.equal(q.length,3);assert.equal(q.find(x=>x.count===2).average,1500);
 assert.equal(q.find(x=>x.attributes.variant==='shiny').average,9000);
 assert.throws(()=>A.pokemonTradeAttributes(r,{...f,ev:'252/252/252/0/0/0'}));
 assert.throws(()=>A.pokemonTradeAttributes(r,{...f,iv:'31/31/31/31/31/32'}));
 assert.throws(()=>A.pokemonTradeAttributes(r,{...f,ability:''}));
 assert.throws(()=>A.pokemonTradeAttributes(r,{...f,confirmed:false}));
});

test('actual production lots support partial sales and explicit zero cost without becoming market quotes',()=>{
 const items=[{id:1,name:'Leppa Berry'}],f={confirmed:true,kind:'farm',id:'batch1',reference:'Harvest A',subjectId:'1',quantity:'100',at:'2026-01-01T00:00:00Z',materials:'4000',tools:'1000',fees:'0',other:'0'},now=Date.UTC(2026,0,5),lot=A.productionLot(f,items,now);
 const sale={source:'reviewed-local-gtl-log',kind:'item',side:'sell',key:'s',subjectId:1,name:'Leppa Berry',priceComparable:true,quantity:60,total:12000,fee:600,at:now-86400000};
 const links=A.addTradeLink([sale],[],{buy:lot.key,sell:'s',qty:60,confirmed:true},now,[lot]),q=A.tradeLots([sale],links,now,[lot]);
 assert.equal(q.sales[0].profit,8400);assert.equal(q.buys[0].remaining,40);assert.equal(A.tradePrices([sale]).length,1);
 assert.throws(()=>A.tradeLots([sale],links,now,[]));
 assert.throws(()=>A.tradeLots([sale],[],now,[lot,{...lot,key:'production:other'}]));
 assert.throws(()=>A.productionLot({...f,materials:''},items,now));
 const free=A.productionLot({...f,id:'free',reference:'Free output',materials:'0',tools:'0'},items,now);
 assert.equal(A.tradeLots([],[],now,[free]).buys[0].trade.total,0);
});
test('daily historical prices maintain separate buy and sale buckets, omit empty days and reject out-of-window samples',()=>{
 const now=Date.UTC(2026,0,10),day=86400000,r={source:'reviewed-local-gtl-log',kind:'item',priceComparable:true,subjectId:1,side:'buy',quantity:2,total:200,at:now-day};
 const q=A.priceTrend([r,{...r,quantity:3,total:600},{...r,side:'sell',total:500},{...r,at:now-40*day},{...r,at:now+day},{...r,subjectId:2},{...r,source:'reviewed-production'}],1,30,now);
 assert.equal(q.length,2);assert.equal(q[0].weighted,160);assert.equal(q[0].count,2);assert.equal(q[1].weighted,250);
});

test('material reservations share finite purchase quantities with sales and remain within declared batch cost',()=>{
 const now=Date.UTC(2026,0,10),b={source:'reviewed-local-gtl-log',kind:'item',side:'buy',key:'b',subjectId:1,name:'Seed',priceComparable:true,quantity:10,total:100,fee:0,at:now-9000},s={...b,key:'s',side:'sell',quantity:7,total:140,at:now-1000};
 const lot={key:'production:a',kind:'farm',subjectId:2,name:'Berry',quantity:10,at:now-5000,reference:'Batch A',costs:{materials:50,tools:0,fees:0,other:0},confirmed:true},rows=[b,s];
 const next=A.addMaterialLink(rows,[],[lot],{batch:lot.key,buy:'b',qty:4,confirmed:true},now);
 const q=A.tradeLots(rows,[],now,next);assert.equal(q.materialRows[0].cost,40);assert.equal(q.buys.find(x=>x.trade.key==='b').remaining,6);
 assert.throws(()=>A.addTradeLink(rows,[],{buy:'b',sell:'s',qty:7,confirmed:true},now,next));
 assert.throws(()=>A.addMaterialLink(rows,[],[lot],{batch:lot.key,buy:'b',qty:6,confirmed:true},now));
 assert.throws(()=>A.addMaterialLink([{...b,fee:null},s],[],[lot],{batch:lot.key,buy:'b',qty:4,confirmed:true},now));
 assert.equal(lot.inputs,undefined);
});
test('breeding sale assignments require completed exact offspring, additional cost and unchanged project evidence',()=>{
 const opt={stepProgress:p=>({complete:p.complete}),projectCosts:p=>({actualCash:p.cash,blocked:false,pendingIntermediateEvolutions:0})},p={id:'p',complete:true,cash:500,targetId:25,completedSteps:[{stepId:'root',at:1000,cash:500,offspring:{id:'mon1',speciesId:25}}]},s={source:'reviewed-local-gtl-log',kind:'pokemon',side:'sell',key:'s',quantity:1,subjectId:25,total:2000,fee:100,at:2000};
 const f={sale:'s',projectId:'p',extraCost:'200',confirmed:true},links=A.linkBreedingSale([s],[p],[],f,opt);
 assert.equal(A.breedingSaleReview([s],[p],links,opt).knownProfit,1200);
 assert.equal(A.breedingSaleReview([{...s,fee:null}],[p],links,opt).rows[0].profit,null);
 assert.equal(A.breedingSaleReview([s],[{...p,completedSteps:[{...p.completedSteps[0],cash:501}],cash:501}],links,opt).rows[0].profit,null);
 assert.throws(()=>A.linkBreedingSale([s],[{...p,complete:false}],[],f,opt));
 assert.throws(()=>A.linkBreedingSale([s],[p],links,f,opt));
 assert.throws(()=>A.linkBreedingSale([{...s,subjectId:26}],[p],[],f,opt));
 assert.throws(()=>A.linkBreedingSale([s],[p],[],{...f,extraCost:''},opt));
 assert.throws(()=>A.breedingSaleBasis({...p,targetId:26},opt));
});

test('reviewed log actions require exact unique matches and preserve newer victory timers',()=>{
 const now=Date.UTC(2026,0,10),at='2026-01-09T00:00:00Z',ms=Date.parse(at),rematch={kind:id=>id.startsWith('gym:')?'gym':id.startsWith('npc:')?'trainer':null,recordWin:(a,records,last)=>({...records,[a.id]:{last,override:0}})};
 const refs={species:[{id:25,name:'Pikachu'}],items:[{id:1,name:'Leppa Berry'}],activities:[{id:'npc:1',name:'Youngster Joey',region:'Johto'},{id:'npc:2',name:'Youngster Joey',region:'Kanto'},{id:'gym:1',name:'Brock',region:'Kanto'}],rematch,completedRegions:{}};
 const rows=A.structuredScan('[Battle] You caught a wild Pikachu!\n[System] You defeated Youngster Joey!\n[System] You obtained 5 × Leppa Berry!\n[Global] You caught Pikachu!\n[Battle] Pikachu used Thunderbolt!\n[System] You watered Berry Plot!\n').rows.map(A.logTrackerEvent).filter(Boolean);
 assert.deepEqual(rows.map(x=>x.kind),['catch','victory','item','water']);
 const f={at,confirmed:true,target:'25'},e=A.reviewTrackerEvent(rows[0],f,refs,now),q=A.applyTrackerEvent(e,{dex:{25:{shiny:true}},records:{}},refs,now);
 assert.deepEqual(q.dex[25],{shiny:true,seen:true,ot:true});
 assert.equal(A.applyTrackerEvent(e,q,refs,now).duplicate,true);
 assert.throws(()=>A.reviewTrackerEvent(rows[1],{...f,target:'npc:1'},refs,now));
 const win=A.reviewTrackerEvent(rows[1],{...f,target:'npc:1',region:'Johto'},refs,now);
 const newer=A.applyTrackerEvent(win,{...q,records:{'npc:1':{last:ms+1000}}},refs,now);assert.equal(newer.records['npc:1'].last,ms+1000);
 assert.equal(A.applyTrackerEvent(win,q,refs,now).records['npc:1'].last,ms);
 const gym=A.reviewTrackerEvent({kind:'victory',name:'Brock'},{...f,target:'gym:1',region:'Kanto'},refs,now);
 assert.throws(()=>A.applyTrackerEvent(gym,q,refs,now));
 const item=A.reviewTrackerEvent(rows[2],{...f,target:'1'},refs,now),got=A.applyTrackerEvent(item,q,refs,now);
 assert.equal(got.events.at(-1).qty,5);assert.equal(got.dex,q.dex);assert.equal(got.records,q.records);
 assert.throws(()=>A.reviewTrackerEvent(rows[0],{...f,confirmed:false},refs,now));
});

test('reviewed item sources preserve one-time checkpoint choices and reject duplicate assignments',()=>{
 const event={key:'e',kind:'item',name:'Revive',source:'reviewed-local-log'},route={id:'r',region:'Kanto',name:'Route 1',items:[{id:'a',name:'Revive',kind:'hidden'},{id:'b',name:'Revive',repeat:'daily'},{id:'c',name:'Revive',identityUnknown:true}]},routes=[route],key=JSON.stringify(['r','items','a']),tools={completion:(r,k,x,c)=>({done:!!c[key],excluded:!!c.excluded,conflict:false}),checkpoint:(rs,k)=>k===key?{route,entry:route.items[0]}:null,setCompletion:(r,k,id,c,v)=>({...c,[key]:v})};
 assert.equal(A.itemCheckpointCandidates(event,routes,{},tools).length,1);
 const q=A.reviewItemCheckpoint(event,{key,confirmed:true},routes,{},[],tools);assert.equal(q.checks[key],true);assert.equal(q.assignments[0].event,'e');
 assert.throws(()=>A.reviewItemCheckpoint(event,{key,confirmed:true},routes,{},q.assignments,tools));
 assert.throws(()=>A.reviewItemCheckpoint(event,{key,confirmed:true},routes,{excluded:true},[],tools));
 assert.throws(()=>A.reviewItemCheckpoint(event,{key,confirmed:false},routes,{},[],tools));
});

test('berry log handoffs require exact active whole-bed confirmation, preserve newer observations and reject repeated assignment',()=>{
 const personal=require('../v5-personal-events.js'),now=Date.UTC(2026,0,10),at='2026-01-09T00:00:00Z',catalog=[{name:'Leppa',hours:20}],a={id:'a',name:'Leppa',location:'Unova / bed A',plots:12,start:now-2*86400000,done:0},b={...a,id:'b',location:'Unova / bed B'},batches=[a,b];
 const water=A.logTrackerEvent({channel:'system',text:'You watered Leppa Berries!'}),harvest=A.logTrackerEvent({channel:'system',text:'You harvested 72 × Leppa Berry!'});
 assert.equal(A.logFarmCandidates(water,batches,catalog).length,2);
 assert.equal(A.logFarmCandidates(A.logTrackerEvent({channel:'system',text:'You watered Unova / bed A!'}),batches,catalog)[0].id,'a');
 const f={confirmed:true,batchId:'a',at,checkHours:'4'},q=A.reviewFarmLog(water,f,batches,[],[],catalog,personal,now);
 assert.equal(q.batches[0].observation.checkHours,4);assert.equal(q.batches[1],b);
 assert.throws(()=>A.reviewFarmLog(water,{...f,batchId:'b'},q.batches,q.history,q.appliedEvents,catalog,personal,now));
 assert.throws(()=>A.reviewFarmLog(water,{...f,at:'2026-01-08T12:00:00Z'},q.batches,q.history,q.appliedEvents,catalog,personal,now));
 assert.throws(()=>A.reviewFarmLog(harvest,{...f,quantity:'71',at:'2026-01-09T08:00:00Z'},q.batches,q.history,q.appliedEvents,catalog,personal,now));
 const h=A.reviewFarmLog(harvest,{...f,quantity:'72',at:'2026-01-09T08:00:00Z'},q.batches,q.history,q.appliedEvents,catalog,personal,now);
 assert.equal(h.batches[0].actual,72);assert.ok(h.batches[0].done);assert.equal(h.batches[1].done,0);
 assert.equal(A.logFarmCandidates(harvest,h.batches,catalog).length,1);
 assert.throws(()=>A.reviewFarmLog(water,{...f,confirmed:false},batches,[],[],catalog,personal,now));
});

test('battle payouts require nearby battle-specific evidence, exact verified identity and an active earnings run',()=>{
 const rematch=require('../v5-rematch.js'),now=Date.UTC(2026,0,10),at='2026-01-09T00:05:00Z',paidAt='2026-01-09T00:05:01Z',activity={id:'npc:joey',name:'Youngster Joey',region:'Johto',eligible:true};
 const rows=A.structuredScan('[Battle] You defeated Youngster Joey!\n[System] You received 12,345 Pokéyen for winning the battle!\n[System] You received 100 Pokéyen!\n[Battle] You defeated Youngster Ben!\n[System] You earned 500 Pokéyen from the battle!\n').rows;
 const v=A.logTrackerEvent(rows[0]),ps=A.payoutCandidates(v,rows);assert.equal(ps.length,1);assert.equal(ps[0].amount,12345);
 assert.equal(A.logPayout({channel:'system',text:'You received 100 Pokéyen!'}),null);
 assert.equal(A.logPayout({channel:'global',text:'You received 123 Pokéyen for winning!'}),null);
 const refs={activities:[activity],rematch,completedRegions:{Johto:true}},run=rematch.runStart('run1','Route',Date.parse('2026-01-09T00:00:00Z'),'none',now),existing={events:[],dex:{},records:{},run,payouts:[]},f={target:activity.id,region:'Johto',at,paidAt,gross:'12345',minutes:'2',confirmed:true};
 const q=A.reviewRunPayout(v,ps[0],f,existing,refs,now);
 assert.equal(q.run.battles[0].gross,12345);assert.equal(q.records[activity.id].last,Date.parse(at));assert.equal(q.payouts.length,1);assert.equal(run.battles.length,0);
 assert.throws(()=>A.reviewRunPayout(v,ps[0],f,q,refs,now));
 assert.throws(()=>A.reviewRunPayout(v,ps[0],{...f,gross:'12344'},existing,refs,now));
 assert.throws(()=>A.reviewRunPayout(v,ps[0],{...f,paidAt:'2026-01-09T00:08:00Z'},existing,refs,now));
 assert.throws(()=>A.reviewRunPayout(v,ps[0],f,{...existing,run:null},refs,now));
 assert.throws(()=>A.reviewRunPayout(v,ps[0],f,{...existing,records:{[activity.id]:{last:Date.parse(at)}}},refs,now));
});

test('reviewed area arrivals retain chronological history, require exact region-area identity and reject conflicting timestamps',()=>{
 const now=Date.UTC(2026,0,10),routes=[{id:'a',region:'Kanto',name:'Route 1'},{id:'b',region:'Unova',name:'Route 1'},{id:'c',region:'Johto',name:'Route 30'}],x=A.logLocation({channel:'system',text:'You entered Route 1!'}),f={confirmed:true,routeId:'b',at:'2026-01-09T00:00:00Z'};
 const q=A.reviewArrival(x,f,routes,[],now);assert.equal(A.latestArrival(q.history,routes).routeId,'b');
 assert.equal(A.reviewArrival(x,f,routes,q.history,now).duplicate,true);
 assert.throws(()=>A.reviewArrival(x,{...f,routeId:'a'},routes,q.history,now));
 assert.throws(()=>A.reviewArrival(x,{...f,routeId:'c'},routes,q.history,now));
 assert.throws(()=>A.reviewArrival(x,{...f,confirmed:false},routes,q.history,now));
 const older=A.reviewArrival(x,{...f,routeId:'a',at:'2026-01-08T00:00:00Z'},routes,q.history,now);
 assert.equal(A.latestArrival(older.history,routes).routeId,'b');assert.equal(older.history[0].routeId,'a');
 assert.equal(A.latestArrival(q.history,routes.filter(r=>r.id!=='b')).available,false);
});
test('evolution review requires exact direct species reference and separately verified OT credit',()=>{
 const personal=require('../v5-personal-events.js'),now=Date.UTC(2026,0,10),species=[{id:1,name:'Bulbasaur',evolutions:[{id:2}]},{id:2,name:'Ivysaur',evolutions:[{id:3}]},{id:3,name:'Venusaur'}],names=species.map(x=>x.name),at='2026-01-09T00:00:00Z';
 const rows=A.structuredScan('[System] Your Bulbasaur evolved into Ivysaur!\n[Global] Your Bulbasaur evolved into Ivysaur!\n[System] Your Bulbasaur evolved into Venusaur!\n').rows;
 const x=A.logEvolution(rows[0]),f={confirmed:true,at,ot:false},existing={dex:{2:{shiny:true}},history:[],events:[]},q=A.reviewEvolution(x,f,species,names,existing,personal,now);
 assert.equal(rows.length,2);assert.equal(A.evolutionCandidate(A.logEvolution(rows[1]),species),null);
 assert.deepEqual(q.dex[2],{shiny:true,seen:true});assert.equal(q.events[0].from,1);
 assert.equal(A.reviewEvolution(x,f,species,names,q,personal,now).duplicate,true);
 assert.throws(()=>A.reviewEvolution(x,{...f,confirmed:false},species,names,existing,personal,now));
 assert.throws(()=>A.reviewEvolution(x,f,species,['Wrong','Ivysaur','Venusaur'],existing,personal,now));
 assert.equal(A.reviewEvolution(x,{...f,ot:true},species,names,existing,personal,now).dex[2].ot,true);
 assert.equal(A.evolutionCandidate(A.logEvolution({channel:'system',text:'Your Buddy evolved into Ivysaur!'}),species),null);
});

test('gameplay reference prioritizes latest reviewed context, exact trainer identity and unfinished one-time objectives',()=>{
 const now=Date.UTC(2026,0,10),routes=[{id:'r1',region:'Johto',name:'Route 30',trainers:[{id:'t1',name:'Youngster Joey'},{id:'t2',name:'Youngster Mikey',stageUnresolved:true}],items:[{id:'i1',name:'Potion',kind:'hidden'},{id:'i2',name:'Berry',repeat:'daily'},{id:'i3',name:'Gift',choiceGroup:'g'},{id:'i4',name:'Other Gift',choiceGroup:'g'}]},{id:'r2',region:'Kanto',name:'Route 1',trainers:[{id:'t3',name:'Youngster Joey'}],items:[]}],key=(r,k,id)=>JSON.stringify([r,k,id]),tools={checkpoint:(rs,k)=>{const [id,kind,e]=JSON.parse(k),route=rs.find(x=>x.id===id),entry=route?.[kind]?.find(x=>x.id===e);return entry?{route,kind,entry,key:k}:null},completion:(r,k,x,c)=>({done:c[key(r.id,k,x.id)]===true,excluded:!!x.choiceGroup&&r.items.some(y=>y.id!==x.id&&y.choiceGroup===x.choiceGroup&&c[key(r.id,k,y.id)]),conflict:false})};
 const scan=A.structuredScan('[Battle] You were challenged by Youngster Joey!\n[Global] Youngster Joey challenged you!\n[Battle] Youngster Joey used Tackle!\n');
 const c=A.logChallenge(scan.rows[0]);assert.equal(c.name,'Youngster Joey');assert.equal(A.challengeMatches(c,routes).length,2);assert.equal(A.challengeMatches(c,routes,'Johto').length,1);
 const f={key:key('r1','trainers','t1'),at:'2026-01-09T00:00:00Z',confirmed:true},q=A.reviewChallenge(c,f,routes,[],now);
 assert.equal(A.reviewChallenge(c,f,routes,q.history,now).duplicate,true);
 assert.throws(()=>A.reviewChallenge(c,{...f,key:key('r1','trainers','t2')},routes,[],now));
 assert.throws(()=>A.reviewChallenge(c,{...f,key:key('r2','trainers','t3')},routes,q.history,now));
 const checks={[key('r1','trainers','t1')]:true,[key('r1','items','i3')]:true},g=A.gameplayReference([],q.history,routes,checks,tools);
 assert.equal(g.route.id,'r1');assert.equal(g.trainer.name,'Youngster Joey');assert.equal(g.trainers.length,1);assert.equal(g.items.length,1);assert.equal(g.items[0].name,'Potion');
 const arrival={routeId:'r2',name:'Route 1',region:'Kanto',at:Date.parse('2026-01-09T01:00:00Z')};
 const later=A.gameplayReference([arrival],q.history,routes,checks,tools);assert.equal(later.route.id,'r2');assert.equal(later.trainer,null);
 assert.equal(A.gameplayReference([],q.history,routes.slice(1),checks,tools).route,null);
});

test('batch GTL import derives complete records and skips missing fields without manual input',()=>{
 const items=[{id:1,name:'Leppa Berry'}],now=Date.UTC(2026,11,9);
 const text=['[2026-12-07 12:00:00] [System] GTL: You bought 10 x Leppa Berry for 12,000 total!','[2026-12-07 12:01:00] [System] GTL: You sold 2 x Leppa Berry for 1,300 each!','[2026-12-07 12:00:00] [System] GTL: You bought 10 x Leppa Berry for 12,000 total!','[12:02:00] [System] GTL: You sold 2 x Leppa Berry for 1,300 each!','[2026-12-07 12:03:00] [System] GTL: You sold Leppa Berry for 1,300 total!','[2026-12-07 12:04:00] [System] GTL: You sold 2 x Leppa Berry for 1,300!','[2026-12-07 12:05:00] [System] GTL: You bought 1 x Unknown Item for 500 total!','[2026-12-07 12:06:00] [Global] GTL: You sold 1 x Leppa Berry for 500 total!'].join('\n')+'\n';
 const scan=A.structuredScan(text),q=A.batchTrades(scan.rows,[],items,[],now);
 assert.equal(q.added,2);assert.equal(q.duplicates,1);assert.equal(q.pending.length,4);
 assert.deepEqual(q.rows.map(r=>[r.side,r.quantity,r.total,r.fee]),[['buy',10,12000,null],['sell',2,2600,null]]);
 assert.equal(q.rows.some(r=>Object.hasOwn(r,'text')),false);
 assert.equal(A.batchTrades(scan.rows,q.rows,items,[],now).added,0);
 assert.equal(A.tradePrintedTime('2026-02-30 12:00:00'),null);
 assert.equal(A.tradePrintedTime('12:00:00'),null);
 assert.equal(A.batchTrades(scan.rows,[],items,[{id:25,name:'Leppa Berry'}],now).added,0);
});

test('batch gameplay log review uses exact dated actions, preserves timers and separates rematches',()=>{
 const now=Date.UTC(2026,11,9),prefix='[2026-12-07 12:00:00] ',rematch={kind:id=>id.startsWith('gym:')?'gym':id.startsWith('npc:')?'trainer':null,recordWin:(a,records,last)=>({...records,[a.id]:{last}})};
 const refs={species:[{id:25,name:'Pikachu'}],items:[{id:1,name:'Leppa Berry'}],activities:[{id:'npc:1',name:'Youngster Joey',region:'Johto'},{id:'gym:1',name:'Brock',region:'Kanto'}],rematch,completedRegions:{}};
 const scan=A.structuredScan([prefix+'[Battle] You caught Pikachu!',prefix+'[Battle] You caught Pikachu!',prefix+'[System] You obtained 5 x Leppa Berry!',prefix+'[System] You obtained 6 x Leppa Berry!',prefix+'[System] You defeated Youngster Joey!',prefix+'[System] You defeated Brock!','[12:00:00] [Battle] You caught Pikachu!',prefix+'[System] You watered Berry Plot!'].join('\n')+'\n');
 const existing={events:[],dex:{25:{shiny:true}},records:{'npc:1':{last:now-1}}};
 const q=A.batchTrackerEvents(scan.rows,existing,refs,{now});
 assert.equal(q.added,1);assert.equal(q.duplicates,1);assert.equal(q.pending.length,4);
 assert.deepEqual(q.dex[25],{shiny:true,seen:true,ot:true});assert.equal(q.records,existing.records);
 assert.equal(A.batchTrackerEvents(scan.rows,q,refs,{now}).added,0);
 const wins=A.batchTrackerEvents(scan.rows,q,refs,{mode:'rematches',now});
 assert.equal(wins.added,1);assert.equal(wins.pending.length,1);assert.equal(wins.records['npc:1'].last,now-1);
 assert.equal(A.batchTrackerEvents(scan.rows,q,refs,{mode:'rematches',activeRun:true,now}).added,0);
 assert.equal(A.batchTrackerEvents(scan.rows,q,{...refs,activities:[...refs.activities,{id:'npc:2',name:'Youngster Joey',region:'Kanto'}]},{mode:'rematches',now}).added,0);
});

test('batch context imports keep latest unique arrival and preserve dex flags without inferred OT',()=>{
 const P=require('../v5-personal-events.js'),now=Date.UTC(2026,11,9),routes=[{id:'a',name:'Nuvema Town',region:'Unova'},{id:'b',name:'Accumula Town',region:'Unova'},{id:'c',name:'Route 1',region:'Unova'},{id:'d',name:'Route 1',region:'Kanto'}],species=[{id:1,name:'Bulbasaur',evolutions:[{id:2}]},{id:2,name:'Ivysaur',evolutions:[{id:3}]},{id:3,name:'Venusaur'}],names=species.map(x=>x.name);
 const scan=A.structuredScan(['[2026-12-07 12:00:00] [System] You entered Nuvema Town!','[2026-12-07 12:01:00] [System] You entered Accumula Town!','[2026-12-07 12:01:00] [System] You entered Accumula Town!','[2026-12-07 12:02:00] [System] You entered Route 1!','[2026-12-07 12:03:00] [System] You entered Nuvema Town!','[2026-12-07 12:03:00] [System] You entered Accumula Town!','[12:04:00] [System] You entered Nuvema Town!','[2026-12-07 12:05:00] [System] Your Bulbasaur evolved into Ivysaur!','[2026-12-07 12:05:00] [System] Your Bulbasaur evolved into Ivysaur!','[2026-12-07 12:06:00] [System] Your Bulbasaur evolved into Venusaur!','[12:07:00] [System] Your Ivysaur evolved into Venusaur!'].join('\n')+'\n');
 const q=A.batchArrivals(scan.rows,routes,[],now);
 assert.equal(q.added,2);assert.equal(q.duplicates,1);assert.equal(q.pending.length,4);assert.equal(A.latestArrival(q.history,routes).routeId,'b');
 assert.equal(A.batchArrivals(scan.rows,routes,q.history,now).added,0);
 const e=A.batchEvolutions(scan.rows,species,names,{dex:{2:{shiny:true,ot:true}},events:[],history:[]},P,now);
 assert.equal(e.added,1);assert.equal(e.duplicates,1);assert.equal(e.pending.length,2);assert.deepEqual(e.dex[2],{shiny:true,ot:true,seen:true});assert.equal(e.events[0].ot,false);
 assert.equal(A.batchEvolutions(scan.rows,species,names,e,P,now).added,0);
});

test('batch trainer challenges require exact unique identities and dates and never infer victory',()=>{
 const now=Date.UTC(2026,11,9),routes=[
 {id:'a',name:'Route A',region:'Kanto',trainers:[{id:'1',name:'Ace A',stageUnresolved:true},{id:'2',name:'Ace B'},{id:'3',name:'Shared'}]},
 {id:'b',name:'Route B',region:'Johto',trainers:[{id:'4',name:'Shared'}]}];
 const row=(line,time,name)=>({line,channel:'battle',printedTime:time,text:'You were challenged by '+name+'!'});
 const rows=[row(1,'2026-12-07 12:00:00','Ace A'),row(2,'2026-12-07 12:00:00','Ace A'),row(3,'2026-12-07 12:01:00','Shared'),row(4,'12:02:00','Ace B'),row(5,'2026-12-07 12:03:00','Ace A'),row(6,'2026-12-07 12:03:00','Ace B'),row(7,'2026-12-07 12:04:00','Ace B'),row(8,'2026-12-07 12:05:00','Ace A'),row(9,'2026-12-07 12:05:00','Shared')];
 const q=A.batchChallenges(rows,routes,[],now);
 assert.equal(q.added,2);assert.equal(q.duplicates,1);assert.equal(q.pending.length,6);
 assert.equal(q.accepted[0].stageUnresolved,true);assert.equal(q.history[1].name,'Ace B');
 assert.equal(Object.hasOwn(q.history[0],'victory'),false);
 const repeat=A.batchChallenges(rows,routes,q.history,now);assert.equal(repeat.added,0);assert.equal(repeat.duplicates,3);
 const conflict=A.batchChallenges([row(10,'2026-12-07 12:04:00','Ace A')],routes,q.history,now);assert.equal(conflict.added,0);assert.equal(conflict.pending.length,1);
});

test('batch item checkpoint suggestions skip ambiguous catalog entries, choices and duplicate sources',()=>{
 const route={id:'a',region:'Kanto',name:'Route A',items:[
 {id:'1',name:'Unique',kind:'hidden'},{id:'2',name:'Repeated'},{id:'3',name:'Repeated',repeat:'daily'},{id:'4',name:'Choice',choiceGroup:'fossil'},{id:'5',name:'Double'},{id:'6',name:'Finished'},{id:'7',name:'Unknown',identityUnknown:true}]};
 const routes=[route],key=id=>JSON.stringify(['a','items',id]),tools={completion:(r,k,x,c)=>({done:!!c[key(x.id)],excluded:false,conflict:false}),checkpoint:(rs,k)=>{const entry=route.items.find(x=>key(x.id)===k);return entry?{route,entry}:null},setCompletion:(r,k,id,c,v)=>({...c,[key(id)]:v})};
 const event=(k,name)=>({key:k,kind:'item',name,source:'reviewed-local-log',at:Date.UTC(2026,11,7)});
 const events=[event('e1','Unique'),event('e2','Repeated'),event('e3','Choice'),event('e4','Double'),event('e5','Double'),event('e6','Finished'),event('e7','Unknown')];
 const checks={[key('6')]:true},q=A.batchItemCheckpoints(events,routes,checks,[],tools);
 assert.equal(q.added,1);assert.equal(q.pending.length,6);assert.equal(q.checks[key('1')],true);assert.equal(checks[key('1')],undefined);assert.equal(q.assignments[0].event,'e1');assert.equal(q.accepted[0].area,'Route A');
 const repeat=A.batchItemCheckpoints(events,routes,q.checks,q.assignments,tools);
 assert.equal(repeat.added,0);assert.equal(repeat.duplicates,1);
});

test('batch berry care reuses chosen intervals and printed quantities without inferring whole-bed coverage',()=>{
 const personal=require('../v5-personal-events.js'),now=Date.UTC(2026,11,9),start=Date.UTC(2026,11,5),catalog=[{name:'Leppa',hours:20},{name:'Pecha',hours:20},{name:'Cheri',hours:20}];
 const a={id:'a',name:'Leppa',location:'Bed A',plots:12,start,done:0,observation:{at:start,checkHours:4}},b={id:'b',name:'Pecha',location:'Bed B',plots:10,start,done:0},c={id:'c',name:'Cheri',location:'Bed C',plots:8,start,done:0},d={...c,id:'d',location:'Bed D',done:Date.UTC(2026,11,8)};
 const rows=A.structuredScan(['[2026-12-07 12:00:00] [System] You watered Bed A!','[2026-12-07 12:00:00] [System] You watered Bed A!','[2026-12-07 13:00:00] [System] You watered Pecha Berries!','[2026-12-07 14:00:00] [System] You harvested 72 × Leppa Berry!','[2026-12-07 15:00:00] [System] You harvested 32 × Cheri Berry!','[12:00:00] [System] You watered Bed B!'].join('\n')+'\n').rows;
 const q=A.batchFarmLog(rows,[a,b,c,d],[],[],catalog,personal,now);
 assert.equal(q.added,2);assert.equal(q.duplicates,1);assert.equal(q.pending.length,3);
 assert.equal(q.accepted[0].checkHours,4);assert.equal(q.batches[0].actual,72);assert.equal(a.done,0);assert.equal(q.batches[1],b);assert.equal(q.batches[2],c);
 const again=A.batchFarmLog(rows,q.batches,q.history,q.appliedEvents,catalog,personal,now);assert.equal(again.added,0);
 const same=A.structuredScan('[2026-12-07 12:00:00] [System] You watered Bed A!\n[2026-12-07 12:00:00] [System] You harvested 72 × Leppa Berry!\n').rows;
 assert.equal(A.batchFarmLog(same,[a],[],[],catalog,personal,now).added,0);
});

test('complete rematch payout suggestions reuse exact dated logs without guessing duration',()=>{
 const rematch=require('../v5-rematch.js'),now=Date.UTC(2026,11,9),activity={id:'npc:joey',name:'Youngster Joey',region:'Johto',eligible:true};
 const rows=A.structuredScan('[2026-12-07 12:05:00] [Battle] You defeated Youngster Joey!\n[2026-12-07 12:05:01] [System] You received 12,345 Pokéyen for winning the battle!\n').rows;
 const v=A.logTrackerEvent(rows[0]),refs={activities:[activity],rematch,completedRegions:{Johto:true}},run=rematch.runStart('r','Route',Date.parse(A.tradePrintedTime('2026-12-07 12:00:00')),'none',now),existing={events:[],dex:{},records:{},run,payouts:[]};
 const f=A.runPayoutSuggestion(v,rows,existing,refs,now);
 assert.equal(f.gross,12345);assert.equal(f.target,activity.id);assert.equal(f.region,'Johto');assert.equal(f.at,A.tradePrintedTime('2026-12-07 12:05:00'));assert.equal(f.minutes,undefined);
 const q=A.reviewRunPayout(v,A.payoutCandidates(v,rows)[0],{...f,minutes:2,confirmed:true},existing,refs,now);
 assert.equal(q.run.battles[0].gross,12345);assert.equal(q.run.battles[0].battleMinutes,2);assert.equal(A.runPayoutSuggestion(v,rows,q,refs,now),null);
 assert.equal(A.runPayoutSuggestion(v,rows,existing,{...refs,activities:[activity,{...activity,id:'npc:other',region:'Kanto'}]},now),null);
 assert.equal(A.runPayoutSuggestion(v,[...rows,{...rows[1],line:3}],existing,refs,now),null);
 assert.equal(A.runPayoutSuggestion({...v,printedTime:'12:05:00'},rows,existing,refs,now),null);
 assert.equal(A.runPayoutSuggestion(v,rows,{...existing,run:null},refs,now),null);
});
