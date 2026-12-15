from pathlib import Path
import json,zipfile,sys,collections
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v117.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'overlayChunkRecovery'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
r=d['overlayChunkRecovery'];o=r['review'];assert o['stats']['confirmedMMOTiles']==0 and o['stats']['chunks']==163 and o['stats']['markers']==892
oldmissing={a['id'] for z in d['overlayChunkReview']['zones'].values() for a in z['unmapped']};missing={a['id'] for z in o['zones'].values() for a in z['unmapped']};assert missing=={a['id'] for a in r['rail']} and len(missing)==81 and len(oldmissing-missing)==11
for z in o['zones'].values():
 for c in z['cells'].values():
  assert (Q/c['image']).is_file()
  for a in c['markers']:
   if a['id'] not in oldmissing:continue
   v=d['nativeEntities']['records'].get(a['id']) or d['nativeWarps']['records'][a['id']];assert v['anchor']==c['chunk']+a['tile'] and v['map']==c['model']
for m in r['diagnostics']:assert (Q/m['image']).is_file() and m['envMaterials']>0
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);width,height=(390,844) if sys.argv[1:]==['mobile'] else (1280,900)
 page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def serve(route):
  f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
 page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
 checks=page.evaluate('''()=>{let n=0;const ck=(p,m)=>{if(!p)throw Error(m);n++};ck(buildManualGraph().adj.size===82629,'default graph');ck($('w8Mode').value==='walk','default mode');ck(OC.stats.chunks===163,'new review');const f=OP.features.find(f=>f.zones.some(z=>z.zone===29));$('ocFeature').value=f.id;ocChangeFeature();$('ocZone').value='29';ocChangeZone();ck($('ocChunk').options.length===4,'four grid chunks');for(const[k,c]of Object.entries(ocZone().cells)){$('ocChunk').value=k;ocChangeChunk();ck(ocCell()===c,'chunk');for(const a of c.markers){$('ocMarker').value=a.id;$('ocMarker').onchange();ck($('ocMarkerInfo').textContent.includes(a.kind),'marker');$('ocDraft').click();const r=JSON.parse($('ocOutput').value);ck(r.chunk.join(',')===c.chunk.join(',')&&r.tile.join(',')===a.tile.join(',')&&r.status==='unverified observation draft','draft')}}for(const z of $('rrZone').options){$('rrZone').value=z.value;rrZone();const rows=RR.rail.filter(r=>r.zone===Number(z.value));ck($('rrRecord').options.length===rows.length,'rail list');for(const r of rows){$('rrRecord').value=r.id;rrRecord();const v=JSON.parse($('rrFields').textContent);ck(v.status==='rail transform unresolved'&&JSON.stringify(v.fields)===JSON.stringify(r.fields),'rail raw')}}for(const m of RR.diagnostics){$('rrMesh').value=m.model;rrMesh();ck($('rrMeshInfo').textContent.includes('not a tile map'),'diagnostic warning')}return n}''')
 page.select_option('#rrMesh','636');page.wait_for_function("$('rrImage').complete&&$('rrImage').naturalWidth===512");checks+=1
 page.wait_for_function('ocImage.complete&&ocImage.naturalWidth===512');checks+=1
 assert not errors,errors;print(width,height,checks,'PASS',flush=True);b.close()
