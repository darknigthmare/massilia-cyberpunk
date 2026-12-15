"""Civilian street models inside the existing terrain and visibility wrappers."""
from build_v68 import replace_once

MODULES = ('street-render',)
SCRIPT = 'soma-v78-street-render'
API = 'window.__SOMA_STREET78__'


def patch_html(html, scripts):
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module de rue v78 invalide.')
    if f'id="{SCRIPT}"' in html or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('Campagne v77 requise avant intégration des modèles de rue.')

    def patch(source, target, label):
        nonlocal html
        html = replace_once(html, source, target, 'rue v78 : ' + label)

    anchor = '<script>const V20_DATA='
    patch(anchor, f'<script id="{SCRIPT}">\n{runtime}\n</script>\n' + anchor, 'module')
    # The ordinary pedestrian replaces both the stock torso and v22 arms.
    # Resident props and the subsequent named-character layers stay in place.
    patch('actorGeo=function(g,n){v22BaseActorGeo(g,n);',
          'actorGeo=function(g,n){const dressed78=' + API +
          '.pedestrian(g,n,camera,state);if(!dressed78)v22BaseActorGeo(g,n);',
          'passants')
    patch('arm(-1,swing);arm(1,-swing);',
          'if(!dressed78){arm(-1,swing);arm(1,-swing);}', 'bras articulés')
    # v22 supplies planar direction objects while Geo.obox reads 3D axes.
    patch('g.obox(center,r,up,f,.16,.74,.18,coat);',
          'g.obox(center,[r.x,0,r.z],up,[f.x,0,f.z],.16,.74,.18,coat);',
          'axes des manches à distance')
    for width in ('.52', '.34', '.58'):
        centre = '[n.x,1.78,n.z]' if width == '.58' else 'c'
        patch(f'g.obox({centre},r,up,f,{width}', f'g.obox({centre},[r.x,0,r.z],up,[f.x,0,f.z],{width}',
              'axes des accessoires ' + width)
    entry = 'function vehicleGeo(g,v,lodOverride=null){'
    patch(entry, entry + 'if(' + API + '.car(g,v,vehicleSpec(v),camera,state,lodOverride))return;',
          'voitures civiles')
    return html


def patch_viewer(html, scripts):
    return html
