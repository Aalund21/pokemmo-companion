'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{structure,setup}=require('./discord-bootstrap.cjs');
const guild='123456789012345678';
test('dry run never writes; apply creates only missing channels and is repeatable',async()=>{
 let next=123456789012345680n,posts=0;
 const rows=[{id:'123456789012345679',type:0,name:'general',parent_id:null}];
 const request=async(method,route,body)=>{a.equal(route,'/guilds/'+guild+'/channels');if(method==='GET')return rows.slice();posts++;const row={...body,id:String(next++)};rows.push(row);return row};
 const plan=await setup({guild,request});a.equal(posts,0);a.ok(plan.some(x=>x.action.includes('review existing')&&x.name==='general'));
 await setup({guild,request,apply:true});const count=posts;
 a.equal(count,Object.keys(structure).length+Object.values(structure).flat().length-1);
 await setup({guild,request,apply:true});a.equal(posts,count);a.equal(rows.filter(x=>x.name==='general').length,1);
});
test('invalid guild rejects before network',async()=>{await a.rejects(setup({guild:'wrong',request:()=>{throw Error('must not call')}}),/guild ID/)});
