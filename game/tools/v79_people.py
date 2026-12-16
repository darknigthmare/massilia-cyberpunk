"""Characters P01–P20 and the 36 NPC roles of the shared-universe bible (CHARACTERS_BIBLE lot 03,
DESIGN_CATALOGS §PNJ).

Standalone script appended after every other v79 runtime. At runtime it adds named actors to the
native ``zone.actors`` of real cells, proof points to ``zone.interactables``, wraps the native
``npcDialogue`` / ``objectDialogue`` owners, labels anonymous crowd actors with the bible roles and
registers the Codex pages « Personnages » and « PNJ » and a canon section. Services act on existing
owners only (state health/armor/tension/memory/debt/credits, v28 consumables, v42 cyberdeck, v45
fleet and route planner, native police, v54 cell entry, factions79 reputation). Its persistent state
is one record of the native save, ``state.flags.people79``. No storage key, no save domain; the v26
squad (Nara, Idris, Salomé) is not modified."""
from build_v68 import replace_once

MODULES = ('people-runtime',)
SCRIPT_ID = 'soma-v79-people'
OWNERS = ('soma-v79-factions', 'soma-v79-codex', 'soma-v79-bible')
ANCHORS = (
    'function npcDialogue(n){',
    'function objectDialogue(',
    'function showDialogue(',
    'function clearPoliceHeat(',
    'function safePosition(',
    'function v27Stats(',
    'function v28State(',
    'const V26_DATA=',
    '__SOMA_V45__={',
    '__SOMA_V54__={',
    'v42LastShot=',
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Personnages v79 déjà appliqués.')
    for anchor in ANCHORS:
        if anchor not in html:
            raise ValueError(f'Point d’accroche parent absent : {anchor}')
    for anchor in ANCHORS[:7]:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent ambigu : {anchor}')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Personnages v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 people after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
