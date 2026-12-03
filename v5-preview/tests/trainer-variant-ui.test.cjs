'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const api=require('../v5-trainer-variants.js');
const ui=require('../v5-trainer-variant-ui.js');
const identity={trainerId:'npc:synthetic',region:'Unova'};
const fields={kind:'initial',gameVersion:'test',badgeCount:'6',leagueCleared:'no',species1:'Audino',level1:'29'};
function fixture(){
 const mem=new Map(),storage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v)};
 const context=ui.parse(fields,identity),row={...context,confirmed:true,complete:true,team:ui.roster(fields),evidence:'synthetic'};
 ui.append(storage,'A',row);return {storage,context,row};
}
test('local observation saved',()=>{const {storage}=fixture();assert.equal(ui.read(storage,'A').length,1)});
test('character isolation',()=>{const {storage}=fixture();assert.equal(ui.read(storage,'B').length,0)});
test('exact progression match',()=>{const {storage,context}=fixture();assert.equal(api.resolve(context,ui.read(storage,'A')).team[0].level,29)});
test('other badge count does not match',()=>{const {storage,context}=fixture();assert.equal(api.resolve({...context,badgeCount:7},ui.read(storage,'A')).team,null)});
test('matching roster rendered',()=>{const {storage,context}=fixture();assert.ok(ui.render(identity,'test',null,ui.read(storage,'A'),context).includes('Matching reviewed roster'))});
test('missing roster rendered honestly',()=>{const {context}=fixture();assert.ok(ui.render(identity,'test',null,[],context).includes('No exact verified observation'))});
test('HTML escaped',()=>assert.ok(ui.render(identity,'<script>',null,[]).includes('&lt;script&gt;')));
test('duplicate blocked',()=>{const {storage,row}=fixture();assert.throws(()=>ui.append(storage,'A',row))});
test('empty roster slot rejected',()=>assert.throws(()=>ui.roster({species2:'Audino',level2:'29'})));
test('exact local removal',()=>{const {storage}=fixture();ui.remove(storage,'A',ui.read(storage,'A')[0]);assert.equal(ui.read(storage,'A').length,0)});
test('dependency script order',()=>{const index=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');const a=index.indexOf('src="v5-trainer-variants.js"'),b=index.indexOf('src="v5-trainer-variant-ui.js"'),c=index.indexOf('src="v5-route-library-ui.js"');assert.ok(a>=0&&a<b&&b<c)});
test('battle preparation panel hook',()=>assert.ok(fs.readFileSync(path.join(__dirname,'../v5-route-library-ui.js'),'utf8').includes('+trainerVariantPanel(r,t,starter)+reviewedPrepPanel(r,t,s,m)+recordedRosterPanel')));
