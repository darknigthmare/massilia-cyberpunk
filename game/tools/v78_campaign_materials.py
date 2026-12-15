"""Attach interpreted surface finishes to the campaign's existing static draw."""
from build_v68 import replace_once, rewrite_script

MODULES = ('campaign-materials',)
API = 'window.__SOMA_CAMPAIGN_MATERIALS78__'
SCRIPT = 'soma-v78-campaign-materials'


def once(text, old, new, label):
    return replace_once(text, old, new, 'matières campagne 78 : ' + label)


def walls(body):
    # v56 recomputes normals and can drop terrain triangles. Annotate exactly
    # what was emitted, never the windows, shutters, roofs or collision mesh.
    quad = 'g.quad(...face, outward, C.mul(material.wall, .92+.06*Math.abs(outward[0])));'
    return once(body, quad, 'const start78=g.v.length;\n        ' + quad +
                '\n        ' + API + '.wall(z,g.v,start78,p);', 'murs v68')


def streets(body):
    groups = "for(const layer of ['road','unsealed','paved','foot','walk','mark'])"
    body = once(body, groups, groups + '{const start78=g.v.length;', 'couches v59')
    return once(body, 'z.v59Surface={triangles:total,',
                API + '.ground(z,g.v,start78,layer);}\n z.v59Surface={triangles:total,',
                'fin de surface v59')


def terrain(body):
    # The base grid is the very first geometry emitted by buildGeoZone.
    start = 'const g=new Geo(),pal=palette(z),record=z.v50Record,'
    body = once(body, start, start + 'terrainStart78=g.v.length,', 'début du relief')
    end = 'if(!record.v53Validated)boundary(z,g);'
    body = once(body, end, API + ".ground(z,g.v,terrainStart78,'base');" + end, 'fin du relief')
    # Preserve the exact v69 depth-priority block between these markers.
    begin = 'const v69PreviousLayer=g.__v69DepthLayer;'
    body = once(body, begin, 'const start78=g.v.length;' + begin, 'début occupation du sol')
    end = 'else g.__v69DepthLayer=v69PreviousLayer;}'
    return once(body, end, end + API + ".ground(z,g.v,start78,green?'green':'base');",
                'fin occupation du sol')


def static_cells(body):
    # v51/v52 may append survey markers by copying the JS array. Wait until
    # v55 has the final Float32Array before pairing it with its material mask.
    upload = 'result.static=window.__SOMA_PERF65__.asFloat32(result.static);'
    body = once(body, upload, upload + API + '.finish(result);', 'tampon de cellule v55')
    return once(body, 'finally{building--;}', 'finally{' + API + '.discard(z);building--;}',
                'libération des plages temporaires')


def composite(body):
    anchor = 'return{vertices:out,cells:list.map(z=>z.v52CellId)'
    return once(body, anchor, API + '.compose(list,out);' + anchor, 'voisins v54')


def renderer(body):
    # The primary WebGL2 program is anonymous. Keep sign shaders, v69 depth
    # priority, atmosphere, the v65 upload cache and all dynamic draws intact.
    grain = 'float grain=hash21(floor(vPos.xz*5.0)+floor(vPos.y*3.0));vec3 col=vColor*(.94+grain*.09);'
    rain = ('float edge=abs(vNormal.y);float wet=uWet*smoothstep(.55,1.0,edge)*'
            '(.08+.08*sin(vPos.x*.8+vPos.z*.65+uTime*1.7));')
    band = 'col+=wet*vec3(.25,.43,.48);float band=smoothstep(.96,1.0,abs(sin(vPos.y*6.283)))*.025;col+=band;'
    # Reuse the original expressions only where their weight is nonzero.
    # The finish branch uses a flat attribute, never a per-pixel distance
    # condition around implicit texture derivatives.
    shading = ('float wet=0.0;if(uWet!=0.0){' + rain.replace('float wet=', 'wet=') + '}'
               'float nearby=1.0-smoothstep(15.0,70.0,distance(vPos,uCam));vec3 col=vec3(0.0);'
               'if(vFinish78==0.0||nearby<1.0){' + grain.replace('vec3 col=', 'col=') + band + '}'
               'if(vFinish78!=0.0)col=finish78(col,wet,nearby);')
    anchors = (
        ('in vec3 aColor;uniform mat4 uVP;',
         'in vec3 aColor;layout(location=3) in float aFinish78;'
         'flat out float vFinish78;out float vRise78;uniform mat4 uVP;', 'attribut statique'),
        ('vPos=aPos;vNormal=v69SurfaceLayer',
         'vFinish78=min(aFinish78,8.0);vRise78=max(aFinish78-8.0,0.0)*0.5;'
         'vPos=aPos;vNormal=v69SurfaceLayer', 'hauteur locale'),
        ('out vec4 outColor;float hash21(',
         'out vec4 outColor;${' + API + '.fragment}float hash21(', 'fragment'),
        (grain + rain + band, shading, 'avant brouillard'),
        ('this.sb=g.createBuffer();this.db=g.createBuffer();',
         API + '.init(this);this.sb=g.createBuffer();this.db=g.createBuffer();', 'programme monde'),
        ('return window.__SOMA_PERF65__.uploadStatic(this,arr)',
         'const data78=window.__SOMA_PERF65__.uploadStatic(this,arr);' + API +
         '.upload(this,data78);return data78', 'chargement statique'),
        ('this.bind(this.sb);g.drawArrays(g.TRIANGLES,0,this.staticCount);',
         'this.bind(this.sb);' + API + '.drawStatic(this);', 'isolation dynamique'),
    )
    for old, new, label in anchors:
        body = once(body, old, new, label)
    return body


def patch_html(html, scripts):
    source = scripts.get(MODULES[0])
    if not isinstance(source, str) or not source.strip() or '</script' in source.lower():
        raise ValueError('Module de matières campagne 78 invalide.')
    if SCRIPT in html or API in html:
        raise ValueError('Matières campagne 78 déjà appliquées.')
    for script_id, change in (
        ('soma-v68-building-renderer', walls),
        ('soma-v59-fidelity-runtime', streets),
        ('soma-v50-playable-truth-cells', terrain),
        ('soma-v55-runtime', static_cells),
        ('soma-v54-runtime', composite),
    ):
        html = rewrite_script(html, script_id, change)
    # The original anonymous script calls init() synchronously.
    start = '<script>const V20_DATA='
    if html.count(start) != 1:
        raise ValueError('Script WebGL2 de campagne absent ou dupliqué.')
    at = html.index(start)
    end = html.index('</script>', at)
    module = '<script id="' + SCRIPT + '">\n' + source + '\n</script>\n'
    return html[:at] + module + renderer(html[at:end]) + html[end:]


def patch_viewer(html, scripts):
    return html
