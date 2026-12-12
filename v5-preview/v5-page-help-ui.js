/* Persistent help control, independent of page rerenders. */
(function(){
'use strict';
const button=document.getElementById('v5-page-help-button'),dialog=document.getElementById('v5-page-help-dialog'),title=document.getElementById('v5-page-help-title'),body=document.getElementById('v5-page-help-body');
if(!button||!dialog||!title||!body)return;
function paragraph(text){const p=document.createElement('p');p.textContent=text;body.appendChild(p)}
function openHelp(){
 const headings=[...document.querySelectorAll('#content h2,#content h3,#content summary')].map(x=>x.textContent);
 const q=V5PageHelp.guide(sub,headings);
 title.textContent='How to use '+q.title;
 body.replaceChildren();
 if(!q.exact)paragraph('Quick orientation — detailed page-specific instructions are not yet available.');
 const list=document.createElement('ol');for(const step of q.steps){const li=document.createElement('li');li.textContent=step;list.appendChild(li)}body.appendChild(list);
 if(q.sections.length){const h=document.createElement('h3');h.textContent='Sections on this page';body.appendChild(h);const ul=document.createElement('ul');for(const name of q.sections){const li=document.createElement('li');li.textContent=name;ul.appendChild(li)}body.appendChild(ul)}
 paragraph('Close help to return to the same screen. Opening help does not change your saved progress.');
 if(!dialog.open)dialog.showModal();
 document.getElementById('v5-page-help-close').focus();
}
button.addEventListener('click',openHelp);
dialog.addEventListener('close',()=>button.focus({preventScroll:true}));
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()});
})();
