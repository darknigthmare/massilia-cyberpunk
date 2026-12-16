"""Contre-pub program of the v42 cyberdeck (F4) and v42 machine hacks reporting (F8); adds no state."""
from build_v68 import replace_once

MODULES = ('netrun-runtime',)
SCRIPT_ID = 'soma-v79-netrun'


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Netrun v79 déjà appliqué.')
    if html.count('id="soma-v42-recovery"') != 1 or html.count('__SOMA_V42__={') != 1:
        raise ValueError('Cyberdeck v42 parent absent.')
    if 'debitEnergy:v42DeckDebit' not in html or 'data-v70-hacks' not in html:
        raise ValueError('Débit du cyberdeck v42 ou panneau Cortex v70 absent.')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module netrun v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 netrun after every parent runtime')


def patch_viewer(html, scripts):
    return html
