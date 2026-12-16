"""Corporate operations O01–O24 of the shared-universe bible (lot 05) as secondary operations.

Standalone script appended after every other v79 runtime. It registers, synchronously (before the
v37 saver loads on DOMContentLoaded), 24 native v20 contracts ``ops79-oNN`` whose steps are real
cells of the 168-cell campaign, hides them from the native desks and step population (their native
``contractPoint`` markers are placed by the runtime at the right cell), wraps ``objectDialogue`` for
its own points, hooks the v27 price owner (per-sector economic indices) and adds a Codex page.
Persistent state: one record of the native save, ``state.flags.operations79``; reputation through
``__SOMA_FACTIONS79__``; credits, debt, tension, health and memory through their native owners.
No storage key, no save domain; the seven canonical steps and five endings are untouched."""
from build_v68 import replace_once

MODULES = ('operations-runtime',)
SCRIPT_ID = 'soma-v79-operations'
OWNERS = ('soma-v79-factions', 'soma-v79-codex', 'soma-v79-bible')
ANCHORS = (
    'const CONTRACTS=',
    'function contractDeskDialogue(',
    'function populate(',
    'function objectDialogue(',
    'advanceContract=function',
    'renderContracts=function',
    'function v20ContractReceipt(',
    'function v20UpdateTrackedObjective(',
    'function v20FindFreeInteractionPoint(',
    'function showDialogue(',
    'function v27Price(',
    'function v27ShopContext(',
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Opérations v79 déjà appliquées.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Opérations v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 operations after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
