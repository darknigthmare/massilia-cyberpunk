"""Connect interpreted finishes to the native flyover without changing its picking meshes."""
from build_v68 import replace_once, rewrite_script

MODULES = ('viewer-materials',)


def patch_html(html, scripts):
    return html


def geometry(body):
    # Only the renderer requests facade coordinates. Record the native panel
    # range while it is still known, without inferring windows from RGB values.
    for old, new in (
        ('for(const wall of A.wallSegments(a,b,plan,projector)){',
         'const wallStart78=values.length/9;for(const wall of A.wallSegments(a,b,plan,projector)){'),
        ('for(let row=0;row<rows;row++)for(const item of panels){',
         '''const glazing78=values.length/9;
              for(let row=0;row<rows;row++)for(const item of panels){'''),
        ('if(light.lit)counts.litWindows++;\n              }',
         '''if(light.lit)counts.litWindows++;
              }
              if(panels.length&&rows>0)options.bays78?.push({start:wallStart78,windows:glazing78,
                end:values.length/9,id,aa,bb,floor,height:Math.min(ha,hb)-floor});'''),
    ):
        body = replace_once(body, old, new, 'repérage des fenêtres 78')
    return body


def renderer(body):
    start = body.index('    const vertex=shader(gl.VERTEX_SHADER,')
    end = body.index('    const registry=sceneRegistry(driver)', start)
    original = body[start:end]
    if 'float emission=step(1.25' not in original or 'gl.vertexAttribPointer' not in original:
        raise ValueError('Pilote WebGL parent incompatible')
    body = replace_once(body, original, '''    const materials=root.__SOMA_VIEWER_MATERIALS78__.create(gl,shader);
    const {driver,loc,program}=materials;
''', 'pilote de textures 78')
    for old, new in (
        ('attach(id,geometry,token){', 'attach(id,geometry,token,bays){'),
        ('const handle=driver.upload(geometry.vertices);',
         'const handle=driver.upload(geometry.vertices,geometry,bays);'),
        ('const geometry=Geometry.buildTile(job.entry,{geo:G,terrain:T,fidelity:F,architecture:A},options);',
         '''const bays=[];
      const geometry=Geometry.buildTile(job.entry,{geo:G,terrain:T,fidelity:F,architecture:A},{...options,bays78:bays});'''),
        ('renderer.registry.attach(id,geometry,job.entry);', 'renderer.registry.attach(id,geometry,job.entry,bays);'),
        ('return {gl,registry,errorCodes,clearRoute71,draw(){',
         'return {gl,registry,errorCodes,clearRoute71,materials,draw(){'),
        ('gl.uniformMatrix4fv(loc.vp,false,multiply(perspective(w/h),view(eye,forward)));',
         'const vp78=multiply(perspective(w/h),view(eye,forward));gl.uniformMatrix4fv(loc.vp,false,vp78);'),
        ('const center=item.geometry.centerL93;gl.uniform3f(loc.tile,',
         '''const center=item.geometry.centerL93;
        if(!materials.visible(vp78,item.handle.box,center[0]-origin[0],origin[1]-center[1]))continue;
        gl.uniform3f(loc.tile,'''),
        ('renderedFrames++;collectErrors();', 'materials.sky(camera.pitch);renderedFrames++;collectErrors();'),
        ('geometry:renderer.registry.snapshot(),', 'geometry:renderer.registry.snapshot(),materials:renderer.materials.snapshot(),'),
        ('renderer.registry.clear();entries.clear();jobs.clear();targetIds.clear();keys.clear();',
         'renderer.registry.clear();renderer.materials.dispose();entries.clear();jobs.clear();targetIds.clear();keys.clear();'),
    ):
        body = replace_once(body, old, new, 'surfaces en survol 78')
    return body


def patch_viewer(html, scripts):
    source = scripts[MODULES[0]]
    if not source.strip() or '</script' in source.lower() or 'id="viewer-materials78"' in html:
        raise ValueError('Source de textures de survol invalide.')
    anchor = '<script id="viewer-metropole-viewer">'
    html = replace_once(html, anchor, '<script id="viewer-materials78">\n' + source +
                        '\n</script>\n' + anchor, 'textures du survol')
    html = rewrite_script(html, 'viewer-metropole-viewer-core', geometry)
    return rewrite_script(html, 'viewer-metropole-viewer', renderer)
