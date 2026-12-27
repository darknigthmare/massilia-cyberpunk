"""Range des régions préparées en archives à publier à part du jeu, et tient la liste que lit v79_marseille_install.py.

    python tools/v79_marseille_publish.py --set commune --title "…" --regions DOSSIER --cadastre DOSSIER --output DOSSIER --tag ÉTIQUETTE

Les régions vides (pleine mer) sont omises. Le contenu est déjà compressé : l'archive ne fait que ranger. Ne publie rien elle-même."""
import argparse, hashlib, json, sys, zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from v79_marseille_install import LIST, read, safe  # noqa: E402

LICENSE = '© contributeurs OpenStreetMap (ODbL 1.0) ; IGN RGE ALTI, LiDAR HD, BD ORTHO, BD TOPO et DGFiP plan cadastral (Licence Ouverte 2.0)'
STAMP = (2026, 1, 1, 0, 0, 0)


def bins(sizes, most):
    """Régions dans l'ordre, une archive nouvelle quand la précédente est pleine."""
    out, room = [[]], most
    for name, size in sizes:
        if out[-1] and size > room:
            out.append([])
            room = most
        out[-1].append(name)
        room -= size
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for k in ('--set', '--title', '--tag'):
        p.add_argument(k, required=True)
    for k in ('--regions', '--cadastre', '--output'):
        p.add_argument(k, required=True, type=Path)
    p.add_argument('--most', type=int, default=160_000_000)
    a = p.parse_args()
    a.output.mkdir(parents=True, exist_ok=True)
    index = {d.name: read(d / 'index.json') for d in sorted(a.regions.iterdir()) if (d / 'index.json').exists() and d.name != 'cadastre'}
    index = {k: v for k, v in index.items() if v['cells']}
    plan, rows, total, seen = read(a.cadastre / 'index.json'), [], 0, set()
    groups = bins([(k, sum(f.stat().st_size for f in (a.regions / k).iterdir())) for k in index], a.most)
    for n, group in enumerate(groups, 1):
        out = a.output / f'massilia-{a.set}-{n:02}.zip'
        with zipfile.ZipFile(out, 'w', zipfile.ZIP_STORED) as z:
            def put(name, data):
                if not safe(name):
                    raise SystemExit('Fichier inattendu : ' + name)
                z.writestr(zipfile.ZipInfo(name, STAMP), data)
            land = {}
            for k in group:
                for f in sorted((a.regions / k).iterdir()):
                    put(f'{k}/{f.name}', f.read_bytes())
                for c in index[k]['cells']:
                    if c['id'] in seen:
                        raise SystemExit('Cellule en double : ' + c['id'])
                    seen.add(c['id'])
                    if c['id'] in plan['cells']:
                        land[c['id']] = plan['cells'][c['id']]
                        put(f"cadastre/{c['id']}.json.gz", (a.cadastre / (c['id'] + '.json.gz')).read_bytes())
            put('cadastre/index.json', json.dumps({**plan, 'cells': land}, ensure_ascii=False, separators=(',', ':')))
        rows.append(dict(name=out.name, bytes=out.stat().st_size, sha256=hashlib.sha256(out.read_bytes()).hexdigest()))
        total += rows[-1]['bytes']
        print(out.name, len(group), 'régions', round(rows[-1]['bytes'] / 1e6), 'Mo', flush=True)
    packs = read(LIST, dict(schema='soma-v79/marseille-packs/1', license=LICENSE, url='', sets={}))
    packs['url'] = f'https://github.com/darknigthmare/massilia-cyberpunk/releases/download/{a.tag}/'
    packs['sets'][a.set] = dict(title=a.title, cells=len(seen), km2=round(len(seen) / 16, 1), archives=rows)
    LIST.write_text(json.dumps(packs, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(len(seen), 'cellules', round(total / 1e6), 'Mo')


if __name__ == '__main__':
    main()
