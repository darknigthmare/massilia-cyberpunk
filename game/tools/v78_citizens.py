"""Place transient street encounters inside the existing district simulation."""
from build_v68 import replace_once, rewrite_script

MODULES = ('citizens-runtime',)
MARKER = '/* SOMA v78 rencontres de quartier */'
API = 'window.__SOMA_CITIZENS78__'


def once(text, old, new, label):
    return replace_once(text, old, new, 'rencontres v78 : ' + label)


def district(body, source):
    anchor = 'function localDialogue(n){'
    body = once(body, anchor, MARKER + '\n' + source + '\n' + anchor, 'passants')
    anchor = "showDialogue(name,paras,choices,`${n.role||'Habitant'}"
    body = once(body, anchor, API + '.conversation(n,paras,choices);' + anchor,
                'renseignements dans le dialogue de quartier')
    anchor = 'updateAI=function(dt){const r=BASE.updateAI(dt);regulateTraffic();'
    return once(body, anchor, anchor.replace('const r=', API + '.tick(dt);const r='),
                'temps simulé avant déplacement')


def patch_html(html, scripts):
    if MARKER in html or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('Parent v77 requis, sans rencontres v78.')
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module de rencontres v78 invalide.')
    html = rewrite_script(html, 'soma-v67-world-runtime', lambda body: district(body, runtime))
    # No position edits. Stop only the reserved walkers after their ordinary
    # target selection and before walking. All other actors still run unchanged.
    anchor = 'const nx=n.x+n.vx*dt,nz=n.z+n.vz*dt;if(!blocked(zone,nx,nz,.3)'
    html = once(html, anchor, 'if(' + API + '?.hold(n,dt))continue;' + anchor, 'pause des piétons')
    anchor = 'arm=(side,phase)=>{const shoulder='
    return once(html, anchor, 'arm=(side,phase)=>{if(' + API +
                '?.arm(g,n,side,coat,skin))return;const shoulder=', 'geste du passant')


def patch_viewer(html, scripts):
    return html
