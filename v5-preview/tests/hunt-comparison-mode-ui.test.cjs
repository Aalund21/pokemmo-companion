'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('hunting comparison change handler hides and disables only inactive model fields and retains sample values',()=>{
 const listeners={};
 vm.runInNewContext(fs.readFileSync(require.resolve('../v5-reference-ui.js'),'utf8'),{V5Reference:{},document:{addEventListener:(k,fn)=>(listeners[k]??=[]).push(fn)},window:{},moduleTabs:{Adventure:[]},renderers:{},rerender(){}});
 const elements={},groups={},out={textContent:'old result'};
 for(const i of [0,1]){
  Object.assign(elements,{['model'+i]:{value:'fixed'},['method'+i]:{value:'natural'},['targets'+i]:{value:'3',disabled:false},['mixedSeconds'+i]:{value:'120'}});
  for(const mode of ['fixed','mixed']){const detail={open:true};groups[mode+i]={hidden:false,disabled:false,detail,querySelectorAll:()=>[detail]};}
 }
 const form={elements,querySelector:s=>s==='[data-hunt-efficiency-result]'?out:groups[s.match(/"([^"]+)"/)[1]]};
 const change=()=>{for(const fn of listeners.change)fn({target:{closest:s=>s==='[data-hunt-efficiency]'?form:null}});};
 change();a.equal(groups.fixed0.hidden,false);a.equal(groups.mixed0.hidden,true);a.equal(groups.mixed0.disabled,true);a.equal(groups.mixed0.detail.open,false);a.equal(elements.targets0.disabled,false);
 elements.model0.value='mixed';groups.fixed0.detail.open=true;out.textContent='stale';change();a.equal(groups.fixed0.hidden,true);a.equal(groups.fixed0.disabled,true);a.equal(groups.fixed0.detail.open,false);a.equal(groups.mixed0.hidden,false);a.equal(groups.mixed0.disabled,false);a.equal(elements.targets0.disabled,true);a.equal(groups.fixed1.disabled,false);a.equal(out.textContent,'');
 elements.model0.value='fixed';elements.method0.value='single';change();a.equal(elements.targets0.disabled,true);a.equal(groups.fixed0.disabled,false);a.equal(groups.mixed0.disabled,true);
 elements.method0.value='sweet';change();a.equal(elements.targets0.disabled,false);a.equal(elements.targets0.value,'3');a.equal(elements.mixedSeconds0.value,'120');
});
