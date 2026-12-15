from pathlib import Path
import json,zipfile
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v113.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'winterBoundaryReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
w=d['winterBoundaryReview'];R={r['key']:r for r in d['seasonReview']['records']};assert len(w['rows'])==w['stats']['reviewed'];assert len(w['candidates'])==w['stats']['sameLayerNew'];seen=set()
for r in w['rows']:
 a,b=r['start'],r['end'];x,y=R[a[0]],R[b[0]];assert x['matrix']==y['matrix'];assert abs(x['x']*32+a[2]%32-y['x']*32-b[2]%32)+abs(x['y']*32+a[2]//32-y['y']*32-b[2]//32)==1
 e=frozenset((tuple(a),tuple(b)));assert e not in seen;seen.add(e)
 if r['status']=='cross-layer geometry only; activation unknown':assert a[1]!=b[1] and r['geometry']
assert sum(r['geometry'] and r['start'][1]!=r['end'][1] for r in w['rows'])==w['stats']['crossLayerGeometry']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in [(390,844),(1280,900)]:
  page=b.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def serve(route):
   f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
  page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
  assert page.evaluate('buildManualGraph().adj.size===82629 && $("w8Mode").value==="walk"');checks=2
  assert page.evaluate('w8Graph("walk").size===2370 && w8Graph("slopes").size===3030');checks+=2
  page.select_option('#w10Mode','boundaries')
  for r in R.values():
   page.select_option('#w10Chunk',r['key']);layers=page.locator('#w10Layer option').count()
   for j in range(layers):
    page.select_option('#w10Layer',str(j));rows=page.evaluate('w10Rows()');expected=[(u[2],t['geometry']) for t in w['rows'] for u in [t['start'],t['end']] if u[0]==r['key'] and u[1]==j];assert [(v['tile'],v['good']) for v in rows]==expected;checks+=1
    if rows:
     t=rows[0]['tile'];cv=page.locator('#w10Canvas');cv.scroll_into_view_if_needed();box=cv.bounding_box();cv.click(position={'x':(t%32+.5)*box['width']/32,'y':(t//32+.5)*box['height']/32});assert rows[0]['t']['status'] in page.locator('#w10Tile').inner_text();checks+=1
  assert not errors,errors;print(width,height,checks,'PASS',flush=True);page.close()
 b.close()
