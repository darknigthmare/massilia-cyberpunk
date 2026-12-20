"""Surface production43's original field files in the F6 guide and career panel."""
from build_v68 import replace_once, rewrite_script

MODULES = ('rade-briefing',)
MARKER = '/* SOMA v78 · fiches de terrain */'


def patch_guide(source):
    source = replace_once(source, '</nav><label class="v34-filter">',
        '</nav><button type="button" class="v34-btn" id="v78-rade-entry" '
        'aria-haspopup="dialog">Histoires et mandats</button><label class="v34-filter">',
        'accès aux histoires dans les dossiers F6')
    return replace_once(source, 'game.appendChild(modal);',
        "game.appendChild(modal);modal.querySelector('#v78-rade-entry').onclick=()=>openModal('v43Career');",
        'ouverture du dossier de carrière')


def patch_career(source, runtime):
    source = replace_once(source, 'function v43RenderCareer(tab=',
        MARKER + '\n' + runtime + '\nfunction v43RenderCareer(tab=', 'fiches du dossier de terrain')
    source = replace_once(source, 'root.innerHTML=nav+body;',
        'root.innerHTML=nav+body;v78Briefings43(root,tab);', 'cartes des histoires et mandats')
    # The original controls remain attached by the career renderer.
    source = replace_once(source, 'ACTE POST-0.42</small><h3>Les Mains libres',
        'APRÈS LA CHARTE DES ACCÈS</small><h3>Les Mains libres', 'titre de la campagne')
    return replace_once(source, 'SOMA//MASSILIA 0.43</small><h2>Dossier de terrain',
        'CELLULE NULL　//　OPÉRATIONS</small><h2>Dossier de terrain', 'en-tête du dossier')


def patch_html(html, scripts):
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module de fiches de terrain invalide.')
    if MARKER in html or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('Les fiches de terrain nécessitent une campagne unique.')
    html = rewrite_script(html, 'soma-v34-ui', patch_guide)
    return rewrite_script(html, 'soma-v43-production', lambda body: patch_career(body, runtime))


def patch_viewer(html, scripts):
    return html
