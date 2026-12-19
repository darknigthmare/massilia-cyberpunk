"""Memory pressure of the real city (decision 27): one measured hot spot, no parent edit.

A sampled allocation profile across four cell changes showed the v0.53 provenance check called from
every collision test, re-reading every feature of the cell record each time. The runtime memoises
that check per record object (same answer, guarded by the cheap fields of the record). The frozen
parents are untouched; the v0.53 API object is wrapped at run time like every other v79 hook."""
from build_v68 import replace_once

MODULES = ('perf-runtime',)
SCRIPT_ID = 'soma-v79-perf'
ANCHORS = ('global.__SOMA_V53_CORE__=api',)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Perf v79 déjà appliqué.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Perf v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 perf memo after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
