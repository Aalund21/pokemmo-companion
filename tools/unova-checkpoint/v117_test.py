from pathlib import Path
import json,zipfile,sys
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v116.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'overlayChunkReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
o=d['overlayChunkReview'];assert set(map(int,o['zones']))=={z['zone'] for f in d['overlayPlacementReview']['features'] for z in f['zones']};assert o['stats']['confirmedMMOTiles']==0
for z in o['zones'].values():
 for c in z['cells'].values():
  w=c['width'];assert (Q/c['image']).is_file() and all(0<=t<w*w for t in c['points'])
  for a in c['markers']:
   x,y=a['tile'];assert 0<=x<w and 0<=y<w;assert all(abs(x-u)+abs(y-v)==1 and v*w+u in c['points'] for u,v in a['adjacentCandidates'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in ([(390,844)] if sys.argv[1:]==['mobile'] else [(1280,900)]):
  page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def serve(route):
   f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
  page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
  checks=page.evaluate('''()=>{let n=0;const ck=(p,m)=>{if(!p)throw Error(m);n++};ck(buildManualGraph().adj.size===82629,'graph');ck($('w8Mode').value==='walk','default mode');const seen=new Set();for(const f of OP.features){$('ocFeature').value=f.id;ocChangeFeature();ck($('ocZone').options.length===f.zones.length,'zones');for(const z of f.zones){$('ocZone').value=z.zone;ocChangeZone();ck($('ocChunk').options.length===Object.keys(ocZone().cells).length,'chunks');if(seen.has(z.zone))continue;seen.add(z.zone);for(const[k,c]of Object.entries(ocZone().cells)){$('ocChunk').value=k;ocChangeChunk();ck(ocCell()===c,'cell');for(const filter of ['all','native-actor','native-interactable','native-warp','other']){$('ocFilter').value=filter;ocFilter();ck($('ocMarker').options.length===ocMarks().length+1,'filter');} $('ocFilter').value='all';ocFilter();for(const a of c.markers){$('ocMarker').value=a.id;$('ocMarker').onchange();ck($('ocMarkerInfo').textContent.includes(a.kind),'marker');$('ocDraft').click();const r=JSON.parse($('ocOutput').value);ck(r.zone===z.zone&&r.feature===f.id&&r.chunk[0]===c.chunk[0]+Math.floor(a.tile[0]/32)&&r.chunk[1]===c.chunk[1]+Math.floor(a.tile[1]/32)&&r.tile[0]===a.tile[0]%32&&r.tile[1]===a.tile[1]%32&&r.status==='unverified observation draft','draft');}}}}ck(seen.size===67,'all zones');$('ocFeature').value='center-tutor';ocChangeFeature();ck($('ocHint').textContent.includes('blue-haired'),'hint');$('opFeature').value='route3-breeder';$('opFeature').dispatchEvent(new Event('change'));ck($('ocFeature').value==='route3-breeder','sync');return n}''')
  page.select_option('#ocFeature','meloetta');page.wait_for_function('ocImage.complete&&ocImage.naturalWidth>0');page.locator('#ocCanvas').click(position={'x':15,'y':15});page.locator('#ocDraft').click();assert json.loads(page.locator('#ocOutput').input_value())['feature']=='meloetta';checks+=2
  assert not errors,errors;print(width,height,checks,'PASS',flush=True);page.close()
 b.close()
