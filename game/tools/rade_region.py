"""Reproduce the compact regional overview. Optional GIS tooling, never run by the launcher.
Supply the two original Copernicus GLO-30 elevation rasters and the dated Geofabrik
PBF in one folder. The output is independent of the full-resolution IGN cache.
"""
import argparse
import collections
import gzip
import hashlib
import json
from pathlib import Path
import struct
import re

ROOT = Path(__file__).resolve().parents[1]
PBF = 'provence-alpes-cote-d-azur-261219.osm.pbf'
SOURCES = {
    'Copernicus_DSM_COG_10_N43_00_E004_00_DEM.tif': '3fdd8d56c7d236389c7dffdd2bdd613d7dbff631410a9f5cdd7ddc9a19096b43',
    'Copernicus_DSM_COG_10_N43_00_E005_00_DEM.tif': '66e133cc87539928d41d495b6a06645d522923c39131a25cd721afb12b8052fc',
    PBF: 'fabbd4661bd0728f18d6321810bac59ebe60b97b0c30aa6ccf1e656dcf6f278a',
}
WEST, NORTH, STEP, WIDTH, HEIGHT = 840000, 6300000, 100, 881, 691
ROAD = {'motorway':1,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'unclassified':5,
        'residential':5,'living_street':5}


def write(output, name, data):
    packed = gzip.compress(data, compresslevel=6, mtime=0)
    (output / name).write_bytes(packed)
    return dict(file=name, bytes=len(packed), rawBytes=len(data), sha256=hashlib.sha256(packed).hexdigest())


def measure(value):
    m = re.fullmatch(r'([1-9][0-9]*(?:[.,][0-9]+)?) *(?:m)?', value or '')
    return float(m[1].replace(',', '.')) if m else 0


def produce(path, output):
    import numpy as np
    import osmium
    import pyproj
    import rasterio
    import shapely
    from shapely.geometry import shape
    from shapely.ops import transform
    from rasterio.features import rasterize
    import mapbox_earcut as earcut
    for name, signature in SOURCES.items():
        with (path / name).open('rb') as f:
            if hashlib.file_digest(f, 'sha256').hexdigest() != signature:
                raise ValueError('Source inattendue ' + name)
    data = ROOT / 'data/v69'
    l93 = pyproj.Transformer.from_crs(4326, 2154, always_xy=True).transform
    wgs = pyproj.Transformer.from_crs(2154, 4326, always_xy=True).transform
    read = lambda p: json.loads((data / p).read_bytes())
    border = read('acquisition/amp-boundary-2026-10-25.geojson')['features'][0]
    boundary = transform(l93, shape(border['geometry']))
    places = read('settlement-anchors.json')['anchors']
    contours = read('acquisition/amp-communes-2026-10-25.geojson')['features']
    regions = []
    anchors = []
    for row in sorted(contours, key=lambda a:a['properties']['code']):
        code = row['properties']['code']
        area = transform(l93, shape(row['geometry']))
        regions.append(area)
        point = places[code].get('pointL93')
        fallback = point is None
        if fallback:
            point = area.representative_point().coords[0]
        anchors.append(dict(code=code, name=places[code]['name'], fallback=fallback,
                            x=round(point[0]-WEST), z=round(NORTH-point[1])))
    aff = rasterio.transform.from_origin(WEST-STEP/2, NORTH+STEP/2, STEP, STEP)
    mask = rasterize([(geo,i+1) for i,geo in enumerate(regions)], (HEIGHT,WIDTH), transform=aff, dtype='uint8')
    counts = np.bincount(mask.ravel())
    if len(anchors)!=92 or len(counts)!=93 or not np.all(counts[1:]):
        raise ValueError('Couverture communale incomplète')
    y,x = np.indices(mask.shape)
    lon,lat = wgs(WEST+x*STEP,NORTH-y*STEP)
    heights = np.full(mask.shape,-32768,dtype='<i2')
    for name in list(SOURCES)[:2]:
        with rasterio.open(path/name) as dataset:
            if dataset.crs.to_epsg()!=4326:
                raise ValueError('Grille de surface inconnue')
            band = dataset.read(1, masked=True)
            ix,iy = (~dataset.transform)*(lon,lat)
            pick = (ix>=0)&(iy>=0)&(ix<dataset.width)&(iy<dataset.height)
            values = band[iy[pick].astype(int),ix[pick].astype(int)]
            heights[pick] = np.rint(values).filled(-32768).astype('<i2')
    if np.any(heights==-32768):
        raise ValueError('Échantillons manquants')
    print('Relief prêt', int(heights.min()), int(heights.max()), flush=True)
    stats = collections.Counter()
    roads, blocks = bytearray(), collections.defaultdict(bytearray)
    density = np.zeros_like(mask)
    shapely.prepare(boundary)
    source = osmium.FileProcessor(str(path/PBF)).with_locations().with_filter(
        osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('highway','building'))
    # Only closed, valid OSM building ways. Parts and relation reconstruction
    # are reserved for the detailed cache. Preserve way IDs, never invent a
    # height when it is absent. Each 2 km block has decimetre geometry.
    for way in source:
        road = ROAD.get((way.tags.get('highway') or '').removesuffix('_link'))
        building = way.tags.get('building')
        if not road and (not building or building=='no' or not way.is_closed()):
            continue
        nd = way.nodes
        if len(nd)<2 or not nd[0].location.valid():
            continue
        first=nd[0].location
        if not (4.62<first.lon<5.92 and 43.07<first.lat<43.86):
            continue
        if not all(n.location.valid() for n in nd):
            continue
        px,pz = l93([n.lon for n in nd], [n.lat for n in nd])
        if road:
            if way.tags.get('area')=='yes':
                continue
            line = shapely.LineString(zip(px,pz))
            if not shapely.intersects(boundary,line):
                continue
            parts=[line] if shapely.contains(boundary,line) else shapely.get_parts(line.intersection(boundary))
            for part in parts:
                if part.geom_type!='LineString':
                    continue
                points=[(round((u-WEST)/2),round((NORTH-v)/2)) for u,v in part.simplify(2).coords]
                if len(set(points))<2:
                    continue
                roads.extend(struct.pack('<IBH',way.id,road,len(points)))
                for a,b in points:
                    roads.extend(struct.pack('<HH',a,b))
                stats['roadSections']+=1
                stats['roadNodes']+=len(points)
            continue
        if len(nd)<4 or len(nd)>256:
            stats['omittedRingsInBounds']+=1
            continue
        cx,cy = (min(px)+max(px))/2,(min(pz)+max(pz))/2
        if not shapely.contains_xy(boundary,cx,cy):
            continue
        bx,bz = int((cx-WEST)//2000),int((NORTH-cy)//2000)
        ring = list(dict.fromkeys((round((u-WEST-2000*bx)*10), round((NORTH-v-2000*bz)*10))
                                  for u,v in zip(px[:-1],pz[:-1])))
        if len(ring)!=len(px)-1 or len(ring)<3 or any(abs(c)>32767 for p in ring for c in p):
            stats['omittedFootprints']+=1
            continue
        polygon = shapely.Polygon(ring)
        if not polygon.is_valid or polygon.area<400:
            stats['omittedFootprints']+=1
            continue
        indices = earcut.triangulate_int32(np.asarray(ring,dtype=np.int32), np.array([len(ring)],np.uint32))
        if not len(indices):
            continue
        height = measure(way.tags.get('height'))
        levels = measure(way.tags.get('building:levels'))
        explicit = 0<height<=450
        heightCode = round(height*10) if explicit else -round(levels) if 0<levels<=150 else 0
        stats['height' if explicit else 'levels' if heightCode else 'estimated']+=1
        stats['buildings']+=1
        grid=(round((NORTH-cy)/STEP),round((cx-WEST)/STEP))
        density[grid]=min(255,int(density[grid])+1)
        tile = blocks[(bx,bz)]
        tile.extend(struct.pack('<IhBB',way.id,heightCode,len(ring),len(indices)//3))
        for a,b in ring:
            tile.extend(struct.pack('<hh',a,b))
        tile.extend(indices.astype('uint8').tobytes())
    for i,anchor in enumerate(anchors):
        anchor['samples']=int(counts[i+1])
        anchor['footprintsNearGridPoints']=int(density[mask==i+1].sum())
    output.mkdir(exist_ok=True,parents=True)
    footprints=bytearray()
    for (bx,bz),block in sorted(blocks.items()):
        footprints.extend(struct.pack('<BBI',bx,bz,len(block)))
        footprints.extend(block)
    info=dict(schema=1, west=WEST,north=NORTH,step=STEP,width=WIDTH,height=HEIGHT,anchors=anchors,
              datum='EGM2008',crs='EPSG:2154',stats=dict(stats),blocks=len(blocks),sources=SOURCES,
              grid=write(output,'rade-grid.bin',heights.tobytes()+mask.tobytes()+density.tobytes()),
              roads=write(output,'rade-roads.bin',roads),buildings=write(output,'rade-buildings.bin',footprints))
    (output/'rade-region.json').write_text(json.dumps(info,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(stats, len(blocks), flush=True)


if __name__ == '__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('source',type=Path)
    args.add_argument('--output',type=Path,required=True)
    cli=args.parse_args()
    produce(cli.source,cli.output)
