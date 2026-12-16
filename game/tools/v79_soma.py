"""F5 scan of a NULL tract leading to a contract, F6 SÔMA somatic lease.

Standalone script after every parent runtime. It reuses the existing owners
(state.debt, state.flags, v20 CONTRACTS, v45 GPS, v32/v33 enemies, v70
perception) through their globals and adds no save domain.
"""
from build_v68 import replace_once

MODULES = ('soma-runtime',)
SCRIPT_ID = 'soma-v79-soma'
# Parent owners the runtime relies on; each must exist exactly once.
REQUIRED = (
    'function contractDeskDialogue(o){',
    'function submitUrbanContract(c){',
    'function v20ContractReceipt(c){',
    "const v20BasePopulate=populate;",
    'id="soma-v45-city"',
    'id="soma-v32-patch"',
    'id="soma-v33-patch"',
    'root.__SOMA_PERCEPTION70__=Object.freeze(',
    'id="debtText"',
    '<div class="modal" id="pause">',
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Bail somatique v79 déjà appliqué.')
    if html.count('id="soma-v78-edition"') != 1:
        raise ValueError('Parent v78 requis pour le bail somatique v79.')
    for anchor in REQUIRED:
        if html.count(anchor) != 1:
            raise ValueError(f'Propriétaire parent absent ou ambigu pour le bail v79 : {anchor}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module bail somatique v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 soma after every parent runtime')


def patch_viewer(html, scripts):
    return html
