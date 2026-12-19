"""Bonds with the twenty bible characters (decisions 9, 10, 11 and 29 of 19 December 2026).

Two standalone scripts appended after the people runtime: ``bonds-scenes`` (scene texts, data only)
then ``bonds-runtime``. At runtime the latter adds one companion actor to the native ``zone.actors`` of
real cells (moved with the native collision test, never fighting), wraps the native ``npcDialogue``,
``v27Stats`` and ``vehicleSpec`` owners for the companion's dialogue and passive bonus, registers
choices and presence with ``__SOMA_PEOPLE79__`` (friendship, loyalty and optional romance scenes,
permanent departures), a Codex page « Liens », a canon section and one checkbox in the native options
panel (``state.settings.adultContent``, off by default). Its persistent state is one record of the
native save, ``state.flags.bonds79``. No storage key, no save domain; ``people79`` keeps its schema and
the v26 squad (Nara, Idris, Salomé) is not modified. Text only: no image is added."""
from build_v68 import replace_once

MODULES = ('bonds-scenes', 'bonds-runtime')
SCRIPT_IDS = ('soma-v79-bonds-scenes', 'soma-v79-bonds')
OWNERS = ('soma-v79-people', 'soma-v79-factions', 'soma-v79-codex', 'soma-v79-bible')
ANCHORS = (
    'function npcDialogue(n){',
    'function showDialogue(',
    'function v27Stats(',
    'function vehicleSpec(v){',
    'function applySettings(){',
    'id="options"><div class="panel">',
    'const V26_DATA=',
    'v42LastShot=',
)
PEOPLE_API = ('setPresence:', 'addChoices:', 'card:id=>')


def patch_html(html, scripts):
    for script_id in SCRIPT_IDS:
        if f'id="{script_id}"' in html:
            raise ValueError('Liens v79 déjà appliqués.')
    for anchor in ANCHORS:
        if anchor not in html:
            raise ValueError(f'Point d’accroche parent absent : {anchor}')
    for anchor in ANCHORS[:6]:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent ambigu : {anchor}')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    for name in PEOPLE_API:
        if name not in html:
            raise ValueError(f'API Personnages v79 requise absente : {name}')
    blocks = []
    for script_id, module in zip(SCRIPT_IDS, MODULES):
        runtime = scripts.get(module)
        if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
            raise ValueError(f'Module Liens v79 invalide : {module}')
        blocks.append(f'\n<script id="{script_id}">\n{runtime}\n</script>')
    return replace_once(html, '</body>', ''.join(blocks) + '\n</body>', 'v79 bonds after the people runtime')


def patch_viewer(html, scripts):
    return html
