"""Mesurer les sources disponibles dans le centre préparé, sans modifier le jeu."""
import gzip
import json
from pathlib import Path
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


def coverage(pairs):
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


def report(root):
    manifest = verify_world(root)
    rows, cells, ign, heights, levels = coverage(tiles(root, manifest))
    print(f"Centre embarqué — {len(manifest['tiles'])} cellules, "
          f"{manifest['coverage']['areaOfCellsKm2']} km²")
    for label, (count, total) in rows.items():
        percent = f"{100 * count / total:.2f} %" if total else "non mesurable"
        print(f"{label} : {count}/{total} ({percent}), reste {total - count}")
    for ratio, cell_id, total, missing in priorities(cells, ign)[:3]:
        print(f"{cell_id} — IGN {total - len(missing)}/{total} ({ratio:.2%}), "
              f"à examiner {len(missing)}, exemple {min(missing)}")
        print(f"  Sans appariement IGN : {len(missing & heights)} avec balise height, "
              f"{len((missing - heights) & levels)} avec étages seuls, "
              f"{len(missing - heights - levels)} sans ces deux balises.")
    print("Ces taux mesurent la présence de sources. Ils ne certifient ni la "
          "géométrie rendue ni la couverture des 92 communes.")


if __name__ == "__main__":
    try:
        report(GAME / "data/v69/world")
    except (OSError, ValueError, KeyError) as error:
        sys.exit(f"Centre non vérifié ({error}). Relancer python3 lancer.py --prepare-only.")
