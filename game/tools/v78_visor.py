"""Visual layer for the campaign HUD and the existing inventory windows."""
from build_v68 import replace_once

MODULES = ('visor-runtime',)
SCRIPT_ID = 'soma-v78-visor'


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html or html.count('id="soma-v72-hud-layout-runtime"') != 1:
        raise ValueError('Visière v78 déjà installée ou HUD parent absent.')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module de visière v78 invalide.')

    # Read the current owner's metrics as it draws each tab, even when the
    # window is open across an inventory change. No polling or copied state.
    old = '<strong>${v29CarryLine()}</strong></section><nav class="v29-tabs">'
    gauges = '''<label>Poids <strong>${m.weight.toFixed(1)} / ${m.maxWeight.toFixed(1)} kg</strong>
        <meter min="0" max="${m.maxWeight}" high="${m.maxWeight*.9}" optimum="0" value="${m.weight}"></meter></label>
        <label>Volume <strong>${m.volume.toFixed(1)} / ${m.maxVolume.toFixed(1)} L</strong>
        <meter min="0" max="${m.maxVolume}" high="${m.maxVolume*.9}" optimum="0" value="${m.volume}"></meter></label>
        </section><nav class="v29-tabs">'''
    html = replace_once(html, old, gauges, 'jauges de capacité du sac')
    return replace_once(html, '</body>', f'<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'visière v78 après le HUD')


def patch_viewer(html, scripts):
    return html
