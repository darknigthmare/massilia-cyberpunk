"""Visitable interiors, story entry points and the guided first hour (decisions 20, 26, 23 of the
30 decisions; URBAN_SIMULATION_SPEC lot 05 of the shared-universe bible).

Standalone script appended after every other v79 runtime. At load it registers six fictional
interior zones in the native ``WORLD.zones`` (v51 interior contract: ``v51Interior`` +
``v51ParentCellId``; the Revenant's room reuses the native ``v28-hideout`` type) and wraps four
native owners: the zone builder, the object and NPC dialogues, and the HUD refresh (objective
line). Doors and act entry points are interactables of real cells; services act on existing
owners only (health, tension, debt, credits, workshop79, arsenal79 wardrobe, arcade79, v45
routes, campaign25 / v45 / v51 / v52 story state read-only). Persistent state: one record of the
native save, ``state.flags.places79``. No storage key, no save domain.

Decision 18 (KŌSA support in Act IV) lives in ``act4-runtime.js`` / ``tools.v79_act4``."""
from build_v68 import replace_once

MODULES = ('places-runtime',)
SCRIPT_ID = 'soma-v79-places'
OWNERS = ('soma-v79-codex', 'soma-v79-cyberspace', 'soma-v79-landmarks', 'soma-v79-bible')
# Native owners the runtime wraps or calls; each must exist exactly once in the parent.
UNIQUE_ANCHORS = (
    'function buildZone(zone){',
    'function enterZone(id,viaCode=null,restoredPose=null){',
    'function objectDialogue(',
    'function npcDialogue(n){',
    'function showDialogue(',
    'function safePosition(',
    'function addSolid(',
    'function buildFloor(',
    'function v28Rest(',
    'function v29AtStash(',
    'id="trackedObjective"',
)
ANCHORS = UNIQUE_ANCHORS + (
    'function updateHUD(',
    'function v20UpdateTrackedObjective(',
    'v51Interior:true',
    'v51ParentCellId',
    "zone?.type==='v28-hideout'",
    '__SOMA_V45__={',
    '__SOMA_V54__={',
    'const V25_DATA=',
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Intérieurs v79 déjà appliqués.')
    for anchor in ANCHORS:
        if anchor not in html:
            raise ValueError(f'Point d’accroche parent absent : {anchor}')
    for anchor in UNIQUE_ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent ambigu : {anchor}')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Intérieurs v79 invalide.')
    for anchor in UNIQUE_ANCHORS:
        if anchor in runtime:
            raise ValueError(f'Le module reprend littéralement une ancre parente : {anchor}')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 places after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
