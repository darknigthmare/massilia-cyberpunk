"""French / English display language for the v0.79 content (decision 28).

French stays the source text of every runtime. The i18n runtime translates what is shown (notices
and DOM text) from the dictionaries below; the chosen language is one field of the native save
(``state.flags.lang79``). No storage key, no save domain. Text painted in the 3D city is signage."""
from build_v68 import replace_once

DICTIONARIES = ('i18n-en-core', 'i18n-en-hikari', 'i18n-en-catalogue', 'i18n-en-world',
                'i18n-en-wave', 'i18n-en-scenes', 'i18n-en-places', 'i18n-en-venue', 'i18n-en-city', 'spaces-i18n')
MODULES = ('i18n-runtime',) + DICTIONARIES
SCRIPT_ID = 'soma-v79-i18n'
ANCHORS = ('id="pause"',)


def patch_html(html, scripts):
    if f'id="{SCRIPT_ID}"' in html:
        raise ValueError('Langues v79 déjà appliquées.')
    for anchor in ANCHORS:
        if html.count(anchor) != 1:
            raise ValueError(f'Point d’accroche parent absent ou ambigu : {anchor}')
    parts = []
    for name in MODULES:
        text = scripts.get(name)
        if not isinstance(text, str) or not text.strip() or '</script' in text.lower():
            raise ValueError(f'Module de langue v79 invalide : {name}')
        parts.append(text)
    body = '\n'.join(parts)
    return replace_once(html, '</body>', f'\n<script id="{SCRIPT_ID}">\n{body}\n</script>\n</body>',
                        'v79 languages after every other v79 runtime')


def patch_viewer(html, scripts):
    return html
