"""Campaign-only architectural finishes, applied after v78_cigale."""
from build_v68 import replace_once, rewrite_script

MODULES = ('rade-scenery',)
SCRIPT = 'soma-v78-rade-scenery'
API = 'window.__SOMA_RADE_SCENERY78__'


def panels(body):
    quad = 'panel(g,[x,y+pattern.dy,zz],[tx,tz],outward,item.width,pattern.height,color);'
    return replace_once(body, quad, 'const panelStart78=g.v.length;' + quad +
                        API + '.panel(g,panelStart78,pattern.type);', 'baies du centre')


def campaign(body):
    def patch(old, new, label):
        nonlocal body
        body = replace_once(body, old, new, 'Rade · ' + label)

    outputs = 'flat out float vFinish78;out float vRise78;'
    patch(outputs, outputs + 'flat out float vRade;out vec2 uvRade;', 'coordonnées locales')
    light = ('float emission=step(1.25,max(aColor.r,max(aColor.g,aColor.b)));'
             'vColor=mix(aColor*li,clamp(aColor,0.0,1.0),emission);')
    patch(light, '${' + API + '.vertex}' + light.replace('aColor', 'pigment78'), 'pigments')
    beam = '${window.__SOMA_CIGALE78__.beam}'
    patch(beam, beam + '${' + API + '.fragment}', 'enduits')
    lamp = 'if(uLamp78.w>0.)col=lightRoad78(col);'
    patch(lamp, 'if(vRade>0.0||vFinish78==8.0||vFinish78==1.0)col=scenery78(col);' + lamp,
          'matières avant éclairage')

    boxes = ('geo.box(x,0,z,w,h,d,base);geo.box(x,h,z,w+.2,.25,d+.2,C.mul(base,.7));'
             'const floors=Math.max(2,Math.floor(h/2.3)),win=C.mix(trim,[.7,.9,1],.35);'
             'for(let f=0;f<floors;f++){const yy=1.1+f*2.2;if(yy>h-.5)break;'
             'for(let xx=x-w/2+1;xx<x+w/2-1;xx+=2.3){geo.box(xx,yy,z-d/2-.04,.9,.75,.08,win);'
             'geo.box(xx,yy,z+d/2+.04,.9,.75,.08,C.mul(win,.65))}'
             'for(let zz=z-d/2+1;zz<z+d/2-1;zz+=2.4){geo.box(x-w/2-.04,yy,zz,.08,.7,.9,C.mul(win,.55));'
             'geo.box(x+w/2+.04,yy,zz,.08,.7,.9,C.mul(win,.8))}}')
    patch(boxes, API + '.facade(geo,x,z,w,d,h,base,trim,style);', 'immeubles de fiction')
    for kind, geometry in (
        ('road', 'geo.obox([x,.015,z],[f.tx,0,f.tz],up,[f.nx,0,f.nz],w,.05,d,asphalt);'),
        ('walk', 'geo.obox([p.x,.045,p.z],[f.tx,0,f.tz],up,[f.nx,0,f.nz],w,.09,sw,walk);'),
        ('walk', 'geo.plane(0,-.04,0,zone.w,zone.h,C.mul(C.mix(d.cBase,d.cStone,.25),.48));'),
        ('skyline', 'geo.box(x,-.8,z,w,h,dep,C.mul(C.mix(d.cBase,d.cStone,r()*.55),.45+r()*.18));'),
    ):
        patch(geometry, '{const from78=geo.v.length;' + geometry + API +
              ".surface(geo,from78,'" + kind + "');}", kind)
    return body


def patch_html(html, scripts):
    source = scripts.get(MODULES[0])
    if not isinstance(source, str) or not source.strip() or '</script' in source.lower():
        raise ValueError('Module de décors de la rade invalide.')
    start = '<script>const V20_DATA='
    if SCRIPT in html or html.count(start) != 1 or html.count('id="soma-v77-edition"') != 1:
        raise ValueError('Une campagne unique est requise pour la rade.')
    html = rewrite_script(html, 'soma-v68-building-renderer', panels)
    at = html.index(start)
    end = html.index('</script>', at)
    module = f'<script id="{SCRIPT}">\n{source}\n</script>\n'
    return html[:at] + module + campaign(html[at:end]) + html[end:]


def patch_viewer(html, scripts):
    return html
