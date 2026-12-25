"""Garage, fleet and transports of the shared-universe bible (decisions 5–8 of the thirty questions).

Standalone script appended after the arsenal (it reads ``__SOMA_ARSENAL79__.BIBLE_VEHICLES``). A model
bought at a garage-concession is a native pilotable vehicle of its mapped kind, registered in the
existing v45 fleet; battery drain and the empty-battery rule run in a wrapper of the native
``integrateVehicle`` chain; ownership, battery and parking place live in one record of the native
save, ``state.flags.garage79``. Tram Phocéen and Taxi Azur are paid fast travel between visited cells through
``__SOMA_V54__.enter``. No storage key, no save domain; summons and the HUD are ephemeral."""
from build_v68 import replace_once

MODULES = ('garage-runtime',)
SCRIPT_ID = 'soma-v79-garage'
OWNERS = ('soma-v79-arsenal', 'soma-v79-factions', 'soma-v79-codex', 'soma-v79-cyberspace')
ANCHORS = (
    'function objectDialogue(',
    'function createVehicle(',
    'function integrateVehicle(',
    'function vehicleBlockedAt(',
    'function segmentPoint(',
    'function routeHeading(',
    'function roadAllowsKind(',
    'const VEHICLE_SPECS={',
    'const VEHICLE_TYPE_LABELS={',
    'function showDialogue(',
    'window.__SOMA_V45__={',
    'window.__SOMA_V54__={',
    "type:'v45FleetTerminal'",
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Garage v79 déjà appliqué.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Garage v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 garage after the arsenal')


def patch_viewer(html, scripts):
    return html
