"""Faction standing over state.reputation and new-continuity origin in state.flags; adds no save domain."""
from build_v68 import replace_once

MODULES = ('factions-runtime',)
SCRIPT_ID = 'soma-v79-factions'
# Existing global owners the runtime wraps (it never edits their scripts).
OWNERS = ('function v27Price(', 'function v27RequireShop(', 'function v27RenderShop(',
          'function addMessageToken(', 'window.__SOMA_V34_SAVE__=publicAPI')


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Factions v79 déjà appliquées.')
    if html.count('id="newGame"') != 1 or html.count('id="resetGame"') != 1 \
            or html.count('<div class="modal" id="pause">') != 1:
        raise ValueError('Boutons de démarrage ou menu Pause parents absents.')
    missing = [name for name in OWNERS if name not in html]
    if missing:
        raise ValueError('Propriétaires parents absents pour les factions v79 : ' + ', '.join(missing))
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module factions v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 factions after every parent runtime')


def patch_viewer(html, scripts):
    return html
