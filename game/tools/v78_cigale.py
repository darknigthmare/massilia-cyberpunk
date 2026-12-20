"""Install the same articulated roadster in the campaign and title screen."""
from base64 import b64encode
from pathlib import Path
import hashlib
import json
import math

from tools import v78_rade_region as region

from build_v68 import replace_once

ESCALE = ('escale-world', 'escale-physics', 'escale-delivery', 'escale-walkers',
          'escale-lights', 'escale-turns', 'escale-traffic', 'escale-mobility', 'escale-patrol', 'escale-people', 'escale-scenery', 'escale-chart',
          'escale-beacons', 'escale-proximity', 'escale-voices', 'escale-altitude', 'escale-survey', 'escale-relay', 'escale-render', 'escale-audio', 'escale-runtime')
MODULES = ESCALE + ('rade-road', 'rade-marine', 'rade-arsenal', 'rade-moto', 'rade-models') + tuple('cigale-' + name for name in (
    'mesh', 'bike', 'wheels', 'rider', 'jacket', 'head', 'pose', 'render', 'studio', 'runtime'))
BACKGROUND = Path(__file__).resolve().parents[1] / 'data/v78/cigale-dusk.webp'
SCRIPT = 'soma-v78-cigale'
API = 'window.__SOMA_CIGALE78__'
INPUT_GATE = """<script id="escale-input78">
for(const type of ['keydown','keyup'])window.addEventListener(type,event=>{
  window.MassiliaEscale78?.capture(event);
},true);
</script>"""


def runtime(scripts):
    parts = []
    for key in MODULES:
        source = scripts.get(key)
        if not isinstance(source, str) or not source.strip() or '</script' in source.lower():
            raise ValueError('Module Cigale invalide ' + key)
        parts.append(source)
    route_data = (region.DATA / 'escale-routes.json').read_bytes()
    routes = json.loads(route_data)
    turns = json.loads((region.DATA / 'escale-turns.json').read_bytes())
    network = json.loads((region.DATA / 'rade-region.json').read_bytes())
    if (turns['source']['routesSha256'] != hashlib.sha256(route_data).hexdigest() or
            turns['source']['roadsSha256'] != network['roads']['sha256'] or
            len(turns['towns']) != 16 or set(turns['towns']) - set(routes)):
        raise ValueError('Embranchements et voirie incompatibles.')
    for code, candidates in turns['towns'].items():
        route = routes[code]
        distance = sum(math.dist(a, b) for a, b in zip(route['points'], route['points'][1:]))
        for candidate in candidates:
            points = candidate['points']
            if (not 0 < candidate['at'] <= distance + .001 or
                    not all(type(candidate[k]) is int and candidate[k] > 0 for k in ('node', 'way')) or
                    candidate['way'] == route['way'] or not isinstance(candidate['name'], str) or
                    len(points) < 2 or any(len(p) != 2 or not all(map(math.isfinite, p)) for p in points) or
                    sum(math.dist(a, b) for a, b in zip(points, points[1:])) > 60.001):
                raise ValueError('Embranchement invalide ' + code)
        route['turns'] = candidates
    terrain = json.loads((region.DATA / 'escale-altitude.json').read_bytes())
    if (terrain['source']['routesSha256'] != hashlib.sha256(route_data).hexdigest() or
            set(terrain['towns']) != set(routes)):
        raise ValueError('Profils IGN et parcours incompatibles.')
    for code, route in routes.items():
        samples = terrain['towns'][code]
        distance = sum(math.dist(a, b) for a, b in zip(route['points'], route['points'][1:]))
        if (len(samples) < 2 or samples[0][0] != 0 or abs(samples[-1][0] - distance) > .001 or
                any(not math.isfinite(d) or (h is not None and not math.isfinite(h)) for d, h in samples) or
                any(not 0 < b[0] - a[0] <= 5.001 for a, b in zip(samples, samples[1:]))):
            raise ValueError('Profil IGN invalide ' + code)
        route['altitude'] = samples
    street_data = (region.DATA / 'escale-streets.json').read_bytes()
    street = json.loads(street_data)
    survey = json.loads((region.DATA / 'escale-survey.json').read_bytes())
    nearby = json.loads((region.DATA / 'escale-nearby.json').read_bytes())
    names = json.loads((region.DATA / 'escale-toponymy.json').read_bytes())
    if (names['source']['routesSha256'] != hashlib.sha256(route_data).hexdigest() or
            not names['towns'] or set(names['towns']) - set(routes) or
            set(names['source']['urls']) != set(names['towns'])):
        raise ValueError('Toponymie IGN et tracés incompatibles.')
    for collection in (survey, nearby):
        if (collection['source']['routesSha256'] != hashlib.sha256(route_data).hexdigest() or
                collection['source']['streetsSha256'] != hashlib.sha256(street_data).hexdigest()):
            raise ValueError('Les balises et les rues ne correspondent pas.')
    extra = survey['source'].get('extraPlaces', {})
    if set(survey['towns']) != set(routes) or (set(nearby['towns']) | set(extra)) - set(routes):
        raise ValueError('Communes des balises invalides.')
    if (set(street['towns']) != set(routes) or
            street['source']['routesSha256'] != hashlib.sha256(route_data).hexdigest()):
        raise ValueError('Les rues et les parcours ne correspondent pas.')
    for code, row in street['towns'].items():
        if (row['half'] not in (2.4, 3.2, 3.8, 4.6) or type(row['oneway']) is not bool or
                not all(isinstance(row[k], list) for k in ('objects', 'places'))):
            raise ValueError('Rue invalide ' + code)
        signal_ids = {str(node[3]) for node in row['objects'] if node[0] == 'signal'}
        if (not row['places'] or set(row['signals']) != signal_ids or
                any(len(tag) != 2 or type(tag[0]) is not bool or type(tag[1]) is not int or
                    tag[1] not in (-1, 0, 1) for tag in row['signals'].values())):
            raise ValueError('Repères ou feux invalides ' + code)
        for key in ('half', 'oneway', 'objects', 'places', 'signals'):
            routes[code][key] = row[key]
        for name, x, z, node, lon, lat in extra.get(code, []):
            if (not name or type(node) is not int or node <= 0 or
                    not all(map(math.isfinite, (x, z, lon, lat))) or
                    any(p[3] == node for p in row['places'])):
                raise ValueError('Nœud de reconnaissance invalide ' + code)
            row['places'].append([name, x, z, node])
        spec = survey['towns'][code]
        target = next((p for p in row['places'] if p[3] == spec['node']), None)
        path = spec['points']
        if (target is None or len(path) < 2 or path[0] != routes[code]['points'][-1] or
                any(len(p) != 2 or not all(map(math.isfinite, p)) for p in path) or
                any(math.dist(a, b) < .01 for a, b in zip(path, path[1:])) or
                math.dist(target[1:3], path[-1]) > 10 or
                abs(math.dist(target[1:3], path[-1]) - spec['gap']) > .011):
            raise ValueError('Balise invalide ' + code)
        routes[code]['survey'] = spec
        # The OSM way and node namespaces overlap. Use signed menu IDs.
        ids = {p[3] for p in row['places']}
        for name, x, z, osm_id, kind, category in nearby['towns'].get(code, []):
            key = -osm_id if kind == 'way' else osm_id
            if (not name or kind not in ('node', 'way') or osm_id <= 0 or key in ids or
                    not all(map(math.isfinite, (x, z)))):
                raise ValueError('Repère invalide ' + code)
            ids.add(key)
            routes[code]['places'].append([name, x, z, key])
        # Keep IGN's alphanumeric CLEABS identifiers separate from OSM IDs.
        for name, x, z, key, status in names['towns'].get(code, []):
            if (not name or not isinstance(key, str) or not key or key in ids or
                    status not in ('Validé', 'Collecté') or not all(map(math.isfinite, (x, z)))):
                raise ValueError('Toponyme invalide ' + code)
            ids.add(key)
            # Report a former operator without altering the source spelling
            # or implying that its building has been demolished.
            label = name + ' (repère historique)' if key in names.get('historical', {}) else name
            routes[code]['places'].append([label, x, z, key, status])
    meta = region.metadata()
    if set(routes) != {a['code'] for a in json.loads(meta)['anchors']}:
        raise ValueError('Parcours métropolitains incomplets.')
    data = json.dumps(routes, ensure_ascii=False, separators=(',', ':'), allow_nan=False).replace('<', '\\u003c')
    parts[ESCALE.index('escale-runtime')] = replace_once(
        replace_once(parts[ESCALE.index('escale-runtime')], '@ESCALE_ROUTES@', data, 'parcours'),
        '@ESCALE_META@', meta, 'géographie')
    raw = BACKGROUND.read_bytes()
    if raw[:4] != b'RIFF' or raw[8:12] != b'WEBP' or len(raw) > 1024 * 1024:
        raise ValueError('Panorama du port invalide.')
    part = replace_once('\n'.join(parts), '@CIGALE_DUSK@',
                        'data:image/webp;base64,' + b64encode(raw).decode('ascii'), 'panorama du port')
    return "(function(){\n'use strict';\n" + part + '\n})();'


def patch_html(html, scripts):
    if f'id="{SCRIPT}"' in html or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('La Cigale nécessite une campagne unique.')

    def patch(target, replacement, label):
        nonlocal html
        html = replace_once(html, target, replacement, 'Cigale · ' + label)

    # Capture before the inherited campaign hotkeys, even inside the pause atlas.
    patch('<head>', '<head>' + INPUT_GATE, 'isolation des commandes')
    anchor = '<script>const V20_DATA='
    patch(anchor, f'<script id="{SCRIPT}">\n{runtime(scripts)}\n</script>\n' + anchor, 'module')
    start = 'function vehicleGeo(g,v,lodOverride=null){'
    patch(start, start + 'if(' + API + '.queue(g,v,lodOverride))return;', 'sélection de la moto')
    sky = 'if(zone&&!zone.indoor)this.sky78(view,proj,weather,state.time);'
    patch(sky, sky + API + '.draw(this,dynamicGeo,vp,eye,weather);', 'rendu du véhicule')
    move = 'beforeX=v.x,beforeZ=v.z,ok=base(v,adjusted,dt,playerControlled);'
    patch(move, move + "if(playerControlled||v.ai)" + API +
          '.advance(v,dt,v.x-beforeX,v.z-beforeZ);', 'articulations')
    # The legacy v44 headlight is an opaque box. Feed the light to the
    # actual surface shader instead, including when the cockpit hides the rig.
    lamp = ('if(v&&v.v44Headlights&&V44.settings.headlights){const f=headingVec(v.heading),r=rightVec(v.heading),spec=vehicleSpec(v),col=[.75,.9,1];for(const side of[-1,1]){const x=v.x+r.x*spec.width*.27+f.x*spec.length*.52,z=v.z+r.z*spec.width*.27+f.z*spec.length*.52;window.__SOMA_TERRAIN56__?.vehicleObject(g,v,()=>g.obox([x,.5,z],[r.x,0,r.z],[0,1,0],[f.x,0,f.z],.18,.12,1.7,col))??g.obox([x,.5,z],[r.x,0,r.z],[0,1,0],[f.x,0,f.z],.18,.12,1.7,col)}}')
    patch(lamp, 'if(v&&v.v44Headlights&&V44.settings.headlights)g.cigaleLamp78=v;', 'phare')
    weapon = 'weaponGeo=function(g){const w=WEAPONS[state.weapon],cp=Math.cos(camera.pitch),'
    patch(weapon, weapon.replace('{const', '{if(' + API + '.weapon(g))return;const'), 'arme équipée')
    material = '${window.__SOMA_CAMPAIGN_MATERIALS78__.fragment}'
    patch(material, material + '${' + API + '.beam}', 'éclairage de la chaussée')
    finish = 'if(vFinish78!=0.0)col=finish78(col,wet,nearby);'
    patch(finish, finish + 'if(uLamp78.w>0.)col=lightRoad78(col);', 'projection avant le brouillard')
    uniforms = 'g.uniform1f(this.loc.wet,weather.rain||0);'
    patch(uniforms, uniforms + API + '.light(this,dynamicGeo.cigaleLamp78);', 'orientation du phare')
    # Both external cameras still use the campaign height and seam clearance.
    patch('desired=chase?Math.max(6.2,spec.length*1.45):Math.max(1.4,spec.length*.28),dist=chase?',
          "bike78=!!spec.motorcycle||v.kind==='trike',desired=bike78?(chase?3.7:2.5):"
          'chase?Math.max(6.2,spec.length*1.45):Math.max(1.4,spec.length*.28),dist=chase||bike78?',
          'distance de la caméra')
    patch('side=chase?0:0,height=chase?3.15:spec.cameraHeight+.38;',
          'side=bike78&&!chase?dist*.42:0,height=bike78?(chase?2.06:1.55):chase?3.15:spec.cameraHeight+.38;',
          'épaule')
    patch('yaw:v.heading,pitch:dist<desired?-.12+Math.atan2(height-.7,desired)',
          'yaw:v.heading-(side?.35:0),pitch:dist<desired?-.12+Math.atan2(height-.7,desired)',
          'cadrage latéral')
    patch('Math.atan2(height-.7,dist):chase?-.12:-.04}}v44RenderCamera',
          'Math.atan2(height-.7,dist):bike78?(chase?-.23:-.315):chase?-.12:-.04}}v44RenderCamera',
          'inclinaison')
    return html
