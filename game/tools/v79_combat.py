"""Combat rules of the v0.79 « 30 decisions » wave (decisions 1, 2, 3, 4 and 22).

Standalone script appended after the v79 arsenal: one first-person silhouette per bible weapon (wrapper of the
native ``weaponGeo``), four damage types (outgoing multiplier applied when the native ``v34ResolveHit`` returns
the target, incoming factor on the native ``v27Stats().damageTakenMult``), non-lethal neutralisation (halved
police heat of the shot, district reputation once per game day), bible prices rebalanced to the measured income
(``WEAPONS`` / ``V27_EQUIPMENT`` prices set synchronously before the v37 load, outfits through the arsenal API)
and three difficulty levels stored in the native ``state.settings``. One bounded record,
``state.flags.combat79``; no storage key, no save domain."""
from build_v68 import replace_once

MODULES = ('combat-runtime',)
SCRIPT_ID = 'soma-v79-combat'
OWNERS = ('soma-v79-factions', 'soma-v79-codex', 'soma-v79-bible', 'soma-v79-arsenal')
ANCHORS = (
    'const WEAPONS=[',
    'function weaponGeo(',
    'function v34ResolveHit(',
    'function v34ShootResolved(',
    'function shoot(',
    'function raisePoliceHeat(',
    'function policeStunPlayer(',
    'function v26DamagePlayer(',
    'window.__SOMA_V32_COMBAT_HOOKS__={',
    'function v27Stats(',
    'function v27RenderShop(',
    'function renderArsenal(',
    'function applySettings(',
    'id="options"><div class="panel">',
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Combat v79 déjà appliqué.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Combat v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 combat after the v79 arsenal')


def patch_viewer(html, scripts):
    return html
