"""Dedicated renderer of the real city cells: sky, volumetric clouds, weather, photometric light, shadows, distant
city and terrain, level of detail and per-cell GPU buffers.

Standalone scripts appended after the other v79 runtimes. ``renderer.draw`` / ``drawSigns``, ``drawFX`` and the v0.65
composite are wrapped on their instances and only answer inside real geographic cells; everywhere else, on a software
renderer, and on any failure, the native renderer draws. The only state is the chosen quality, ``state.flags.city79``;
no storage key, no save domain. Geometry comes from the cells, OSM records and IGN terrain already in the page."""
from build_v68 import replace_once

MODULES = ('city-sky', 'city-mesh', 'city-matter', 'city-water', 'city-spray', 'city-grass', 'city-models', 'city-moves', 'city-life', 'city-engine', 'meuble-runtime', 'city-runtime')
SCRIPT_IDS = tuple('soma-v79-' + name for name in MODULES)
OWNERS = ('soma-v65-performance-core', 'soma-v54-runtime', 'soma-v79-venue-runtime', 'soma-v79-world')
ANCHORS = ('renderer.drawSigns', 'function currentFovRadians(', 'function drawFX(', 'function currentWeather(',
           'v44RenderCamera=view', '<div class="modal" id="pause">')

# Un lieu très garni (abords du château d'If) dépassait le nombre d'arguments permis à un appel : il ne se construisait jamais.
SPREAD = ('v21FinishQualityDress(z,g);if(g.v.length){z.static.push(...g.v);', 'v21FinishQualityDress(z,g);if(g.v.length){for(const n of g.v)z.static.push(n);')


# Vues « capot » et « poursuite » : la v0.44 calculait bien la caméra mais la gardait dans sa portée, donc le rendu filmait depuis le siège.
# Elle est rendue lisible ; le capot est placé devant le pare-brise (il l'était derrière) et la poursuite se rapproche au lieu d'entrer dans un mur.
CAMERA = ("v44RenderCamera=view;return draw(view,...args)};",
          "if(v&&mode!=='cockpit'){const f=headingVec(v.heading),spec=vehicleSpec(v);if(mode==='poursuite'){let d=Math.max(6.2,spec.length*1.45);const from=spec.length*.5;"
          "let k=from;while(k<d&&!blocked(zone,v.x-f.x*k,v.z-f.z*k,.3))k+=.4;if(k<d){d=Math.max(from,k-.5);view.x=v.x-f.x*d;view.z=v.z-f.z*d}}else{view.x=v.x+f.x*spec.length*.3;view.z=v.z+f.z*spec.length*.3}}"
          "v44RenderCamera=window.v44RenderCamera=view;return draw(view,...args)};")


def patch_html(html, scripts):
    if any(f'id="{sid}"' in html for sid in SCRIPT_IDS):
        raise ValueError('Rendu de la ville v79 déjà appliqué.')
    for anchor in ANCHORS:
        if anchor not in html:
            raise ValueError('Point d’accroche parent absent : ' + anchor)
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError('Extension requise absente : ' + owner)
    html = replace_once(html, *SPREAD, 'v79 lieu très garni')
    html = replace_once(html, *CAMERA, 'v79 caméra de conduite')
    blocks = []
    for name, sid in zip(MODULES, SCRIPT_IDS):
        runtime = scripts.get(name)
        if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
            raise ValueError('Module de ville v79 invalide : ' + name)
        blocks.append(f'<script id="{sid}">\n{runtime}\n</script>')
    return replace_once(html, '</body>', '\n' + '\n'.join(blocks) + '\n</body>', 'v79 city renderer')


def patch_viewer(html, scripts):
    return html
