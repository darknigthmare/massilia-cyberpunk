"""Marseille mesurée (v0.79, lot 25) — téléchargement des sources publiques.

Sources, toutes sous Licence Ouverte Etalab 2.0 :
- IGN LiDAR HD, modèles numériques de surface (MNS) et de terrain (MNT), 50 cm, NGF-IGN69 ;
- IGN BD ORTHO, 20 cm ;
- IGN BD TOPO V3, objets « batiment » ;
- DGFiP / Etalab, cadastre des arrondissements de Marseille.

Usage : python v79_marseille_fetch.py --cache DOSSIER [--grid x0 x1 y0 y1]
Le cache reste hors du dépôt. Aucun compte, aucune clé. Bibliothèque standard seulement.
"""
import argparse,concurrent.futures as cf,hashlib,json,math,sys,time,urllib.parse,urllib.request
from pathlib import Path

ORIGIN=(892951.6480966414,6247274.566415883);CELL=250.
WMS='https://data.geopf.fr/wms-r/wms';WFS='https://data.geopf.fr/wfs/ows'
LIDAR='IGNF_LIDAR-HD_{}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93'
MARGIN=12.          # m lus autour de la cellule, pour les bâtiments coupés par sa limite
ORTHO=1024          # pixels par cellule : 24,4 cm

def cell_id(x,y):
    if -2<=x<=2 and -2<=y<=2:return f'V52-MC-{y+3}{x+3}'
    return f"V52-MC-{'W' if x<0 else 'E'}{abs(x):02d}-{'N' if y<0 else 'S'}{abs(y):02d}"
def bounds(x,y,m=0.):
    e,n=ORIGIN[0]+x*CELL,ORIGIN[1]-y*CELL;h=CELL/2+m;return (e-h,n-h,e+h,n+h)

def get(url,tries=5):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'geodata-client'}),timeout=120) as r:kind,data=r.headers.get('content-type',''),r.read()
            if kind.startswith('image/png') and not data.endswith(b'IEND\xaeB`\x82'):raise RuntimeError('image tronquée')
            return kind,data
        except Exception as e:
            if k==tries-1:raise
            time.sleep(2**k)
def save(path,data):
    tmp=path.with_suffix(path.suffix+'.part');tmp.write_bytes(data);tmp.replace(path)
def wms(layer,b,w,h,fmt,path):
    if path.exists():return 0
    q=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS=layer,STYLES='',CRS='EPSG:2154',BBOX=','.join(f'{v:.4f}' for v in b),WIDTH=w,HEIGHT=h,FORMAT=fmt)
    kind,data=get(WMS+'?'+urllib.parse.urlencode(q))
    if not kind.startswith('image/'):raise RuntimeError(f'{path.name} : {data[:300]!r}')
    save(path,data);return len(data)
def features(kind,b,path):
    if path.exists():return
    out,at=[],0
    while True:
        q=dict(SERVICE='WFS',VERSION='2.0.0',REQUEST='GetFeature',TYPENAMES=kind,COUNT=5000,STARTINDEX=at,SRSNAME='EPSG:2154',SORTBY='cleabs',BBOX=','.join(f'{v:.3f}' for v in b)+',EPSG:2154',OUTPUTFORMAT='application/json')
        page=json.loads(get(WFS+'?'+urllib.parse.urlencode(q))[1]);out+=page['features'];at+=len(page['features'])
        if not page['features'] or at>=page['numberMatched']:break
    if len({f['properties']['cleabs'] for f in out})!=len(out):raise RuntimeError('pages BD TOPO qui se recouvrent')
    save(path,json.dumps({'type':'FeatureCollection','features':out,'matched':page['numberMatched']}).encode());print(path.name,len(out),flush=True)

def main():
    p=argparse.ArgumentParser();p.add_argument('--cache',type=Path,required=True);p.add_argument('--grid',type=int,nargs=4,default=(-6,6,-6,6));p.add_argument('--workers',type=int,default=4);p.add_argument('--only',type=Path,help='JSON : liste des cellules à prendre dans la grille');a=p.parse_args();only=set(json.loads(a.only.read_text())) if a.only else None
    x0,x1,y0,y1=a.grid;raw=a.cache;raw.mkdir(parents=True,exist_ok=True);jobs=[];side=int((CELL+2*MARGIN)*2)
    for y in range(y0,y1+1):
        for x in range(x0,x1+1):
            i=cell_id(x,y)
            if only is not None and i not in only:continue
            for k in ('MNS','MNT'):jobs.append((LIDAR.format(k),bounds(x,y,MARGIN),side,side,'image/geotiff',raw/f'{i}.{k.lower()}.tif'))
            jobs.append(('ORTHOIMAGERY.ORTHOPHOTOS.IRC',bounds(x,y,MARGIN),side,side,'image/png',raw/f'{i}.irc.png'))   # proche infrarouge : reconnaît la végétation
            jobs.append(('ORTHOIMAGERY.ORTHOPHOTOS.BDORTHO',bounds(x,y),ORTHO,ORTHO,'image/png',raw/f'{i}.ortho.png'))
    t=time.time();n=0
    with cf.ThreadPoolExecutor(a.workers) as ex:
        extra=[ex.submit(features,'BDTOPO_V3:batiment',(bounds(x,y)[0]-20,bounds(x,y)[1]-20,bounds(min(x+4,x1),y)[2]+20,bounds(x,max(y-4,y0))[3]+20),raw/f'bdtopo_{x}_{y}.json') for y in range(y1,y0-1,-5) for x in range(x0,x1+1,5)]
        for f in cf.as_completed([ex.submit(wms,*j) for j in jobs]):
            f.result();n+=1
            if n%60==0:print(f'{n}/{len(jobs)} {time.time()-t:.0f} s',flush=True)
        for f in extra:f.result()
        for k in range(1,17):
            c=f'132{k:02d}';q=raw/f'cadastre-{c}-batiments.json.gz'
            if not q.exists():save(q,get(f'https://cadastre.data.gouv.fr/data/etalab-cadastre/latest/geojson/communes/13/{c}/{q.name}')[1])
    files=sorted(f for f in raw.iterdir() if f.is_file() and f.name!='RECEIPT.json')
    save(raw/'RECEIPT.json',json.dumps({'date':time.strftime('%Y-%m-%d',time.gmtime()),'license':'Licence Ouverte / Open Licence 2.0 (Etalab)','attribution':'IGN — LiDAR HD, BD ORTHO, BD TOPO ; DGFiP / Etalab — cadastre','grid':list(a.grid),'files':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in files}},ensure_ascii=False,indent=1).encode())
    print('terminé',len(files),f'{time.time()-t:.0f} s')
if __name__=='__main__':main()
