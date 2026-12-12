'use strict';
const test=require('node:test'),a=require('node:assert/strict'),U=require('../v5-farm-team-ui.js');
const data={species:[{id:1,name:'Catcher <test>',obtainable:true,moves:[{id:1},{id:2}]}],moves:[{id:1,name:'False Swipe'},{id:2,name:'Spore'}],owned:{records:[{object_id:'private-id',species_id:1,moves:[{move_id:1},{move_id:2}]}]},projects:[]};
test('imported catcher automatically fills two roles with one individual',()=>{const q=U.plan('catching',data);a.equal(q.complete,true);a.equal(q.team.length,1);a.equal(q.setup,0)});
test('missing snapshots request imports instead of invented candidates',()=>a.equal(U.plan('catching',{}).status,'imports-needed'));
test('empty owned snapshot gives missing roles not new acquisitions',()=>{const q=U.plan('catching',{...data,owned:{records:[]}});a.equal(q.team.length,0);a.equal(q.missing.length,2)});
test('activity switch selects a different role without manual Pokémon input',()=>{const q=U.plan('hordes',data);a.equal(q.complete,false);a.equal(q.missing[0],'scent')});
test('panel escapes imported names and does not expose object identifiers',()=>{const h=U.panel('catching',data);a.ok(h.includes('Catcher &lt;test&gt;'));a.ok(!h.includes('private-id'));a.ok(!h.includes('Catcher <test>'))});
test('invalid saved preset falls back safely',()=>a.equal(U.plan('invalid',data).selected,'catching'));

const leaf=id=>({kind:'owned',id,name:'Catcher',speciesId:1,ivs:[0,0,0,0,0,0],gender:0});
const project={id:'breeding-plan',targetId:1,targetName:'Catcher',steps:1,tree:{kind:'breed',species:'Catcher',parents:[leaf('private-id'),leaf('other-parent')]}};
test('real breeding reservation excludes imported catcher',()=>{const q=U.plan('catching',{...data,projects:[{...project,reservationV5:true}]});a.equal(q.reserved,1);a.equal(q.team.length,0);a.equal(q.complete,false)});
test('unreserved plan does not exclude catcher',()=>{const q=U.plan('catching',{...data,projects:[project]});a.equal(q.reserved,0);a.equal(q.complete,true)});
test('real consumption history excludes stale owned catcher',()=>{const q=U.plan('catching',{...data,projects:[{...project,completedSteps:[{stepId:'root',parentIds:['private-id','other-parent'],matches:true,offspring:{id:'new-child',speciesId:1},cash:0}]}]});a.equal(q.excluded,1);a.equal(q.team.length,0)});
test('invalid reservation history fails closed and renders an explanation',()=>{const h=U.panel('catching',{...data,projects:[{...project,steps:2,reservationV5:true}]});a.ok(h.includes('Team suggestion unavailable'));a.ok(!h.includes('roles matched'))});
