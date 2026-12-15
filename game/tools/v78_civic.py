"""Local lost-property desk, integrated into the field guide and city interactions."""
from build_v68 import replace_once, rewrite_script

MODULES = ('civic-runtime',)
MARKER = '/* SOMA v78 civic desk */'


def patch_html(html, scripts):
    runtime = scripts.get(MODULES[0])
    if MARKER in html or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('Le bureau municipal requiert une campagne unique sans ce module.')
    if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
        raise ValueError('Module municipal v78 invalide.')

    def city(body):
        body = replace_once(body, 'const guidance=v78Guidance45(info);',
                            'const guidance=v78Guidance45(info)||v78Civic.hint();',
                            'civic: city guidance keeps priority')
        body = replace_once(body, 'v45InstallHooks();for(const z',
                            'v45InstallHooks();v78Civic.install();for(const z',
                            'civic: reuse the native object interaction')
        return replace_once(body, 'function v45Setup(){',
                            MARKER + '\n' + runtime + '\nfunction v45Setup(){',
                            'civic: municipal desk in the city owner')

    html = rewrite_script(html, 'soma-v45-city', city)
    return rewrite_script(html, 'soma-v34-ui', lambda body: replace_once(
        body, 'renderRouteSummary();window.__SOMA_UI36__?.addGuideAccess?.();',
        "renderRouteSummary();window.__SOMA_UI36__?.addGuideAccess?.();"
        "if(g.tab==='terrain'||g.tab==='services')window.V78Civic?.guide(root);",
        'civic: access from field and services tabs'))


def patch_viewer(html, scripts):
    return html
