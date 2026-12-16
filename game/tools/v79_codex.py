"""Faction codex and illustrated loading screen; reads existing reputation, adds no state."""
from build_v68 import replace_once

MODULES = ('codex-runtime',)
SCRIPT_ID = 'soma-v79-codex'


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Codex v79 déjà appliqué.')
    if html.count('id="soma-v78-edition"') != 1:
        raise ValueError('Parent v78 requis pour le codex v79.')
    if html.count('id="v62-loading"') != 1 or html.count('<div class="modal" id="pause">') != 1:
        raise ValueError('Écran de chargement ou menu Pause parent absent.')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module codex v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 codex after every parent runtime')


def patch_viewer(html, scripts):
    return html
