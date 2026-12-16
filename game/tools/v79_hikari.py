"""Passage Hikari (光小路) around the real Cours Julien cells, canon of the shared-universe bible.

Standalone script appended after every other v79 runtime. It registers, through the owners'
public APIs, bilingual fictional signs (landmarks ``signOnly`` or masked landmark volumes),
a billboard pool, the cultural faction KŌSA (factions/codex), Codex pages, a canon section,
two satirical counter-ads (netrun) and twenty native v20 contracts. OSM/IGN source records,
colliders and navigation are not modified. Its persistent state lives in the native save:
``state.flags.hikari79`` (one record) and KŌSA reputation in ``flags["factions79.reputation"]``."""
from build_v68 import replace_once

MODULES = ('hikari-runtime',)
SCRIPT_ID = 'soma-v79-hikari'
OWNERS = ('soma-v79-landmarks', 'soma-v79-factions', 'soma-v79-codex',
          'soma-v79-billboards', 'soma-v79-bible', 'soma-v79-netrun')
ANCHORS = (
    'const CONTRACTS=',
    'function contractDeskDialogue(',
    'function populate(',
    'function objectDialogue(',
    'advanceContract=function',
    'function v20ContractReceipt(',
    'function v20UpdateTrackedObjective(',
    'function showDialogue(',
    'id="zoneTitle"',
)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Passage Hikari v79 déjà appliqué.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError(f'Extension v79 requise absente : {owner}')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module Passage Hikari v79 invalide.')
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{runtime}\n</script>\n</body>',
                        'v79 hikari after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
