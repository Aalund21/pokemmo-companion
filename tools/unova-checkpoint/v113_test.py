from pathlib import Path
import json,zipfile
from playwright.sync_api import sync_playwright
Q=Path(__file__).parent;h=(Q/'unova_overview.html').read_text();data=lambda h:json.JSONDecoder().raw_decode(h[h.index('const D=')+8:])[0];d=data(h)
with zipfile.ZipFile(Q.parent/'unova_overview_v112.zip') as z:
 old=data(z.read('unova_overview.html').decode());assert set(d)-set(old)=={'winterSlopeJourneyReview'};assert all(d[k]==v for k,v in old.items());count=0
 for name in z.namelist():
  if name.endswith('/') or name in ('README.txt','unova_overview.html'):continue
  assert (Q/name).read_bytes()==z.read(name),name;count+=1
 print('preserved files',count,flush=True)
w=d['winterSlopeJourneyReview'];j=d['winterJourneyReview'];N={tuple(x) for x in w['nodes']};F={tuple(x) for x in j['walkNodes']};assert not N&F;assert len(N)==660
for a,b in w['edges']+w['flatEdges']:
 assert a[:2]==b[:2] and abs(a[2]%32-b[2]%32)+abs(a[2]//32-b[2]//32)==1
 assert tuple(a) in N and tuple(b) in N|F
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in [(390,844),(1280,900)]:
  page=browser.new_page(viewport={'width':width,'height':height});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def serve(route):
   f=Q/route.request.url.removeprefix('http://unova.test/');route.fulfill(path=str(f)) if f.is_file() else route.abort()
  page.route('http://unova.test/**',serve);page.set_content('<base href="http://unova.test/">'+h,wait_until='domcontentloaded',timeout=60000)
  checks=0
  assert page.evaluate('buildManualGraph().adj.size===82629 && !$ ("manualWarpEnable").checked && $("w8Mode").value==="walk"');checks+=3
  result=page.evaluate('''()=>{const modes=['walk','straight','stops','slopes','slopes-ice'];return modes.map(m=>{const g=w8Graph(m);return [g.size,[...g.values()].reduce((s,v)=>s+v.length,0)]})}''')
  base=2*len(j['walkingEdges']);extra=2*(len(w['edges'])+len(w['flatEdges']));assert result==[[2370,base],[2370,base+48],[2370,base+126],[3030,base+extra],[3030,base+extra+48]],result;checks+=5
  # Each flat anchor must be routable with slopes explicitly enabled, and not otherwise.
  results=page.evaluate('''()=>W13.flatEdges.map(([a,b])=>[w8Find(a,b,'walk')===null,w8Find(a,b,'slopes')?.steps===1,w8Find(b,a,'slopes-ice')?.steps===1])''');assert all(all(r) for r in results);checks+=3*len(results)
  for comp in w['components']:
   if comp['flatEndpoints']<2:continue
   a,b=comp['sampleEndpoints'];assert page.evaluate('([a,b])=>w8Find(a,b,"slopes")!==null',[a,b]);checks+=1
  a,b=w['flatEdges'][0];matrix=a[0].split('_')[0];page.select_option('#w8Matrix',matrix);page.select_option('#w8Layer',str(a[1]));page.select_option('#w8Mode','slopes');cv=page.locator(f'#w8Maps canvas[aria-label="Winter journey {a[0]}"]');cv.scroll_into_view_if_needed();box=cv.bounding_box()
  for u in [a,b]:cv.click(position={'x':(u[2]%32+.5)*box['width']/32,'y':(u[2]//32+.5)*box['height']/32})
  assert '1 slope-hypothesis steps' in page.locator('#w8Status').inner_text();checks+=1
  page.select_option('#w8Mode','walk');assert page.evaluate('w8A===null&&w8B===null');checks+=1
  assert not errors,errors;print(width,height,checks,'PASS',flush=True);page.close()
 browser.close()
