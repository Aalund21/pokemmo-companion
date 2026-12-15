from pathlib import Path
import json,zipfile,csv,sys
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v115.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'overlayPlacementReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
o=d['overlayPlacementReview'];assert len(o['features'])==54 and len(o['maps'])==5 and o['stats']['confirmedMMOTiles']==0
for f in o['features']:
 assert f['zones'] and f['sources']
for m in o['maps'].values():
 assert (Q/m['image']).is_file();assert all(0<=t<m['width']**2 for t in m['points'])
 for a in m['markers']:
  x,y=a['tile'];assert all(abs(x-u)+abs(y-v)==1 and v*m['width']+u in m['points'] for u,v in a['adjacentCandidates'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in ([(390,844)] if sys.argv[1:]==['mobile'] else [(1280,900)]):
  page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def serve(route):
   f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
  page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
  checks=0;assert page.evaluate('buildManualGraph().adj.size===82629 && $("w8Mode").value==="walk"');checks+=2
  for f in o['features']:
   page.select_option('#opFeature',f['id']);assert page.locator('#opZone option').count()==len(f['zones']);checks+=1
   for z in f['zones']:
    page.select_option('#opZone',str(z['zone']));assert 'zone '+str(z['zone']) in page.locator('#opInfo').inner_text();checks+=1
   assert page.locator('#opFocused').is_visible()==(f['id'] in o['maps']);checks+=1
  for k,m in o['maps'].items():
   page.select_option('#opFeature',k);assert page.locator('#opFocused').is_visible();checks+=1
   for a in m['markers']:
    page.select_option('#opMarker',a['id']);assert a['kind'] in page.locator('#opMarkerInfo').inner_text();checks+=1
    page.locator('#opDraft').click();r=json.loads(page.locator('#opOutput').input_value());assert r['areaTile']==a['tile'] and r['zone']==m['zone'] and r['status']=='unverified observation draft';checks+=1
   page.locator('#opWalk').check();page.locator('#opGrid').uncheck();page.locator('#opOpen').click();assert not errors,errors;checks+=1
  assert not errors,errors;print(width,height,checks,'PASS',flush=True);page.close()
 b.close()
