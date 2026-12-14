"""Install centre estimates in the independent viewer after the v78 roof patch."""
from build_v68 import replace_once, rewrite_script

MODULES = ('centre-height-data', 'centre-height-core')


def patch_html(html, scripts):
    return html


def geometry(body):
    body = replace_once(body,
        'const dim=A.roofDimensions(p,F.dimension(p,fallback,ref));if(!dim.valid)continue;',
        '''const originalDim=A.roofDimensions(p,F.dimension(p,fallback,ref));
        const dim=ref?originalDim:root.__SOMA_CENTRE_HEIGHTS__.adjust(record,p,originalDim);
        if(!dim.valid)continue;''',
        'estimation locale après les hauteurs documentées')
    return replace_once(body, 'inspection71.push({start:startVertex71,',
        '''root.__SOMA_CENTRE_HEIGHTS__.describe(facts,p);
          inspection71.push({start:startVertex71,''', 'origine des hauteurs du centre')


def inspector(body):
    body = replace_once(body, 'const HEIGHT={', """const HEIGHT={
    'estimated-local-levels':'Estimation selon les niveaux OSM. Médiane des hauteurs à l’égout de 21 bâtiments comparables du centre. Hauteur non relevée ici.',
    'estimated-local-area':'Estimation selon la surface au sol. Médiane des hauteurs à l’égout de 21 bâtiments comparables du centre. Hauteur non relevée ici.',
    'estimated-transit-shelter':'Hauteur indicative d’un abri de transport, sans mesure disponible.',
    """, 'distinguer les estimations des mesures')
    return replace_once(body, "else row('Façade',MATERIAL",
        """else if(s.appearance.wallSource==='modelled-shelter')row('Abri de transport','Couverture simplifiée',
          'Usage déclaré dans OSM. Parois et supports inconnus, non représentés.');
        else row('Façade',MATERIAL""", 'expliquer les abris de transport')


def patch_viewer(html, scripts):
    anchor = '<script id="viewer-metropole-viewer-core">'
    tags = []
    for name in MODULES:
        source = scripts[name]
        tag = f'<script id="viewer-{name}">'
        if tag in html or not source.strip() or '</script' in source.lower():
            raise ValueError('Module du centre invalide : ' + name)
        tags.append(tag + '\n' + source + '\n</script>')
    html = replace_once(html, anchor, '\n'.join([*tags, anchor]), 'modules du centre')
    html = rewrite_script(html, 'viewer-metropole-viewer-core', geometry)
    return rewrite_script(html, 'viewer-architecture71-runtime', inspector)
