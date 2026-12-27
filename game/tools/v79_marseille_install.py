#!/usr/bin/env python3
"""Toute la commune de Marseille et ses voisines, déjà préparées : téléchargement séparé du jeu (v0.79, lot 31).

    python game/tools/v79_marseille_install.py               ce qui existe, ce qui est installé, combien ça pèse
    python game/tools/v79_marseille_install.py commune       toute la commune (reprend où il s'est arrêté)
    python game/tools/v79_marseille_install.py voisines      les communes voisines où l'on va à pied
    python game/tools/v79_marseille_install.py --retirer     enlève ce que cet outil a installé

Une archive déjà posée à la racine du jeu, à côté d'INSTALLER_COMMUNE.cmd, est utilisée sans téléchargement. Rien n'est téléchargé sans nom d'ensemble. Chaque archive est vérifiée (taille et SHA-256 inscrits dans le dépôt) avant d'être ouverte.
Tout va dans art/marseille/local, que Git ignore. Les régions préparées par v79_marseille_commune.py ne sont pas touchées.
Données : © contributeurs OpenStreetMap (ODbL 1.0) ; IGN et DGFiP (Licence Ouverte 2.0). Python seul suffit."""
import argparse, hashlib, json, re, shutil, urllib.error, urllib.request, zipfile
from pathlib import Path

GAME = Path(__file__).resolve().parents[1]
LOCAL = GAME / 'art/marseille/local'
LIST = GAME / 'data/v79/marseille-packs.json'
NAME = re.compile(r'[\w+-]+/[\w-]+\.(?:json|json\.gz|webp|m79)', re.ASCII)
REGIONS = 'soma-v79/marseille-regions/1'


def read(path, otherwise=None):
    return json.loads(path.read_text(encoding='utf-8')) if path.exists() else otherwise


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix('.part')
    part.write_text(json.dumps(value, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8')
    part.replace(path)


def safe(name):
    """Un chemin d'archive : relatif, sans remontée, d'un type attendu."""
    return bool(NAME.fullmatch(name))


def check(path, entry):
    h = hashlib.sha256()
    with path.open('rb') as f:
        while b := f.read(1 << 20):
            h.update(b)
    return path.stat().st_size == entry['bytes'] and h.hexdigest() == entry['sha256']


def download(url, path, entry):
    part = path.with_suffix('.part')
    try:
        reply = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'geodata-client'}), timeout=120)
    except urllib.error.HTTPError as e:
        raise SystemExit(f'{path.name} : pas en ligne pour le moment (réponse {e.code}). Si vous avez l’archive, posez-la à la racine du jeu et relancez.')
    except OSError as e:
        raise SystemExit(f'{path.name} : pas de connexion ({e}). Relancer la même commande reprend ici.')
    with reply as r, part.open('wb') as f:
        done = 0
        while b := r.read(1 << 20):
            done += len(b)
            if done > entry['bytes']:
                break
            f.write(b)
            print(f'\r  {done / 1e6:.0f} / {entry["bytes"] / 1e6:.0f} Mo', end='', flush=True)
    print()
    if not check(part, entry):
        part.unlink()
        raise SystemExit(f'{path.name} : taille ou empreinte inattendue, archive jetée. Relancer la même commande.')
    part.replace(path)


def unpack(archive, local):
    """Pose les régions d'une archive. Une région déjà là, faite sur cette machine, reste maîtresse."""
    with zipfile.ZipFile(archive) as z:
        names = z.namelist()
        bad = [n for n in names if not safe(n)]
        if bad:
            raise SystemExit(f'Archive refusée, chemin inattendu : {bad[0]}')
        regions = sorted({n.split('/')[0] for n in names} - {'cadastre'})
        fresh = [r for r in regions if not (local / r / 'index.json').exists()]
        for n in names:
            top = n.split('/')[0]
            if n == 'cadastre/index.json' or top != 'cadastre' and (top not in fresh or n.endswith('/index.json')):
                continue
            out = local / n
            out.parent.mkdir(parents=True, exist_ok=True)
            with z.open(n) as a, out.open('wb') as b:
                shutil.copyfileobj(a, b)
        if 'cadastre/index.json' in names:
            new, old = json.loads(z.read('cadastre/index.json')), read(local / 'cadastre/index.json', {'cells': {}})
            write(local / 'cadastre/index.json', {**new, 'cells': dict(sorted({**old['cells'], **new['cells']}.items()))})
        for r in fresh:     # en dernier : une région sans index n'existe pas pour le jeu
            write(local / r / 'index.json', json.loads(z.read(r + '/index.json')))
    return fresh


def listing(local):
    write(local / 'regions.json', dict(schema=REGIONS, regions=sorted(f.parent.name for f in local.glob('*/index.json') if f.parent.name != 'cadastre' and read(f)['cells'])))
    # le fichier suivi par Git reste vide dans le dépôt
    if shutil.which('git') and local == LOCAL:
        import subprocess
        subprocess.run(['git', 'update-index', '--skip-worktree', 'art/marseille/local/regions.json'], cwd=GAME, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('ensemble', nargs='?')
    p.add_argument('--depuis', type=Path, help='dossier qui contient déjà les archives')
    p.add_argument('--retirer', action='store_true')
    a = p.parse_args()
    packs, state = read(LIST), LOCAL / 'installe.json'
    done = read(state, {'archives': {}})
    if a.retirer:
        cells = set()
        for r in sorted({r for v in done['archives'].values() for r in v}):
            if (LOCAL / r / 'index.json').exists():
                cells |= {c['id'] for c in read(LOCAL / r / 'index.json')['cells']}
                shutil.rmtree(LOCAL / r)
        plan = read(LOCAL / 'cadastre/index.json')
        if plan:
            for c in cells & set(plan['cells']):
                (LOCAL / 'cadastre' / (c + '.json.gz')).unlink(missing_ok=True)
                del plan['cells'][c]
            write(LOCAL / 'cadastre/index.json', plan)
        state.unlink(missing_ok=True)
        listing(LOCAL)
        print(len(cells), 'cellules retirées.')
        return
    if a.ensemble not in packs['sets']:
        for k, s in packs['sets'].items():
            n = sum(x['name'] in done['archives'] for x in s['archives'])
            print(f"{k:10} {s['title']} : {s['cells']} cellules jouables, {s['km2']} km², {sum(x['bytes'] for x in s['archives']) / 1e6:.0f} Mo en {len(s['archives'])} archives ({n} installées)")
        if a.ensemble:
            raise SystemExit(f'Ensemble inconnu : {a.ensemble}')
        return
    todo = [x for x in packs['sets'][a.ensemble]['archives'] if x['name'] not in done['archives']]
    need = sum(x['bytes'] for x in todo) + max([x['bytes'] for x in todo], default=0)
    LOCAL.mkdir(parents=True, exist_ok=True)
    if shutil.disk_usage(LOCAL).free < need * 1.05:
        raise SystemExit(f'Il faut {need / 1e9:.1f} Go libres.')
    for i, x in enumerate(todo):
        print(f"{i + 1}/{len(todo)} {x['name']}", flush=True)
        f = given = (a.depuis or GAME.parent) / x['name']
        if not (f.exists() and check(f, x)):
            if a.depuis:
                raise SystemExit(f'{f} absent ou différent de l’empreinte attendue.')
            f = LOCAL / x['name']
            if not (f.exists() and check(f, x)):
                download(packs['url'] + x['name'], f, x)
        done['archives'][x['name']] = unpack(f, LOCAL)
        write(state, done)
        listing(LOCAL)
        if f != given:
            f.unlink()
    print('Installé. Au prochain démarrage du jeu, ces rues se chargent en marchant.')


if __name__ == '__main__':
    main()
