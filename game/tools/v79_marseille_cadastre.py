"""Parcelles du plan cadastral (DGFiP, format Etalab) rangées par cellule de 250 m : une couche à part, les cellules ne changent pas.

    python tools/v79_marseille_cadastre.py                      # cellules livrées -> art/marseille/cadastre
    python tools/v79_marseille_cadastre.py --local              # régions préparées ici -> art/marseille/local/cadastre

Chaque parcelle garde son identité (commune, préfixe, section, numéro), sa contenance déclarée et son contour, en décimètres dans le
repère de la cellule. Une parcelle à cheval figure dans chaque cellule touchée. Le plan cadastral n'est pas un bornage : ses limites
sont indicatives. Aucun mur ni obstacle n'en est déduit. Besoins : pyproj, shapely."""
import argparse, gzip, json, sys, urllib.request
from collections import defaultdict
from pathlib import Path

GAME = Path(__file__).resolve().parents[1]
ART = GAME / 'art/marseille'
SCHEMA = 'soma-v79/marseille-cadastre/1'
DATE = '2026-09-01'
URL = 'https://cadastre.data.gouv.fr/data/etalab-cadastre/%s/geojson/communes/%s/%s/cadastre-%s-parcelles.json.gz'
CITY = tuple('132%02d' % n for n in range(1, 17))


def origin():
    from tools import v79_marseille_commune as commune
    return commune.ORIGIN


def ring(points, cx, cy):
    """Contour en décimètres : premier point, puis écarts. Les points confondus et la fermeture sont omis."""
    flat = [(round((x - cx) * 10), round((cy - y) * 10)) for x, y in points]
    out = [p for i, p in enumerate(flat[:-1] if flat[0] == flat[-1] else flat) if not i or p != flat[i - 1]]
    if len(out) < 3:
        return None
    line, last = [], (0, 0)
    for p in out:
        line += [p[0] - last[0], p[1] - last[1]]
        last = p
    return line


def cut(parcels, cells, at):
    """parcels : [(propriétés, polygone Lambert-93)] ; cells : {(x, y): id}. Rend {id: [ligne]}."""
    from shapely.geometry import box
    out = defaultdict(list)
    for p, shape in parcels:
        w, s, e, n = shape.bounds
        for gx in range(round((w - at[0]) / 250), round((e - at[0]) / 250) + 1):
            for gy in range(round((at[1] - n) / 250), round((at[1] - s) / 250) + 1):
                cid = cells.get((gx, gy))
                if not cid:
                    continue
                cx, cy = at[0] + gx * 250, at[1] - gy * 250
                if shape.intersection(box(cx - 125, cy - 125, cx + 125, cy + 125)).area < .05:
                    continue
                for part in getattr(shape, 'geoms', [shape]):
                    rings = [ring(list(r.coords), cx, cy) for r in (part.exterior, *part.interiors)]
                    if rings[0]:
                        out[cid].append([p['commune'], p['prefixe'], p['section'], p['numero'], p.get('contenance') or 0, [r for r in rings if r]])
    return out


def shipped():
    rows = {}
    for f in (GAME / 'data/v69/world/tiles').glob('V52-MC-*.vector.json.gz'):
        rows[f.name.split('.')[0]] = None
    for name in json.loads((ART / 'regions.json').read_text())['regions']:
        for c in json.loads((ART / name / 'index.json').read_text())['cells']:
            rows[c['id']] = None
    return set(rows)


def local():
    rows = set()
    for name in json.loads((ART / 'local/regions.json').read_text())['regions']:
        rows |= {c['id'] for c in json.loads((ART / 'local' / name / 'index.json').read_text())['cells']}
    return rows - shipped()


def grid(cid):
    """V52-MC-W12-N03 -> (-12, -3) ; V52-MC-33 -> (0, 0)."""
    t = cid[7:]
    if '-' not in t:
        return int(t[1]) - 3, int(t[0]) - 3
    a, b = t.split('-')
    return int(a[1:]) * (-1 if a[0] == 'W' else 1), int(b[1:]) * (-1 if b[0] == 'N' else 1)


def read(code, cache, date):
    f = cache / f'{date}-{code}.json.gz'
    if not f.exists():
        q = urllib.request.Request(URL % (date, code[:2], code, code), headers={'User-Agent': 'geodata-client'})
        with urllib.request.urlopen(q, timeout=120) as r:
            data = r.read()
        json.loads(gzip.decompress(data))
        f.write_bytes(data)
    return json.loads(gzip.decompress(f.read_bytes()))['features']


def main():
    from pyproj import Transformer
    from shapely.geometry import shape
    from shapely.ops import transform
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--communes', nargs='+', default=list(CITY), help='codes INSEE ; les 16 arrondissements par défaut')
    a.add_argument('--local', action='store_true')
    a.add_argument('--cells', type=Path, help='index.json d’une région : seulement ses cellules')
    a.add_argument('--output', type=Path)
    a.add_argument('--cache', type=Path, default=GAME / '.commune/cadastre')
    a.add_argument('--date', default=DATE)
    a = a.parse_args()
    ids = {c['id'] for c in json.loads(a.cells.read_text())['cells']} if a.cells else local() if a.local else shipped()
    out = a.output or ART / ('local/cadastre' if a.local or a.cells else 'cadastre')
    a.cache.mkdir(parents=True, exist_ok=True)
    out.mkdir(parents=True, exist_ok=True)
    project = Transformer.from_crs(4326, 2154, always_xy=True).transform
    cells, at, found, seen = {grid(i): i for i in ids}, origin(), defaultdict(list), 0
    for code in a.communes:
        parcels = [(f['properties'], transform(project, shape(f['geometry']))) for f in read(code, a.cache, a.date)]
        seen += len(parcels)
        for cid, rows in cut(parcels, cells, at).items():
            found[cid] += rows
        print(code, len(parcels), 'parcelles', flush=True)
    before = json.loads((out / 'index.json').read_text()) if (out / 'index.json').exists() else {'cells': {}}
    for cid, rows in found.items():
        rows.sort(key=lambda r: r[:4])
        (out / (cid + '.json.gz')).write_bytes(gzip.compress(json.dumps(rows, separators=(',', ':')).encode(), 9, mtime=0))
    cover = {**(before['cells'] if a.local or a.cells else {}), **{cid: len(rows) for cid, rows in found.items()}}
    (out / 'index.json').write_text(json.dumps(dict(schema=SCHEMA, date=a.date, source='DGFiP — Plan cadastral informatisé, format Etalab', license='Licence Ouverte 2.0',
                                                   note='limites indicatives : le plan cadastral n’est pas un bornage', cells=dict(sorted(cover.items()))), ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    print(len(found), 'cellules sur', len(ids), sum(map(len, found.values())), 'lignes', round(sum(f.stat().st_size for f in out.glob('*.gz')) / 1e6, 2), 'Mo')


if __name__ == '__main__':
    sys.path.insert(0, str(GAME))
    main()
