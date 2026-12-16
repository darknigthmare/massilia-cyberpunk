"""Game bible in play: canon/guide Codex pages, accessibility options, detection line, mission sheets.

Standalone script after every parent runtime and after the v79 Codex; settings stay in state.settings."""
from build_v68 import replace_once

MODULES = ('bible-runtime',)
SCRIPT_ID = 'soma-v79-bible'


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Bible v79 déjà appliquée.')
    if html.count('id="soma-v78-edition"') != 1:
        raise ValueError('Parent v78 requis pour la bible v79.')
    if html.count('id="soma-v79-codex"') != 1:
        raise ValueError('Codex v79 requis avant la bible v79.')
    if html.count('<div class="modal" id="options">') != 1 or html.count('<div class="modal" id="pause">') != 1:
        raise ValueError('Menus Options ou Pause parents absents.')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module bible v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 bible after the v79 codex')


def patch_viewer(html, scripts):
    return html
