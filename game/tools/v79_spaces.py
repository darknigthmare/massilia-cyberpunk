"""Added places of the game bible: deep cyberspace (N01–N12), sixteen megastructures, six homes.

Standalone scripts appended after the places and venue runtimes, whose renderer draws them. Doors sit in real cells;
what is behind them is fiction and says so. Persistent state stays in ``state.flags`` (``spaces79``, ``deep79``,
``mega79``, ``home79``…): no storage key, no save domain. English text lives next to the French source in each module and
is registered by ``spaces-i18n``, which the language extension appends last."""
from build_v68 import replace_once

MODULES = ('spaces-runtime', 'spaces-kit', 'deep-core', 'deep-rooms', 'deep-runtime',
           'mega-data', 'mega-rooms', 'mega-runtime', 'home-runtime',
           'base-runtime', 'play-core', 'play-runtime', 'work-data', 'work-runtime', 'civic-runtime', 'score-runtime', 'move-runtime',
           'street-runtime', 'outdoor-runtime', 'hud-runtime', 'voice-runtime', 'bench-runtime',
           'air-runtime', 'kit-runtime', 'folk-runtime', 'ride-runtime', 'net-runtime', 'chrome-runtime', 'tech-runtime', 'skin-runtime', 'speed-runtime', 'rally-runtime', 'guest-runtime', 'recall-runtime', 'glow-runtime', 'ease-runtime')
SCRIPT_IDS = tuple('soma-v79-' + name for name in MODULES)
OWNERS = ('soma-v79-places', 'soma-v79-venue-engine', 'soma-v79-venue-runtime')
ANCHORS = ('function buildFloor(', 'function safePosition(', "zone?.type==='v28-hideout'", '<div class="modal" id="pause">')


def patch_html(html, scripts):
    if any(f'id="{sid}"' in html for sid in SCRIPT_IDS):
        raise ValueError('Lieux ajoutés v79 déjà appliqués.')
    for anchor in ANCHORS:
        if anchor not in html:
            raise ValueError('Point d’accroche parent absent : ' + anchor)
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError('Extension v79 requise absente : ' + owner)
    blocks = []
    for name, sid in zip(MODULES, SCRIPT_IDS):
        runtime = scripts.get(name)
        if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
            raise ValueError('Module de lieu v79 invalide : ' + name)
        blocks.append(f'<script id="{sid}">\n{runtime}\n</script>')
    return replace_once(html, '</body>', '\n' + '\n'.join(blocks) + '\n</body>', 'v79 added places after the venues')


def patch_viewer(html, scripts):
    return html
