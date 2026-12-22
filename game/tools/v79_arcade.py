"""Passage Hikari arcade cabinets: shared rhythm engine, playable cabinets and window.__SOMA_ARCADE79__.

Standalone scripts (rhythm, games, eight game families of batch 13, runtime) are appended before </body>, after every parent runtime and before the
Hikari district extension that consumes the API. Records live in state.flags['arcade79.records']
(native v37 serializer); no storage key, no persistence domain, no parent script is rewritten.
"""
from build_v68 import replace_once

FAMILIES = ('arcade-rail', 'arcade-retro', 'arcade-prize', 'arcade-cards2', 'arcade-table', 'arcade-sport', 'arcade-sim', 'arcade-leisure', 'arcade-gacha')
MODULES = ('arcade-rhythm', 'arcade-games', *FAMILIES, 'arcade-fx', 'arcade-runtime')
SCRIPT_IDS = ('soma-v79-arcade-rhythm', 'soma-v79-arcade-games', *(f'soma-v79-{name}' for name in FAMILIES), 'soma-v79-arcade-fx', 'soma-v79-arcade')
# The native pause owner and the save restore that the runtime wraps at run time.
ANCHORS = ('<div class="modal" id="pause">', 'function openModal(', 'function closeModals(',
           'function restoreContinuity(', 'id="soma-v54-runtime"')
CONSUMER_ID = 'id="soma-v79-hikari"'


def patch_html(html, scripts):
    if any(f'id="{sid}"' in html for sid in SCRIPT_IDS):
        raise ValueError('Arcade v79 déjà appliquée.')
    if CONSUMER_ID in html:
        raise ValueError('L’arcade v79 doit précéder l’extension Hikari qui consomme son API.')
    for anchor in ANCHORS:
        if anchor not in html:
            raise ValueError('Ancre parente absente pour l’arcade v79 : ' + anchor)
    blocks = []
    for name, sid in zip(MODULES, SCRIPT_IDS):
        runtime = scripts.get(name)
        if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
            raise ValueError('Module arcade v79 invalide : ' + name)
        blocks.append(f'<script id="{sid}">\n{runtime}\n</script>')
    return replace_once(html, '</body>', '\n' + '\n'.join(blocks) + '\n</body>',
                        'v79 arcade after every parent runtime')


def patch_viewer(html, scripts):
    return html
