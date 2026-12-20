"""Install regional survey metadata. Load the local streams only on demand."""
import hashlib
import json
from pathlib import Path

from build_v68 import replace_once

MODULES = ('rade-region', 'rade-terrain')
SCRIPT = 'soma-v78-rade-region'
DATA = Path(__file__).resolve().parents[1] / 'data/v78'


def metadata():
    region = json.loads((DATA / 'rade-region.json').read_bytes())
    if (region['schema'] != 1 or region['crs'] != 'EPSG:2154' or
            len({p['code'] for p in region['anchors']}) != 92 or
            region['width'] * region['height'] * 4 != region['grid']['rawBytes']):
        raise ValueError('Métadonnées régionales invalides.')
    heights = json.loads((DATA / 'escale-heights.json').read_bytes())
    if (heights['sourceBuildingsSha256'] != region['buildings']['sha256'] or
            heights['rawBytes'] != 2 * region['stats']['buildings']):
        raise ValueError('Index des hauteurs incompatible avec les emprises.')
    region['heights'] = heights
    for layer in ('grid', 'roads', 'buildings', 'heights'):
        rec = region[layer]
        name = 'escale-heights.bin' if layer == 'heights' else f'rade-{layer}.bin'
        path = DATA / name
        if (rec['file'] != name or path.stat().st_size != rec['bytes'] or
                hashlib.sha256(path.read_bytes()).hexdigest() != rec['sha256']):
            raise ValueError('Couche régionale corrompue ' + name)
    return json.dumps(region, ensure_ascii=False, separators=(',', ':'), allow_nan=False).replace('<', '\\u003c')


def patch_html(html, scripts):
    if f'id="{SCRIPT}"' in html or any(not scripts.get(k) or '</script' in scripts[k].lower() for k in MODULES):
        raise ValueError('Module régional manquant ou dupliqué.')
    ui = replace_once(scripts[MODULES[0]], '@REGION@', metadata(), 'emprise régionale')
    source = replace_once(ui, '// @TERRAIN@', scripts[MODULES[1]], 'relief')
    anchor = '<head>\n<meta charset="utf-8">'
    if anchor not in html:
        anchor = '<head>'
    return replace_once(html, anchor, f'{anchor}\n<script id="{SCRIPT}">\n{source}\n</script>', 'survol régional')


patch_viewer = patch_html
