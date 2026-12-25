"""Atelier and bestiary of the shared-universe bible (24 recipes R01–R24, 20 entities B01–B20).

Standalone script appended after every other v79 runtime. It runs synchronously, before the v37
saver loads on DOMContentLoaded, so the four bible components (M, E, B, C) join the native v29
physical inventory (``V29_DATA.items`` / ``V29_ITEMS`` / ``V29_ITEM_IDS``) that the validator checks.
Products are existing ids (v28 consumables, v29 items, v27 equipment/mods/chips, v30 wear, v45 fleet);
installations are the native v29 benches, v45 garages and two bible clinics of the real city;
encounters are native ``zone.robots`` / ``zone.animals`` entries that are never hostile by default.
One bounded record of the native save, ``state.flags.workshop79``. No storage key, no save domain."""
from build_v68 import replace_once

MODULES = ('workshop-runtime',)
SCRIPT_ID = 'soma-v79-workshop'
OWNERS = ('soma-v79-codex', 'soma-v79-bible')
ANCHORS = (
    'const V29_DATA=',
    'const V29_ITEM_IDS=new Set(',
    'function v29AddItem(',
    'function v29RemoveItem(',
    'function v29BenchForZone(',
    'function v29RenderWorkbench(',
    'function robotDialogue(',
    'function interact(',
    'function objectDialogue(',
    'function pedestrianPoint(',
    'const V45_UPGRADES=',
    'id="zoneTitle"',
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Atelier v79 déjà appliqué.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    if 'function nearest(' not in html:
        raise ValueError('Point d’accroche parent absent : function nearest(')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Atelier v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 workshop after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
