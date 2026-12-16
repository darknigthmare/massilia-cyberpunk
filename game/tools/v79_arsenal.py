"""Catalogues of the shared-universe bible (weapons, vehicles, manufacturers, outfits, dynamic events).

Standalone script appended after every other v79 runtime. It runs synchronously, before the v37
saver loads on DOMContentLoaded, so the native normalisers and validator see the added entries:
21 converted weapons pushed to ``WEAPONS``, 9 v27 equipment items (6 protections, 3 support devices)
in ``V27_DATA.equipment`` / the armory stock, the 10 manufacturers in ``VEHICLE_BRANDS`` and 15
pilotable bible models in ``VEHICLE_MODELS``. Wardrobe and event rewards live in one record of the
native save, ``state.flags.arsenal79``; dynamic events are ephemeral. No storage key, no save domain."""
from build_v68 import replace_once

MODULES = ('arsenal-runtime',)
SCRIPT_ID = 'soma-v79-arsenal'
OWNERS = ('soma-v79-factions', 'soma-v79-codex', 'soma-v79-billboards', 'soma-v79-bible', 'soma-v79-netrun',
          'soma-v79-arcade')
ANCHORS = (
    'const WEAPONS=[',
    'const WEATHER=[',
    'const VEHICLE_BRANDS={',
    'const VEHICLE_MODELS={',
    'const V27_DATA=',
    'V27_EQUIPMENT_IDS=new Set(',
    'function v27Price(',
    'function v27RequireShop(',
    'function v27Equip(',
    'function v27RenderShop(',
    'function v27Stats(',
    'function objectDialogue(',
    'window.__SOMA_V30__={',
    'id="zoneTitle"',
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Arsenal v79 déjà appliqué.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Arsenal v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 arsenal after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
