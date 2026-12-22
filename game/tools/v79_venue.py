"""Dedicated renderer, set dressing, guests and spatial sound of the two fictional arcade venues
(the arcade hall and the capture floor of ``v79_places``).

Standalone scripts appended after the places runtime. ``renderer.draw`` / ``drawSigns`` are wrapped on the
instance and only answer inside those two interiors; everywhere else, and on any failure, the native renderer
draws. Models are read from ``art/models`` (listed with their digests in ``art/models/manifest.json``). The only
state is the chosen quality, ``state.flags.venue79``; no storage key, no save domain."""
from build_v68 import replace_once

MODULES = ('venue-engine', 'venue-rooms', 'venue-look', 'venue-wear', 'venue-runtime')
SCRIPT_IDS = tuple('soma-v79-' + name for name in MODULES)
OWNERS = ('soma-v79-places', 'soma-v79-arcade')
ANCHORS = ('renderer.drawSigns', 'function currentFovRadians(', '<div class="modal" id="pause">')


def patch_html(html, scripts):
    if any(f'id="{sid}"' in html for sid in SCRIPT_IDS):
        raise ValueError('Salles d’arcade v79 déjà appliquées.')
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
            raise ValueError('Module de salle v79 invalide : ' + name)
        blocks.append(f'<script id="{sid}">\n{runtime}\n</script>')
    return replace_once(html, '</body>', '\n' + '\n'.join(blocks) + '\n</body>', 'v79 venues after the places runtime')


def patch_viewer(html, scripts):
    return html
