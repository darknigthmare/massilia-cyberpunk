"""Synthesised audio cues for the v0.79 events (decision 24): no sound file, browser audio only.

The runtime wraps the native notice owner (``announce``) and plays a short oscillator cue chosen
from the text of the notice. It owns no state, no storage key and no save field, honours the native
``state.settings.volume`` and never changes aim, damage, collisions or pause."""
from build_v68 import replace_once

MODULES = ('audio-runtime',)
SCRIPT_ID = 'soma-v79-audio'
ANCHORS = ('function announce(',)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Audio v79 déjà appliqué.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Audio v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 audio cues after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
