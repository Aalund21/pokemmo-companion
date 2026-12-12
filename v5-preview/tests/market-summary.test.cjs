'use strict';
const test=require('node:test'),a=require('node:assert/strict'),M=require('../v5-market-summary.js');
test('local market observations are grouped by name and exact variant note, ordered by time',()=>{
 const rows=[{name:'Leppa Berry',note:'Stack',price:100,at:10},{name:'leppa berry',note:' stack ',price:120,at:20},{name:'Leppa Berry',note:'Single',price:90,at:15},{name:'Future',price:1,at:200}];
 const result=M.group(rows,'leppa',100);
 a.equal(result.length,2);a.equal(result[0].last.price,120);a.equal(result[0].change,20);a.equal(result[0].count,2);a.equal(result[1].change,null);
 a.equal(M.group(rows,'single',100).length,1);a.equal(M.group(rows,'future',100).length,0);
 a.equal(rows[0].price,100);
});

test('conflicting simultaneous quotes do not imply a price or price change',()=>{
 const rows=[{name:'Leppa',price:100,at:10},{name:'Leppa',price:110,at:20},{name:'Leppa',price:120,at:20}];
 const [g]=M.group(rows,'',100);a.deepEqual(g.latestPrices,[110,120]);a.equal(g.change,null);
 const [p]=M.group([...rows,{name:'Leppa',price:130,at:30}],'',100);a.equal(p.change,null);a.deepEqual(p.latestPrices,[130]);
 a.equal(M.group([{name:'Leppa',price:-1,at:1},{name:'Leppa',price:1,at:0}],'',100).length,0);
});
