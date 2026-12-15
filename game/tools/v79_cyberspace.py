"""Real Marseille as the default world; the historical city becomes a cyberspace dive."""
from build_v68 import replace_once

MODULES = ('cyberspace-runtime',)
SCRIPT_ID = 'soma-v79-cyberspace'


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Cyberespace v79 déjà appliqué.')
    if html.count('id="soma-v54-runtime"') != 1 or html.count('id="continueGame"') != 1 or html.count('id="newGame"') != 1:
        raise ValueError('Entrée réelle v54 ou boutons de démarrage parents absents.')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module cyberespace v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 cyberspace after every parent runtime')


def patch_viewer(html, scripts):
    return html
