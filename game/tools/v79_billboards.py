"""F1: illustrated posters and ads on the existing 3D poster kiosks, plus fictional decor overlays.

Standalone script after every parent runtime. It wraps the live renderer's sign pass
(``renderer.drawSigns``) from outside; no collider, navigation or save state is added."""
from build_v68 import replace_once

MODULES = ('billboards-runtime',)
SCRIPT_ID = 'soma-v79-billboards'


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Panneaux v79 déjà appliqués.')
    if html.count('GLRenderer.prototype.drawSigns=function(') != 1 or html.count('function narrativeKiosk(') != 1:
        raise ValueError('Passe d’enseignes ou kiosques narratifs parents absents.')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module panneaux v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 billboards after every parent runtime')


def patch_viewer(html, scripts):
    return html
