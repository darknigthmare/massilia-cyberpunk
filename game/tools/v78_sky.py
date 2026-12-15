"""Draw the campaign sky at the far plane, behind the existing world."""
from build_v68 import replace_once

MODULES = ('harbour-sky',)
MARKER = '/* Massilia 78: outdoor sky */'


def patch_html(html, scripts):
    source = scripts.get(MODULES[0])
    if not isinstance(source, str) or not source.strip() or '</script' in source.lower() or MARKER in html:
        raise ValueError('Module du ciel de campagne invalide ou dupliqué.')
    init = 'g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE);g.cullFace(g.BACK)}'
    end = 'window.__SOMA_PERF65__.uploadDynamic(this,dynamicGeo.v)}'
    html = replace_once(html, init, init[:-1] + ';this.sky78=this.createSky78()}\n' + MARKER + '\n' + source + '\n',
                        'initialisation WebGL du ciel')
    return replace_once(html, end, end + 'if(zone&&!zone.indoor)this.sky78(view,proj,weather,state.time);',
                        'ciel derrière les volumes extérieurs')
