"""Mesurer les sources disponibles dans le centre préparé, sans modifier le jeu."""
import argparse
import gzip
import json
from pathlib import Path
import subprocess
import sys

GAME = Path(__file__).resolve().parents[1] / "game"
sys.path.insert(0, str(GAME))
from tools.metropole.bootstrap import verify_world


def tiles(root, manifest):
    for tile in manifest["tiles"]:
        pair = []
        for layer in ("vector", "surfaces"):
            with gzip.open(root / tile[layer]["path"]) as stream:
                data = json.load(stream)
            if data["cellId"] != tile["cellId"]:
                raise ValueError(f"Cellule incohérente pour {layer}")
            pair.append(data)
        yield pair


def coverage(pairs, areas=None, cell_areas=None):
    buildings, ign, roof, roads, widths = set(), set(), set(), set(), set()
    cells, levels, heights = {}, set(), set()
    for vector, surfaces in pairs:
        local = cells.setdefault(vector["cellId"], set())
        for feature in vector["featureCollection"]["features"]:
            props = feature["properties"]
            if props.get("soma:layer") == "buildings":
                key = props["canonical_id"]
                buildings.add(key)
                local.add(key)
                if areas is not None or cell_areas is not None:
                    # A clipped fragment contributes its own area exactly once.
                    area = sum(mesh['areaM2'] for mesh in props['soma:mesh53'])
                    if areas is not None:
                        areas[key] = areas.get(key, 0) + area
                    if cell_areas is not None:
                        local_area = cell_areas.setdefault(vector['cellId'], {})
                        local_area[key] = local_area.get(key, 0) + area
                if props.get("building:levels"):
                    levels.add(key)
                if props.get("height"):
                    heights.add(key)
                if props.get("roof:shape"):
                    roof.add(key)
        for key, row in surfaces["buildings"].items():
            if (row.get("heightSource") == "ign-bdtopo-height"
                    and row.get("decision") == "accepted-conservative-match"
                    and row.get("heightKind") == "eaves"):
                ign.add(key)
        for key, row in surfaces["roadMetadata"].items():
            roads.add(key)
            if row["widthSource"] == "osm-width" and not row["invalidWidth"]:
                widths.add(key)
    if not ign <= buildings:
        raise ValueError("Appariement IGN hors inventaire des bâtiments")
    rows = {
        "Objets bâtis avec hauteur à l’égout appariée IGN": (len(ign), len(buildings)),
        "Objets bâtis avec balise OSM roof:shape": (len(roof), len(buildings)),
        "Voies du registre routier avec largeur OSM valide": (len(widths), len(roads)),
    }
    return rows, cells, ign, heights, levels


def priorities(cells, ign):
    """Classer les cellules incomplètes, puis départager par identifiant."""
    ranked = []
    for cell_id, objects in cells.items():
        missing = objects - ign
        if missing:
            ranked.append((1 - len(missing) / len(objects), cell_id, len(objects), missing))
    return sorted(ranked, key=lambda row: (-row[0], row[1]))


def resolve_commit(ref):
    """Pin the three tables to one immutable tree, even if a branch moves."""
    return subprocess.check_output(
        ['git', 'rev-parse', '--verify', '--end-of-options', ref + '^{commit}'],
        cwd=GAME.parent, text=True, stderr=subprocess.PIPE).strip()


def viewer_sources(ign, cells, manifest, commit=None):
    def read(name):
        path = f'src/v78/{name}-data.js'
        if commit is None:
            module = (GAME / path).read_text(encoding='utf-8')
        else:
            module = subprocess.check_output(
                ['git', 'cat-file', 'blob', f'{commit}:game/{path}'], cwd=GAME.parent,
                encoding='utf-8', stderr=subprocess.PIPE)
        return json.loads(module.partition('=')[2].strip().removesuffix(';'))

    direct, lidar, hints = read('centre-eaves'), read('centre-lidar'), read('rome-partial')
    if (direct['pbf'] != manifest['source']['sha256'] or lidar['pbf'] != direct['pbf']
            or hints['pbf'] != direct['pbf'] or hints['sourceSHA256'] != lidar['sourcesSHA256']
            or direct['worldSHA256'] != manifest['manifestContentSHA256']
            or lidar['eavesProof'] != direct['proofSHA256']):
        raise ValueError('Tables du survol incompatibles avec le centre')
    buildings = set().union(*cells.values())
    eaves = set(direct['eaves'])
    split = {lidar['volumes']['id']}
    roofs = set(lidar['roofs']) | set(lidar['annexes'])
    # Earlier revisions stored only single-median roofs and the Rome step.
    if 'wings' in lidar:
        pair = lidar['wings']
        parts = pair['parts']
        if (pair['id'] in roofs or len(parts) != 2 or
                {k for k, rows in cells.items() if pair['id'] in rows} != {'V52-MC-E05-S01'} or
                any(a[3] < max(100, .9*a[4]) or a[5] > 20 for a in (p['sample'] for p in parts)) or
                parts[0]['sample'][0] - parts[1]['sample'][0] < 40):
            raise ValueError('Estimation des deux volumes du Camas incomplète')
        roofs.add(pair['id'])
    shelters = set(lidar['shelters'])
    partial = set(hints['partial'])
    step = hints['step']
    if (step['id'] in roofs or len(step['surfaces']) != 2 or
            min(s['coverage'] for s in step['surfaces']) < 85 or
            sum(b['within30cm'] for b in step['bands']) < .9*step['buildingPoints'] or
            set(step['tiles']) != {k for k, rows in cells.items() if step['id'] in rows}):
        raise ValueError('Toiture à deux niveaux sans preuve complète')
    stepped = {step['id']}
    roofs.update(stepped)
    if any(row['coverageEligible'] is not False for row in hints['partial'].values()):
        raise ValueError('Une observation partielle a été incluse dans la couverture')
    sources = [ign, eaves, split, roofs, shelters, partial]
    combined = set().union(*sources)
    if not combined <= buildings or len(combined) != sum(map(len, sources)):
        raise ValueError('Origine de hauteur ambiguë ou absente de l’inventaire')
    registered, slopes = set(direct['registration']), set(lidar['profiles'])
    gables = set(lidar['gables'])
    if not registered <= eaves or slopes & gables or not (slopes | gables) <= set(lidar['roofs']):
        raise ValueError('Recalage ou pente ambiguë ou sans source de hauteur')
    return eaves | split, roofs, shelters, registered, slopes, gables, partial, stepped


def progress(label, previous, current, previous_size, size):
    """Use each version’s own denominator. Count replacements even at net zero."""
    change = 100*(len(current)/size-len(previous)/previous_size) if previous_size and size else None
    digits = 4 if change and abs(change) < .005 else 2

    def rate(keys, count):
        return f'{len(keys)}/{count} ({len(keys)/count:.{digits}%})' if count else 'non mesurable'

    delta = f'{change:+.{digits}f} pt' if change is not None else 'écart non mesurable'
    return (f'{label} — {rate(previous, previous_size)} → {rate(current, size)}, {delta}, '
            f'+{len(current-previous)} / −{len(previous-current)} objets')


def area_progress(previous, current, areas):
    """Compare clipped footprints on one fixed inventory, including losses."""
    total = sum(areas.values())
    if not total:
        return 'Surface non mesurable'
    before = sum(value for key, value in areas.items() if key in previous)
    after = sum(value for key, value in areas.items() if key in current)
    return (f'Surface couverte {before/total:.3%} → {after/total:.3%} '
            f'({after-before:+.2f} m²), reste {total-after:.2f} m²')


def area_priority(missing, areas):
    """Return the largest local fragment, including partial observations."""
    if not missing:
        return None
    key = min(missing, key=lambda k: (-areas[k], k))
    return key, areas[key], sum(areas[k] for k in sorted(missing))


def report(root, compare=None):
    commit = resolve_commit(compare) if compare is not None else None
    manifest = verify_world(root)
    areas, cell_areas = {}, {}
    rows, cells, ign, heights, levels = coverage(tiles(root, manifest), areas, cell_areas)
    added, roofs, shelters, registered, slopes, gables, partial, stepped = viewer_sources(ign, cells, manifest)
    total = len(set().union(*cells.values()))
    matched = ign | added
    current = matched | roofs
    if commit:
        old, old_roofs, _, _, old_slopes, old_gables, old_partial, old_step = viewer_sources(
            ign, cells, manifest, commit)
        previous = ign | old | old_roofs
        print(f'Comparaison avec {commit} · tables du survol sur le même inventaire')
        print(progress('Hauteurs du centre', previous, current, total, total))
        print('  ' + area_progress(previous, current, areas))
        print(progress('Pentes parmi les toits LiDAR', old_slopes | old_gables | old_step,
                       slopes | gables | stepped, len(old_roofs), len(roofs)))
        print(f'Indices partiels hors couverture — {len(old_partial)} → {len(partial)}')
        for _, name, size, _ in priorities(cells, current)[:3]:
            print(progress(name, previous & cells[name], current & cells[name], size, size))
            print('  ' + area_progress(previous, current, cell_areas[name]))
    print(f"Centre embarqué — {len(manifest['tiles'])} cellules, "
          f"{manifest['coverage']['areaOfCellsKm2']} km²")
    print(f"Égouts v0.69 — {len(ign)}/{total} ({len(ign)/total:.2%}), "
          f"survol v0.78 +{len(added)} dont un objet à six volumes")
    rows['Objets bâtis avec hauteur à l’égout appariée IGN'] = len(matched), total
    rows['Égout ou estimation par points LiDAR de classe bâtiment'] = len(current), total
    for label, (count, size) in rows.items():
        percent = f"{100 * count / size:.2f} %" if size else "non mesurable"
        print(f"{label} : {count}/{size} ({percent}), reste {size - count}")
    total_area = sum(areas.values())
    for title, sources in [('Égouts v0.69', ign), ('Égouts actuels', matched),
                           ('Égout ou toiture LiDAR', current)]:
        area = sum(areas[key] for key in sources)
        print(f"{title} — {area:.2f}/{total_area:.2f} m² cumulés ({area/total_area:.2%})")
    print(f"{len(roofs)} estimations LiDAR, hors {len(shelters)} abris à attribution incertaine "
          f"et {len(partial)} extrapolations partielles.")
    print(f"{len(registered)} égouts après recalage local.")
    shared = sum(sum(key in objects for objects in cells.values()) > 1 for key in gables)
    print(f"Toits estimés par LiDAR avec pente — {len(slopes | gables | stepped)}/{len(roofs)} "
          f"({len(slopes | gables | stepped)/len(roofs):.2%})")
    print(f"  {len(slopes)} à un pan, {len(gables)} à deux pans dont {shared} sur plusieurs cellules, "
          f"{len(stepped)} à deux niveaux.")
    for title, available in [('Égout IGN', matched), ('Égout ou toiture LiDAR', current)]:
        print(title)
        for ratio, cell_id, size, missing in priorities(cells, available)[:3]:
            print(f"  {cell_id} — {size-len(missing)}/{size} ({ratio:.2%}), "
                  f"reste {len(missing)}, exemple {min(missing)}")
            area = cell_areas[cell_id]
            covered = sum(value for key, value in area.items() if key in available)
            print(f"    Surface couverte {covered:.2f}/{sum(area.values()):.2f} m² "
                  f"({covered/sum(area.values()):.2%}), {len(cells[cell_id] & matched)} égouts IGN, "
                  f"{len(cells[cell_id] & roofs)} estimations LiDAR.")
            if available is current:
                key, largest, rest = area_priority(missing, area)
                share = f' ({largest/rest:.2%})' if rest else ''
                hint = ' · indice partiel' if key in partial else ''
                print(f'    Plus grande emprise restante {key}{hint} — '
                      f'{largest:.2f} sur {rest:.2f} m² cumulés{share}')
            local = cells[cell_id]
            print(f"    Toits LiDAR à un pan {len(local & slopes)}, à deux pans {len(local & gables)}, "
                  f"à deux niveaux {len(local & stepped)}, extrapolations hors couverture {len(local & partial)}.")
            print(f"    {len(missing & heights)} avec balise height, "
                  f"{len((missing-heights) & levels)} avec étages seuls, "
                  f"{len(missing-heights-levels)} sans ces deux balises.")
    print("Ces taux mesurent la présence de sources. Ils ne certifient ni la "
          "géométrie rendue ni la couverture des 92 communes.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--compare', metavar='REV', help='comparer les tables v78 à une révision Git locale')
    args = parser.parse_args()
    try:
        report(GAME / "data/v69/world", args.compare)
    except subprocess.CalledProcessError:
        sys.exit("Comparaison impossible. Vérifier la révision locale et ses trois tables du survol v78.")
    except FileNotFoundError as error:
        if error.filename == 'git':
            sys.exit("Git est nécessaire pour --compare. Le rapport simple reste disponible sans Git.")
        sys.exit(f"Fichier absent ({error}). Relancer python3 lancer.py --prepare-only.")
    except (OSError, ValueError, KeyError) as error:
        sys.exit(f"Centre non vérifié ({error}). Relancer python3 lancer.py --prepare-only.")
