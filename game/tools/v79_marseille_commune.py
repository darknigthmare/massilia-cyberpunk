#!/usr/bin/env python3
"""Toute la commune de Marseille, préparée sur votre machine (v0.79, lot 27).

    python lancer.py --prepare-only               (une fois : installe l'extrait OpenStreetMap)
    python game/tools/v79_marseille_commune.py    (toute la commune, reprend où il s'est arrêté)

Le jeu livré couvre le centre et quelques régions. Cet outil enchaîne les étapes existantes pour le reste, bloc par bloc :
téléchargement des relevés publics (IGN, DGFiP), découpage OpenStreetMap, voirie, relief, toits, arbres, photo, assemblage.
Chaque bloc fini est jouable au prochain démarrage du jeu ; ses données brutes sont alors effacées.
Rien n'est envoyé : seules des données publiques sont lues, sans compte ni clé. Licence Ouverte 2.0 (IGN, DGFiP), ODbL (OSM).

Une autre commune : --commune 13002 (Allauch), 13005 (Aubagne), 13022 (Cassis), 13028 (La Ciotat), 13106 (Septèmes)… L'extrait
installé les couvre : même source que Marseille, on y va à pied. Plus loin (13001 Aix, 13004 Arles), l'extrait du département est
téléchargé une fois ; --departement force ce choix. Chaque commune s'ajoute aux précédentes.

Il faut Node.js (déjà utilisé par les essais) et Python 3.11 ou plus. Les bibliothèques Python vont dans un environnement à
part, sous le dossier de travail. `--plan` montre ce qui serait fait, sans rien télécharger.
"""
import argparse,json,os,shutil,subprocess,sys,time,urllib.parse,urllib.request
from pathlib import Path

TOOLS=Path(__file__).resolve().parent;GAME=TOOLS.parent;ART=GAME/'art/marseille';LOCAL=ART/'local'
PBF=GAME/'data/source/Marseille.osm.pbf';RECEIPT=GAME/'data/v69/OSM_SOURCE_RECEIPT.json';BASE=GAME/'baseline/v66.html'
WIDER='https://download.openstreetmap.fr/extracts/europe/france/provence_alpes_cote_d_azur/bouches_du_rhone-latest.osm.pbf'  # ≈ 130 Mo, ODbL
AREA=GAME/'data/v69/acquisition/amp-boundary-2026-10-25.geojson';COMMUNES=GAME/'data/v69/acquisition/amp-communes-2026-10-25.geojson'
NEEDS=['-r',str(TOOLS/'metropole/requirements.txt'),'scipy==1.18.1','pillow==13.0.0','affine']
SCHEMA='soma-v79/marseille-regions/1'
sys.path.insert(0,str(TOOLS))
from v79_marseille_fetch import CELL,ORIGIN,WMS,bounds,cell_id,get  # noqa: E402  (bibliothèque standard seulement)

def say(*a):print(time.strftime('%H:%M:%S'),*a,flush=True)
def write(path,value):
    path.parent.mkdir(parents=True,exist_ok=True);t=path.with_suffix('.part');t.write_text(json.dumps(value,ensure_ascii=False)+'\n',encoding='utf-8');t.replace(path)
def read(path,otherwise=None):return json.loads(path.read_text(encoding='utf-8')) if path.exists() else otherwise

def made_here():
    """Régions préparées ici ; le plan cadastral, rangé à côté, n'en est pas une."""
    return [f for f in LOCAL.glob('*/index.json') if f.parent.name!='cadastre']

def environment(work):
    """Relance l'outil dans son propre environnement Python si une bibliothèque manque."""
    try:
        import affine,mapbox_earcut,numpy,osmium,PIL,py7zr,pyproj,rasterio,scipy,shapely  # noqa: F401
        return
    except ImportError as missing:
        if os.environ.get('SOMA_COMMUNE_ENV'):raise SystemExit(f'Bibliothèque toujours absente après installation : {missing}')
    py=work/'python'/('Scripts/python.exe' if os.name=='nt' else 'bin/python')
    if not py.exists():say('création de l’environnement Python dans',work/'python');subprocess.run([sys.executable,'-m','venv',str(work/'python')],check=True)
    say('installation des bibliothèques');subprocess.run([str(py),'-m','pip','install','--quiet','--disable-pip-version-check',*NEEDS],check=True)
    raise SystemExit(subprocess.run([str(py),str(Path(__file__).resolve()),*sys.argv[1:]],env=dict(os.environ,SOMA_COMMUNE_ENV='1')).returncode)

def run(log,script,*args):
    """Une étape existante ; sa sortie complète va au journal."""
    say('  ',Path(script).name)
    with open(log,'a',encoding='utf-8') as f:
        f.write(f'\n### {script} {" ".join(map(str,args))}\n');f.flush()
        if subprocess.run([sys.executable,str(TOOLS/script),*map(str,args)],stdout=f,stderr=subprocess.STDOUT).returncode:raise SystemExit(f'Échec de {script}. Journal : {log}. Relancer la même commande reprend ici.')

def department(work):
    """Extrait OpenStreetMap des Bouches-du-Rhône (OpenStreetMap France), une fois."""
    out=work/'osm/bouches_du_rhone.osm.pbf'
    if not out.exists():
        out.parent.mkdir(parents=True,exist_ok=True);part=out.with_suffix('.part');say('extrait OpenStreetMap des Bouches-du-Rhône (≈ 130 Mo)')
        with urllib.request.urlopen(urllib.request.Request(WIDER,headers={'User-Agent':'geodata-client'}),timeout=120) as r,part.open('wb') as f:
            shutil.copyfileobj(r,f,1<<20);size=int(r.headers.get('content-length') or 0)
        if size and part.stat().st_size!=size:part.unlink();raise SystemExit('Extrait OpenStreetMap incomplet : relancer la commande.')
        part.replace(out)
    return out

def covered(pbf):
    """Emprise Lambert-93 annoncée par l'extrait OpenStreetMap ; None s'il n'en annonce pas."""
    import osmium
    from pyproj import Transformer
    b=osmium.io.Reader(str(pbf)).header().box()
    if not b.valid():return None
    return Transformer.from_crs(4326,2154,always_xy=True).transform_bounds(b.bottom_left.lon,b.bottom_left.lat,b.top_right.lon,b.top_right.lat)

def inside(cells,box):
    """Cellules entièrement dans l'emprise ; hors d'elle, la source ne dit rien : elles ne sont pas préparées."""
    if box is None:return set(cells)
    return {c for c in cells if (lambda q:q[0]>=box[0] and q[1]>=box[1] and q[2]<=box[2] and q[3]<=box[3])(bounds(*c))}

def mostly(cells,box):
    """L'extrait couvre-t-il au moins la moitié de la commune ? Sinon l'extrait départemental la donne entière."""
    return 2*len(inside(cells,box))>=len(cells)

def wanted(code):
    """Cellules qui touchent la commune."""
    from pyproj import Transformer
    from shapely.geometry import box,shape
    from shapely.ops import transform
    from shapely.prepared import prep
    to=Transformer.from_crs(4326,2154,always_xy=True).transform
    f=next((q for q in read(COMMUNES)['features'] if q['properties']['code']==code),None)
    if f is None:f=json.loads(get(f'https://geo.api.gouv.fr/communes/{code}?geometry=contour&format=geojson')[1])   # hors métropole (Arles, Camargue, Alpilles)
    g=transform(to,shape(f['geometry']));p=prep(g);e,s,w,n=g.bounds
    X=lambda v:round((v-ORIGIN[0])/CELL);Y=lambda v:round((ORIGIN[1]-v)/CELL)
    return {(x,y) for x in range(X(e)-1,X(w)+2) for y in range(Y(n)-1,Y(s)+2) if p.intersects(box(*bounds(x,y)))}

def around(grid,path):
    """Contour GeoJSON d'une emprise de cellules, pour les communes autres que Marseille."""
    from pyproj import Transformer
    from shapely.geometry import box,mapping
    from shapely.ops import transform
    x0,x1,y0,y1=grid;g=box(*bounds(x0,y1)[:2],*bounds(x1,y0)[2:]);g=transform(Transformer.from_crs(2154,4326,always_xy=True).transform,g.segmentize(1000))
    write(path,dict(type='FeatureCollection',features=[dict(type='Feature',properties=dict(nom=path.stem),geometry=mapping(g))]));return path

def relief(work,log,area=AREA,name='mnt'):
    """RGE ALTI 5 m du département, téléchargé une fois (≈ 390 Mo), assemblé en un raster par emprise."""
    out=work/'relief';tif=out/(name+'.tif');rec=out/('receipt.json' if name=='mnt' else name+'.receipt.json')
    if tif.exists() and rec.exists():return tif,rec
    arch=out/'archives'
    if not list(arch.glob('*.7z.receipt.json')):run(log,'v69/acquire_terrain.py','native-fetch','--boundary',AREA,'--step',5,'--department','013','--output',arch)
    seven=next(arch.glob('*.7z'))
    if not list((out/('natif_'+name)).glob('*.import.json')):run(log,'v69/acquire_terrain.py','native-import','--boundary',area,'--step',5,'--archive',seven,'--archive-receipt',str(seven)+'.receipt.json','--output',out/('natif_'+name))
    import rasterio
    from rasterio.merge import merge
    e,n=ORIGIN;box=(e-20000,n-20000,e+20000,n+20000);ds=[rasterio.open(f) for f in sorted((out/('natif_'+name)/'normalised').rglob('*.tif'))];ds=[d for d in ds if area!=AREA or d.bounds.left<box[2] and d.bounds.right>box[0] and d.bounds.bottom<box[3] and d.bounds.top>box[1]]
    a,t=merge(ds);p=ds[0].profile;p.update(height=a.shape[1],width=a.shape[2],transform=t);part=tif.with_suffix('.part.tif')
    with rasterio.open(part,'w',**p) as o:o.write(a);o.update_tags(**ds[0].tags())
    for d in ds:d.close()
    part.replace(tif);write(rec,dict(provider='IGN',product='RGE ALTI 5 m, D013, 2022-12-16',license='Licence Ouverte / Open Licence 2.0',attribution='IGN — RGE ALTI',units='m',verticalDatum='NGF-IGN69',crs='EPSG:2154',archiveSHA256=read(Path(str(seven)+'.receipt.json'))['raw']['sha256']))
    shutil.rmtree(out/('natif_'+name),ignore_errors=True);return tif,rec

def base(work,grid,log,terrain,pbf=PBF,receipt=RECEIPT):
    """Rues, bâtiments, voirie et relief de toute l'emprise, communs à tous les blocs."""
    x0,x1,y0,y1=grid
    for f in work.glob('socle_*/fini.json'):
        a,b,c,e=read(f)['grid']
        if read(f).get('pbf',PBF.name)==pbf.name and a<=x0 and b>=x1 and c<=y0 and e>=y1:return f.parent
    d=work/('socle_%d_%d_%d_%d'%tuple(grid)+('' if pbf==PBF else '_'+pbf.name.split('.')[0]));done=d/'fini.json'
    b=(*bounds(x0,y1)[:2],*bounds(x1,y0)[2:]);v=d/'vecteurs'
    if not (v/'manifest.json').exists():run(log,'metropole/import_tiles.py','--pbf',pbf,'--receipt',receipt,'--bounds-l93',*b,'--max-tiles',100000,'--output',v)
    if not (d/'voirie/surface-manifest.json').exists():run(log,'metropole/surface_tiles.py','--manifest',v/'manifest.json','--baseline',BASE,'--output',d/'voirie')
    if not (d/'relief.ok').exists():run(log,'v69/terrain_tiles.py','from-geotiff','--raster',terrain[0],'--receipt',terrain[1],'--step',5,'--cells',v/'manifest.json','--output',d/'relief');(d/'relief.ok').touch()
    write(done,dict(grid=list(grid),pbf=pbf.name));return d

def overview(grid,out,margin=6,side=80):
    """Photo d'ensemble du bloc et de ses abords : le sol vu de loin."""
    x0,x1,y0,y1=grid[0]-margin,grid[1]+margin,grid[2]-margin,grid[3]+margin;w,h=(x1-x0+1)*side,(y1-y0+1)*side
    q=dict(SERVICE='WMS',VERSION='1.3.0',REQUEST='GetMap',LAYERS='ORTHOIMAGERY.ORTHOPHOTOS.BDORTHO',STYLES='',CRS='EPSG:2154',BBOX=','.join(f'{v:.3f}' for v in (*bounds(x0,y1)[:2],*bounds(x1,y0)[2:])),WIDTH=w,HEIGHT=h,FORMAT='image/png')
    import io
    import numpy as np
    from PIL import Image
    a=np.array(Image.open(io.BytesIO(get(WMS+'?'+urllib.parse.urlencode(q))[1])).convert('RGB'));white=(a>250).all(-1)
    if white.any():a[white]=(38,62,74)          # large non photographié : teinte de mer
    Image.fromarray(a).save(out/'ensemble.webp',quality=80,method=6);return dict(x=x0*CELL-CELL/2,z=y0*CELL-CELL/2,w=(x1-x0+1)*CELL,h=(y1-y0+1)*CELL)

def block(grid,name,out,work,d,known,cells,workers,log,raw=None,keep=False):
    x0,x1,y0,y1=grid;home=work/name;home.mkdir(parents=True,exist_ok=True);made=home/'neuf';only=home/'cellules.json';near=home/'voisines.json'
    write(only,sorted(cell_id(*c) for c in cells));write(near,sorted({cell_id(x+i,y+j) for x,y in cells for i in (-1,0,1) for j in (-1,0,1)}));raw=raw or home/'brut';wide=(x0-1,x1+1,y0-1,y1+1)
    run(log,'v79_marseille_fetch.py','--cache',raw,'--grid',*wide,'--only',near,'--workers',8)
    if not (home/'releves/manifest.json').exists():run(log,'v79_marseille_build.py','--cache',raw,'--output',home/'releves','--vectors',d/'vecteurs/tiles','--grid',*wide,'--keep',*grid,'--table',home/'hauteurs.json','--workers',workers)
    shutil.rmtree(made,ignore_errors=True)
    run(log,'v79_marseille_pack.py','--vectors',d/'vecteurs','--surfaces',d/'voirie','--terrain',d/'relief','--surveys',home/'releves','--table',home/'hauteurs.json','--grid',*grid,'--only',only,'--paths','--known',*known,'--output',made)
    index=read(made/'index.json');index['cells'] and index.update(overview=overview(grid,made));(made/'index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    if out.exists():shutil.rmtree(out)
    out.parent.mkdir(parents=True,exist_ok=True);shutil.move(made,out)
    if not keep:shutil.rmtree(home)
    return len(index['cells'])

def main():
    p=argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--work',type=Path,default=GAME/'.commune',help='dossier de travail (12 Go libres conseillés)');p.add_argument('--commune',default='13055',help='code INSEE : 13002 Allauch, 13028 La Ciotat, 13001 Aix…');p.add_argument('--pbf',type=Path,help='extrait OpenStreetMap à utiliser ; par défaut Marseille.osm.pbf pour les communes qu’il couvre, extrait départemental public sinon');p.add_argument('--departement',action='store_true',help='forcer l’extrait départemental');p.add_argument('--grid',type=int,nargs=4,help='x0 x1 y0 y1 : un seul bloc, au lieu de la commune');p.add_argument('--name',help='avec --grid : nom de la région')
    p.add_argument('--output',type=Path,default=LOCAL);p.add_argument('--block',type=int,default=12);p.add_argument('--workers',type=int,default=max(1,(os.cpu_count() or 2)-1));p.add_argument('--most',type=int,default=0,help='s’arrêter après ce nombre de blocs');p.add_argument('--raw',type=Path,help='avec --grid : relevés déjà téléchargés');p.add_argument('--relief',type=Path,nargs=2,help='raster et reçu déjà prêts');p.add_argument('--keep',action='store_true',help='garder les données brutes');p.add_argument('--plan',action='store_true')
    a=p.parse_args();a.work=a.work.resolve();a.work.mkdir(parents=True,exist_ok=True)
    for f in (a.pbf or PBF,BASE):
        if not f.exists():raise SystemExit(f'{f.name} absent : lancer d’abord « python lancer.py --prepare-only ».')
    if not shutil.which('node'):raise SystemExit('Node.js est nécessaire pour préparer la voirie : https://nodejs.org')
    environment(a.work)
    # L'extrait installé déborde de Marseille (Allauch, Aubagne, Cassis, La Ciotat, Septèmes…). Même source que le centre : on y passe à pied sans couture.
    if not a.pbf:a.pbf=PBF if not a.departement and (a.grid or a.commune=='13055' or mostly(wanted(a.commune),covered(PBF))) else department(a.work)
    shipped=[ART/n/'index.json' for n in read(ART/'regions.json')['regions'] if a.output!=ART or n!=a.name];shipped=[f for f in shipped if f.exists()]
    have={f.name.split('.')[0] for f in (GAME/'data/v69/world/tiles').glob('*.vector.json.gz')}|{c['id'] for f in shipped for c in read(f)['cells']}
    if a.output==LOCAL and not a.grid:have|={c['id'] for f in made_here() for c in read(f)['cells']}
    if a.grid:x0,x1,y0,y1=a.grid;cells={(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)};blocks=[(a.name or 'bloc',tuple(a.grid),cells)];whole=(x0-10,x1+10,y0-10,y1+10)
    else:
        town=wanted(a.commune);seen=inside(town,covered(a.pbf));cells={c for c in seen if cell_id(*c) not in have};k=a.block;group={}
        if len(seen)<len(town):say(f'{len(town)-len(seen)} cellules de la commune hors de l’extrait {a.pbf.name}, laissées de côté')
        if not cells:say('Rien à préparer : tout est déjà là, ou hors de l’extrait.');return
        for x,y in cells:group.setdefault((x//k,y//k),set()).add((x,y))
        tag='' if a.commune=='13055' else a.commune+'_';blocks=[(f'{tag}b{i:+d}{j:+d}',(i*k,i*k+k-1,j*k,j*k+k-1),q) for (i,j),q in sorted(group.items(),key=lambda v:(v[0][0]+.5)**2+(v[0][1]+.5)**2)];xs=[x for x,_ in cells];ys=[y for _,y in cells];whole=(min(xs)-10,max(xs)+10,min(ys)-10,max(ys)+10)
    left=[b for b in blocks if not (a.output/b[0]/'index.json').exists()];say(f'{len(cells)} cellules à préparer ({len(cells)*CELL*CELL/1e6:.1f} km²), {len(blocks)} blocs, {len(left)} restants ; environ {len(cells)*.26:.0f} Mo au total')
    if a.plan or not left:return
    log=a.work/'journal.txt';terrain=tuple(a.relief) if a.relief else relief(a.work,log,*(() if a.commune=='13055' else (around(whole,a.work/('relief/zone_%d_%d_%d_%d.geojson'%whole)),'mnt_%d_%d_%d_%d'%whole)));receipt=RECEIPT
    if a.pbf!=PBF:receipt=a.work/(a.pbf.name+'.recu.json');write(receipt,dict(title=a.pbf.name,license='ODbL-1.0',attribution='© contributeurs OpenStreetMap',acquisition='user-supplied'))
    d=base(a.work,whole,log,terrain,a.pbf.resolve() if a.pbf!=PBF else PBF,receipt);t=time.time()
    for n,(name,grid,cells) in enumerate(left):
        if a.most and n>=a.most:break
        say(f'bloc {n+1}/{len(left)} {name} : {len(cells)} cellules');others=[f for f in made_here() if f.parent.name!=name and f not in shipped] if a.output==LOCAL else []
        made=block(grid,name,a.output/name,a.work,d,[*shipped,*others],cells,a.workers,log,a.raw,a.keep)
        if a.output==LOCAL:
            write(LOCAL/'regions.json',dict(schema=SCHEMA,regions=sorted(f.parent.name for f in made_here() if read(f)['cells'])))
            # liste locale : le fichier suivi par Git reste vide dans le dépôt
            subprocess.run(['git','update-index','--skip-worktree','art/marseille/local/regions.json'],cwd=GAME,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL) if shutil.which('git') else None
        say(f'  {made} cellules jouables ; {(time.time()-t)/60:.0f} min écoulées, environ {(time.time()-t)/60/(n+1)*(len(left)-n-1):.0f} min restantes')
    if a.output==LOCAL:run(log,'v79_marseille_cadastre.py','--local','--cache',a.work/'cadastre',*([] if a.commune=='13055' else ['--communes',a.commune]))
if __name__=='__main__':main()
