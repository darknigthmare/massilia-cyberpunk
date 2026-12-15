"""Canon places of the bible laid over chosen real buildings of the Marseille cells.

Standalone script after every parent runtime. It wraps, from outside, the terrain and
architecture building calls (``__SOMA_TERRAIN56__.building``, ``__SOMA_ARCH68__.render``)
to note the vertex range of each chosen building, masks that range in the cell's static
buffer (reversible), and draws a fictional volume on the same footprint from the renderer's
sign pass. Source records, colliders and navigation are not modified; the only stored value
is one boolean in the native ``state.settings``."""
from build_v68 import replace_once

MODULES = ('landmarks-runtime',)
SCRIPT_ID = 'soma-v79-landmarks'
ANCHORS = (
    'GLRenderer.prototype.drawSigns=function(',
    'window.__SOMA_TERRAIN56__=T;',
    'root.__SOMA_ARCH68__ = {render,',
    'return window.__SOMA_ARCH68__.render(z,g,rings,p,sourceId,index,partIndex,{',
    'return T.building(z,g,mesh,p,sourceId,',
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Lieux v79 déjà appliqués.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module lieux v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 landmarks after every parent runtime')


def patch_viewer(html, scripts):
    return html
