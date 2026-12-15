"""Share the native departure checks with the fictional port garage."""
from build_v68 import replace_once, rewrite_script

MODULES = ('cigale-access',)
SCRIPT = 'soma-v78-cigale-access'


def share_departure(source):
    # The garage is a campaign zone, never a discovery in the real-world atlas.
    source = replace_once(source,
        'function conditions(p,includeBusy=true){const v45=window.__SOMA_V45__?.state?.();return K.refusal({',
        'function departure78(includeBusy=true){const v45=window.__SOMA_V45__?.state?.();return {',
        'conditions communes de départ')
    source = replace_once(source,
        ' discovered:!!p&&Object.hasOwn(S.discovered,p.id)',
        '};}\nfunction conditions(p,includeBusy=true){return K.refusal({...departure78(includeBusy),'
        'discovered:!!p&&Object.hasOwn(S.discovered,p.id)',
        'conditions géographiques')
    return replace_once(source, 'fixture,conditions,summary,catalog:', 'fixture,conditions,departure78,summary,catalog:',
                        'accès aux conditions de départ')


def patch_html(html, scripts):
    runtime = scripts.get(MODULES[0])
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module de la moto du port invalide.')
    if f'id="{SCRIPT}"' in html or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('La moto du port nécessite une campagne unique.')
    html = rewrite_script(html, 'soma-v62-runtime', share_departure)
    return replace_once(html, '</body>', f'<script id="{SCRIPT}">\n{runtime}\n</script>\n</body>',
                        'accès à la moto du port')
