"""Integrate road instruments and an optional throttle controller in the v44 owner."""
from build_v68 import replace_once, rewrite_script

MODULES = ('drive-runtime',)
MARKER = '/* SOMA v78 drive: road instruments and cruise control. */'


def patch_world(body, runtime):
    def once(text, old, new):
        return replace_once(text, old, new, 'v78 drive: ' + old[:50])

    # Preserve the original flight/water markup and the v65 write deduplication.
    panel = ('`<div class="v44-speed"><b>${kmh}</b><span>KM/H</span><i>${v44Gear(v)}</i></div>'
             '<div class="v44-vehicle-copy"><strong>${v.displayName||v.kind}</strong>'
             '<span>${Math.round(v.condition??100)} % · adhérence ${grip} % · limite ${limit}</span>'
             "<span>${over?'SURVITESSE · ':''}${V44.vehicle.camera} · V caméra · H klaxon · T phares · U dépannage</span></div>`")
    body = once(body, panel, 'v78Road44(v)?v78Dashboard44(v,kmh,grip,limit,over):' + panel)
    body = once(body, 'function v44RefreshHUD(){', 'function v44RefreshHUD(){v78CheckDrive44();')
    body = once(body, 'const grip=playerControlled?v44GripAt(v):1,',
                'if(playerControlled&&v78Cruise44)input=v78DriveInput44(v,input,dt);'
                'const grip=playerControlled?v44GripAt(v):1,')
    body = once(body, 'if(ok){V44.vehicle.owned=', 'if(ok){v78StopDrive44();V44.vehicle.owned=')
    body = once(body, 'v44ApplyTopology();v44InstallVehiclePhysics();',
                'v44ApplyTopology();v78InstallDrive44();v44InstallVehiclePhysics();')
    return once(body, 'function v44InstallVehiclePhysics(){',
                MARKER + '\n' + runtime + '\nfunction v44InstallVehiclePhysics(){')


def patch_html(html, scripts):
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module conduite v78 invalide.')
    if MARKER in html or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('Parent v77 requis et extension conduite v78 applicable une seule fois.')
    return rewrite_script(html, 'soma-v44-world', lambda body: patch_world(body, runtime))


def patch_viewer(html, scripts):
    return html
