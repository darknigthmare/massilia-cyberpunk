"""Pack the title illustration and layout into the offline campaign."""
from base64 import b64encode
from pathlib import Path

from build_v68 import replace_once

MODULES = ('terminal-runtime',)
DATA = Path(__file__).resolve().parents[1] / 'data/v78'
SCRIPT = 'soma-v78-terminal'


def patch_html(html, scripts):
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module du menu invalide.')
    if f'id="{SCRIPT}"' in html or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('Le menu nécessite une campagne unique avant installation.')
    # Keep story faction names distinct from the map's geographic cell IDs.
    html = replace_once(html,
        "${d.faction} · ${currentWeather().name} · ${String(Math.floor(state.time)).padStart(2,'0')}:"
        "${String(Math.floor((state.time%1)*60)).padStart(2,'0')}</small>",
        "Faction · ${d.faction}　/　${currentWeather().name}</small>", 'secteur, faction et météo')
    html = replace_once(html, 'F6 et le dossier 0.43 permettent de choisir une activité.',
                        'Ouvrez les dossiers avec F6 pour choisir une activité.', 'aide de la pause')
    html = replace_once(html,
        '${v.records().size} cellules sources · ${proof.areaKm2} km² de cellules · relief IGN à 25 m. Région encore partielle.',
        "Centre de Marseille · ${String(proof.areaKm2).replace('.',',')} km² · ${v.records().size} cellules · relief IGN à 25 m. Couverture partielle.",
        'indication de couverture')
    cover = (DATA / 'harbour.webp').read_bytes()
    if cover[:4] != b'RIFF' or cover[8:12] != b'WEBP' or len(cover) > 1024 * 1024:
        raise ValueError('Illustration du port invalide.')
    style = (DATA / 'terminal.css').read_text(encoding='utf-8')
    if '</style' in style.lower():
        raise ValueError('Feuille de style du menu invalide.')
    style = replace_once(style, '@HARBOUR@', 'data:image/webp;base64,' + b64encode(cover).decode('ascii'),
                         'illustration du port')
    html = replace_once(html, '</head>', f'<style id="{SCRIPT}-style">\n{style}\n</style>\n</head>',
                        'feuille de style du menu')
    return replace_once(html, '</body>', f'<script id="{SCRIPT}">\n{runtime}\n</script>\n</body>',
                        'navigation du menu')
