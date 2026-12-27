"""Marseille mesurée (v0.79, lot 25) — assemble les cellules jouables hors du centre.

Entrées : sorties de `metropole/import_tiles.py`, `metropole/surface_tiles.py` et `v69/terrain_tiles.py` sur la même
grille. Une cellule n'est retenue que si son relief est complet et si elle porte au moins une voie praticable.
Usage : python v79_marseille_pack.py --vectors DIR --surfaces DIR --terrain DIR --output game/art/marseille/autour
"""
import argparse,gzip,hashlib,json,shutil
from pathlib import Path
GAME=Path(__file__).resolve().parents[1]
def load(f):return json.loads(gzip.open(f).read())
def main():
    p=argparse.ArgumentParser()
    for k in ('vectors','surfaces','terrain','output'):p.add_argument('--'+k,type=Path,required=True)
    p.add_argument('--surveys',type=Path,help='sortie de v79_marseille_build.py pour la même grille');p.add_argument('--table',type=Path)
    p.add_argument('--grid',type=int,nargs=4,help='x0 x1 y0 y1 : cellules retenues ; le relief déborde de --margin');p.add_argument('--margin',type=int,default=9);p.add_argument('--known',type=Path,nargs='*',default=[],help='index.json des régions déjà faites')
    p.add_argument('--only',type=Path,help='JSON : liste des cellules voulues');p.add_argument('--paths',action='store_true',help='un sentier, un quai ou une plage suffit')
    a=p.parse_args();rows={};box=None;a.output.mkdir(parents=True,exist_ok=True)
    if a.surveys:
        for l in filter(None,json.loads(a.table.read_text())['rows'].split('\n')):k=l.split(',')[0];rows[k.replace('w','osm/way/').replace('r','osm/relation/') if k[0] in 'wr' and k[1:].isdigit() else k]=l
        box=json.loads((a.surveys/'manifest.json').read_text())['overview'];shutil.copy(a.surveys/'ensemble.webp',a.output)
    old={f.name.split('.')[0] for f in (GAME/'data/v69/world/tiles').glob('*.vector.json.gz')};cells=[];left={'relief incomplet':0,'sans voie':0}
    for f in a.known:old|={c['id'] for c in json.loads(f.read_text())['cells']}
    only=set(json.loads(a.only.read_text())) if a.only else None;inside=lambda t,m=0:not a.grid or a.grid[0]-m<=t['gridX']<=a.grid[1]+m and a.grid[2]-m<=t['gridY']<=a.grid[3]+m
    ways=('primary','secondary','tertiary','residential','unclassified','living_street','service','pedestrian','trunk')+(('footway','path','track','steps','cycleway') if a.paths else ())
    find=lambda root:{f.name.split('.')[0]:f for f in root.rglob('*.json.gz') if f.name.startswith('V52-')}
    sur,ter=find(a.surfaces),find(a.terrain)
    for t in json.loads((a.vectors/'manifest.json').read_text())['tiles']:
        i=t['cellId']
        if i in old or not inside(t) or only is not None and i not in only:continue
        g=load(ter[i]) if i in ter else None
        if not g or g['stats']['noData']:left['relief incomplet']+=1;continue
        v=load(a.vectors/t['vector']['path']);names=[f['properties'] for f in v['featureCollection']['features'] if f['properties'].get('highway')]
        if not any(q['highway'] in ways for q in names):left['sans voie']+=1;continue
        s=load(sur[i]);ids={f['properties'].get('canonical_id') or f.get('id') for f in v['featureCollection']['features'] if f['properties'].get('soma:layer')=='buildings'};lines='\n'.join(rows[k] for k in sorted(ids&rows.keys()));survey=bool(a.surveys) and (a.surveys/f'{i}.m79').exists()
        if survey:
            for e in ('m79','webp'):shutil.copy(a.surveys/f'{i}.{e}',a.output)
        data=gzip.compress(json.dumps(dict(vector=v,terrain=g,surfaces=s['cell'],roadMetadata=s['roadMetadata'],heights=lines),ensure_ascii=False,separators=(',',':')).encode(),9,mtime=0)
        (a.output/f'{i}.json.gz').write_bytes(data);title=next((q['name'] for q in names if q.get('name')),None)
        cells.append(dict(id=i,gridX=t['gridX'],gridY=t['gridY'],boundsL93=t['boundsL93'],title=title or i,bytes=len(data),survey=survey,sha256=hashlib.sha256(data).hexdigest()))
    if not cells:   # pleine mer, falaise sans sentier : bloc vide noté, la suite de la commune continue
        (a.output/'index.json').write_text(json.dumps(dict(schema='soma-v79/marseille-around/1',left=left,cells=[]),ensure_ascii=False,separators=(',',':'))+'\n');print('bloc sans cellule jouable',left);return
    # relief 5 m d'un seul tenant pour le lointain : décimètres, différences le long des lignes
    import numpy as np
    g0=[t for t in json.loads((a.vectors/'manifest.json').read_text())['tiles'] if inside(t,a.margin)];xs=[t['gridX'] for t in g0];ys=[t['gridY'] for t in g0];x0,y0=min(xs),min(ys);n=(max(xs)-x0+1)*50+1;m=(max(ys)-y0+1)*50+1;H=np.zeros((m,n));K=np.zeros((m,n),bool)
    import base64
    for t in g0:
        if t['cellId'] not in ter:continue
        q=load(ter[t['cellId']]);h=json.loads(q['gridHeader']);raw=base64.b64decode(q['dataBase64']);A=np.frombuffer(raw,'<f4',h['cols']*h['rows']).reshape(h['rows'],h['cols']);ok=np.frombuffer(base64.b64decode(q['maskBase64']),'u1').reshape(A.shape)>0
        A,ok=A[1:-1,1:-1],ok[1:-1,1:-1];assert A.shape==(51,51);r,c=(t['gridY']-y0)*50,(t['gridX']-x0)*50;d=K[r:r+51,c:c+51]&ok;assert not d.any() or abs(H[r:r+51,c:c+51]-A)[d].max()<.03;H[r:r+51,c:c+51][ok]=A[ok];K[r:r+51,c:c+51]|=ok
    v=np.round(H*10).astype('<i2');(a.output/'relief.json.gz').write_bytes(gzip.compress(json.dumps(dict(schema='soma-v79/marseille-relief/1',units='dm',verticalDatum='NGF-IGN69',step=5,cols=n,rows=m,gridX=x0,gridY=y0,missing=int((~K).sum()),delta=base64.b64encode(np.diff(v,axis=1,prepend=np.zeros((m,1),'<i2')).astype('<i2').tobytes()).decode()),separators=(',',':')).encode(),9,mtime=0));print('relief',n,m,(a.output/'relief.json.gz').stat().st_size,int((~K).sum()))
    src=load(a.vectors/'tiles'/f'{cells[0]["id"]}.json.gz')['sourceReceipt']
    (a.output/'index.json').write_text(json.dumps(dict(schema='soma-v79/marseille-around/1',source=dict(sha256=src['sha256'],license=src['license'],attribution=src['attribution']),terrain='IGN — RGE ALTI 5 m, D013, édition 2022-12-16 (Licence Ouverte 2.0)',certified=False,overview=box,relief=dict(gridX=x0,gridY=y0,cols=n,rows=m,step=5),left=left,cells=cells),ensure_ascii=False,separators=(',',':'))+'\n');print(len(cells),left,sum(c['bytes'] for c in cells))
if __name__=='__main__':main()
