const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
function fixture(){
 const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
 const source=html.split("\n").filter(l=>/^function (capture|restore)NavigationFocus\(/.test(l)).join("\n");
 const doc={body:{},activeElement:null};
 const mk=(value,active=false,disabled=false,collapsed=false)=>({dataset:{value},disabled,attrs:{},matches:()=>true,closest:selector=>selector==='details:not([open])'&&collapsed?{}:null,classList:{contains:k=>k==="active"&&active},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]},focus(o){doc.activeElement=this;this.focusOptions=o}});
 const roots={nav:[mk("Dashboard"),mk("Adventure",true)],vsub:[mk("Adventure|Guide"),mk("Adventure|Playthrough",true)]};
 const lookup=id=>({contains:el=>roots[id].includes(el),querySelectorAll:()=>roots[id]});
 const api=vm.runInNewContext(source+"\n;({captureNavigationFocus,restoreNavigationFocus})",{document:doc,$:lookup});
 return {doc,mk,roots,api};
}
test("rebuild restores exact section and announces current module and page",()=>{
 const {doc,mk,roots,api}=fixture();
 doc.activeElement=roots.vsub[1];
 const previous=api.captureNavigationFocus();
 assert.equal(previous.id,"vsub");
 assert.equal(previous.value,"Adventure|Playthrough");
 roots.vsub=[mk("Adventure|Guide"),mk("Adventure|Playthrough",true)];
 doc.activeElement=doc.body;
 api.restoreNavigationFocus(previous);
 assert.equal(doc.activeElement,roots.vsub[1]);
 assert.equal(roots.vsub[1].focusOptions.preventScroll,true);
 assert.equal(roots.nav[1].attrs["aria-current"],"true");
 assert.equal(roots.vsub[1].attrs["aria-current"],"page");
 assert.equal(roots.vsub[0].attrs["aria-current"],undefined);
});
test("fallback is active section only and existing content focus is not stolen",()=>{
 const {doc,mk,roots,api}=fixture();
 doc.activeElement=roots.vsub[1];
 const previous=api.captureNavigationFocus();
 const content={matches:()=>false};
 doc.activeElement=content;
 assert.equal(api.captureNavigationFocus(),null);
 api.restoreNavigationFocus(previous);
 assert.equal(doc.activeElement,content);
 roots.vsub=[mk("Adventure|Playthrough",false,true),mk("Adventure|Guide",true)];
 doc.activeElement=doc.body;
 api.restoreNavigationFocus(previous);
 assert.equal(doc.activeElement,roots.vsub[1]);
});

test("collapsed secondary tool never receives restored focus",()=>{
 const {doc,mk,roots,api}=fixture();
 doc.activeElement=roots.vsub[1];
 const previous=api.captureNavigationFocus();
 roots.vsub=[mk("Adventure|Playthrough",false,false,true),mk("Adventure|Guide",true)];
 doc.activeElement=doc.body;
 api.restoreNavigationFocus(previous);
 assert.equal(doc.activeElement,roots.vsub[1]);
});
