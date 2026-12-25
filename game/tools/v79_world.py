"""Living real city of the v0.79 decisions 13, 14, 16, 17 and 21 (objective beacons, sector banner,
corporate squads, faction influence, guards and aquatic bestiary).

Standalone script appended after every other v79 runtime. It draws non-colliding light columns and
simple aquatic shapes from the renderer's sign pass (one reused GL buffer), adds squads and guards
as native ``zone.robots`` sentinels (never police or dispatch units), hooks the v27 price owner with
a cap shared with the economic indices of the operations, and reads the public APIs of the
operations, people, Hikari, arsenal, billboards and workshop runtimes. Persistent state: one bounded
record of the native save, ``state.flags.world79``. No storage key, no save domain, no collider."""
from build_v68 import replace_once

MODULES = ('world-runtime',)
SCRIPT_ID = 'soma-v79-world'
OWNERS = ('soma-v79-factions', 'soma-v79-codex', 'soma-v79-billboards', 'soma-v79-bible', 'soma-v79-arsenal',
          'soma-v79-operations', 'soma-v79-workshop')
ANCHORS = (
    'GLRenderer.prototype.drawSigns=function(',
    'function robotDialogue(',
    'function objectDialogue(',
    'function pedestrianPoint(',
    'function lineBlocked(',
    'function raisePoliceHeat(',
    'function policeLevelFromHeat(',
    'function v27Price(',
    'function v27ShopContext(',
    'function showDialogue(',
)
PRESENT = ('function nearest(', 'function blocked(')


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Monde v79 déjà appliqué.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    for anchor in PRESENT:
        if anchor not in html:
            raise ValueError(f'Point d’accroche parent absent : {anchor}')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Monde v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 world after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
