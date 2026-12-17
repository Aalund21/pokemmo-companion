#!/usr/bin/env python3
"""Audit existing private map packages. Emits metadata only; never writes artwork.

Requires Pillow. High edge differences are review candidates, not proof that a
seam is wrong (cliffs, water and map borders can legitimately differ).
"""
import argparse
import base64
import collections
import io
import json
import re
import zipfile
from pathlib import Path
from PIL import Image, ImageChops, ImageStat


def data_block(html):
    match = re.search(r'const D\s*=\s*', html)
    if not match:
        raise ValueError('Missing map data block')
    return json.JSONDecoder().raw_decode(html[match.end():])[0]


def audit(label, sections, load, top):
    counts = collections.Counter()
    failures = []
    seams = []
    images = {}

    def image(name):
        if name not in images:
            try:
                with Image.open(io.BytesIO(load(name))) as src:
                    src.load()
                    dims = src.size
                    thumb = src.convert('RGB').resize((64, 64), Image.Resampling.BOX)
                    images[name] = (dims, thumb)
            except (KeyError, TypeError, ValueError, OSError):
                images[name] = None
        return images[name]

    def difference(a, b):
        return sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3

    for name, cells, complete in sections:
        counts['sections'] += 1
        if not complete:
            counts['incomplete_sections'] += 1
        grid = {}
        for x, y, w, h, ref in cells:
            counts['cells'] += 1
            found = image(ref) if ref else None
            if not found:
                counts['missing_or_invalid_images'] += 1
                failures.append({'area': name, 'tile': [x, y], 'issue': 'missing or invalid image'})
                continue
            (iw, ih), thumb = found
            if iw * h != ih * w:
                counts['aspect_mismatches'] += 1
                failures.append({'area': name, 'tile': [x, y], 'issue': 'image aspect differs from footprint'})
            if w == h == 1:
                if (x, y) in grid:
                    counts['overlapping_cells'] += 1
                    failures.append({'area': name, 'tile': [x, y], 'issue': 'overlapping cell'})
                else:
                    grid[x, y] = thumb
        for (x, y), a in grid.items():
            for dx, dy in ((1, 0), (0, 1)):
                b = grid.get((x+dx, y+dy))
                if b is None:
                    continue
                counts['adjacent_edges'] += 1
                if dx:
                    e = difference(a.crop((63, 0, 64, 64)), b.crop((0, 0, 1, 64)))
                    inside = (difference(a.crop((62, 0, 63, 64)), a.crop((63, 0, 64, 64))) + difference(b.crop((0, 0, 1, 64)), b.crop((1, 0, 2, 64))))/2
                else:
                    e = difference(a.crop((0, 63, 64, 64)), b.crop((0, 0, 64, 1)))
                    inside = (difference(a.crop((0, 62, 64, 63)), a.crop((0, 63, 64, 64))) + difference(b.crop((0, 0, 64, 1)), b.crop((0, 1, 64, 2))))/2
                score = e - inside
                if score >= 18 and e >= 30:
                    seams.append({'area': name, 'tiles': [[x,y],[x+dx,y+dy]], 'score': round(score,1)})
    counts['seam_review_candidates'] = len(seams)
    return {'region':label,'counts':dict(counts),'image_issues':failures,'priority_seams': sorted(seams,key=lambda v:-v['score'])[:top]}


def four_regions(path, top):
    d = data_block(path.read_text(encoding='utf-8'))
    def load(ref):
        v = d['images'][ref]
        if isinstance(v,dict):
            v=v['src']
        return base64.b64decode(v.split(',',1)[1],validate=True)
    for code, region in d['regions'].items():
        sections = []
        for sid,s in region['sections'].items():
            name = region['names'].get(sid,sid)
            cells = [(c['x'],c['z'],c.get('w',1),c.get('h',1),c.get('image')) for c in s.get('cells',[])]
            sections.append((name,cells,s.get('complete_terrain',False)))
        yield audit(code,sections,load,top)


def unova(path,top):
    with zipfile.ZipFile(path) as z:
        d = data_block(z.read('unova_overview.html').decode('utf-8'))
        files=set(z.namelist())
        def first(*paths):
            return next((p for p in paths if p in files),None)
        rows={m:{(r['x'],r['y']):r for r in rs} for m,rs in d['matrices'].items()}
        sections=[]
        for zone in d['zoneDirectory']:
            name=zone.get('name',str(zone.get('zone'))); sid=str(zone['zone']); by_matrix=collections.defaultdict(list)
            for m,x,y in zone.get('regional',[]):
                key=f'{m}_{x}_{y}'; row=rows.get(str(m),{}).get((x,y),{})
                ref=first(d.get('stitchedImages',{}).get(key),d.get('propImages',{}).get(row.get('propImage')),d.get('assignedImages',{}).get(row.get('nativeImage')))
                by_matrix[str(m)].append((x,y,1,1,ref))
            if by_matrix:
                sections.extend((f'{name} / zone {sid} / matrix {m}',cells,all(c[-1] for c in cells)) for m,cells in by_matrix.items());continue
            if zone.get('anville'):
                ref=d.get('pokemmoOverlay',{}).get('areas',{}).get('anville',{}).get('image')
                sections.append((name,[(0,0,2,2,ref)],False));continue
            rail=d.get('railTerrainReview',{}).get('zones',{}).get(sid)
            if rail and rail.get('image') in files:
                sections.append((f'{name} / zone {sid}',[(0,0,2,2,rail['image'])],False));continue
            cells={}
            for source in (d.get('interiorArtwork',{}).get('zones',{}).get(sid,{}),d.get('extraNativeMaps',{}).get('zones',{}).get(sid,{}).get('cells',{})):
                for key,r in source.items():
                    xy=tuple(map(int,key.split('_')))
                    if r.get('path') in files:cells.setdefault(xy,r['path'])
            for key,r in d.get('overlayChunkRecovery',{}).get('review',{}).get('zones',{}).get(sid,{}).get('cells',{}).items():
                xy=tuple(r.get('chunk') or map(int,key.split('_')))
                if r.get('width')==32 and r.get('image') in files:cells[xy]=r['image']
            sections.append((f'{name} / zone {sid}',[(x,y,1,1,ref) for (x,y),ref in cells.items()],bool(cells)))
        result=audit('Unova',sections,z.read,top)
        result['known_source_review']=['Anville Town: baked overview contains misaligned geometry; needs independently reviewed replacement artwork.']
        return result


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--four-region',type=Path);p.add_argument('--unova',type=Path);p.add_argument('--top',type=int,default=20)
    args=p.parse_args();out=[]
    if args.four_region:out.extend(four_regions(args.four_region,args.top))
    if args.unova:out.append(unova(args.unova,args.top))
    if not out:p.error('Provide at least one private map package')
    print(json.dumps(out,indent=2))
