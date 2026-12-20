"""Use the same pinned AMP boundaries and settlement evidence in both views."""
import json
from pathlib import Path

from build_v68 import replace_once
from tools import build_metropole_viewer as viewer
from tools.metropole.bootstrap import load_territory_reference

MODULES = ('rade-atlas',)
SCRIPT = 'soma-v78-rade-atlas'
TERRITORY = Path(__file__).resolve().parents[1] / 'data/v69/territory.json'


def _check(territory):
    # Recheck the public EPCI receipt, the administrative union and the 92
    # official codes. Codes, not department prefixes or place names, are keys.
    official, _, boundary = load_territory_reference(TERRITORY)
    names = {row['code']: row['nom'] for row in official['communes']}
    rows = territory['communes']
    if (not boundary or territory['source'] != official['boundary']['source'] or
            len(rows) != len(names) or {c['code']: c['name'] for c in rows} != names or
            any(not c.get('anchorWGS84') or not c.get('geometry') for c in rows)):
        raise ValueError('Les limites, localités et codes de la métropole doivent correspondre.')


def _install(html, scripts, payload=''):
    source = scripts.get(MODULES[0])
    if not isinstance(source, str) or not source.strip() or '</script' in source.lower():
        raise ValueError('Module de l’atlas invalide.')
    # Register the keyboard guard before the older game shortcuts. The map
    # itself is constructed on demand, after each page has mounted its UI.
    anchor = '<head>\n<meta charset="utf-8">'
    if anchor not in html:
        anchor = '<head>'
    return replace_once(html, anchor, f'{anchor}\n{payload}<script id="{SCRIPT}">\n{source}\n</script>',
                        'atlas administratif métropolitain')


def patch_html(html, scripts):
    if f'id="{SCRIPT}"' in html or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('La campagne doit contenir un parent unique pour l’atlas.')
    territory = viewer.metadata(html)['territory']
    _check(territory)
    payload = json.dumps(territory, separators=(',', ':'), ensure_ascii=False, allow_nan=False).replace('<', '\\u003c')
    return _install(html, scripts, '<script id="rade-data78" type="application/json">'+payload+'</script>\n')


def patch_viewer(html, scripts):
    if f'id="{SCRIPT}"' in html or html.count('id="map-dialog"') != 1:
        raise ValueError('Carte du survol absente ou déjà enrichie.')
    _check(json.loads(viewer.script(html, 'soma-viewer-data', json_only=True))['territory'])
    return _install(html, scripts)
