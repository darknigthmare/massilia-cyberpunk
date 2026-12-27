"""Measured Marseille: public surveys (IGN LiDAR HD, BD ORTHO, BD TOPO, cadastre) plugged into the real cells.

The height table is embedded; roofs, trees and aerial photos are files served from ``art/marseille`` and checked against
their manifest. The native flat roof stays wherever a survey is missing. No storage key, no save domain."""
import json
from pathlib import Path

from build_v68 import replace_once

MODULES = ('marseille-core', 'marseille-runtime', 'marseille-autour-runtime', 'marseille-rue', 'marseille-commerce', 'shop-runtime', 'marseille-cadastre')
SCRIPT_IDS = tuple('soma-v79-' + name for name in MODULES)
DATA = Path(__file__).resolve().parents[1] / 'data/v79/marseille-heights.json'
OWNERS = ('soma-v59-fidelity-runtime', 'soma-v69-height-references', 'soma-v68-building-renderer')
ROWS = 'const rows = Math.min(6, Math.floor((clearHeight-1)/3.05));'
# Hautes fenêtres à persiennes, à la mode des immeubles marseillais « trois fenêtres » : interprétation, pas un relevé.
WINDOWS = (("width:1.1,offset:0,height:1.15,dy:0}", "width:1.1,offset:0,height:1.8,dy:0}"),
           ("width:.308,offset:-.726,height:1.18,dy:0}", "width:.5,offset:-.82,height:1.83,dy:0}"),
           ("width:.308,offset:.726,height:1.18,dy:0}", "width:.5,offset:.82,height:1.83,dy:0}"),
           ("width:1.232,offset:0,height:.1,dy:-.64}", "width:1.3,offset:0,height:.1,dy:-.95}"),
           ("pattern.width,3.6,pattern.offset", "pattern.width,3.1,pattern.offset"),
           ("color = C.mul(C.mix(material.trim,[.08,.16,.21],.42),.78+tone*.06);", "color = material.shutter ? C.mul(material.shutter,.88+tone*.06) : C.mul(C.mix(material.trim,[.08,.16,.21],.42),.78+tone*.06);"),
           ("if (y+.65 >= Math.min(topA, topB)) continue;", "if (y+.98 >= Math.min(topA, topB)) continue;"))

# La cache de voirie flottait à 22 cm du trottoir : coffre posé, couvercle, ferrures et voyant ambre (éteint une fois vidée).
CACHE = ("g.box(p.x,.22,p.z,.8,.44,.55,cs.caches[cacheId]?[.12,.14,.16]:[.62,.32,.12]);",
         "{const E=cs.caches[cacheId],B=[.17,.19,.2],K=E?[.1,.11,.12]:[.42,.25,.12];g.box(p.x,.05,p.z,.8,.32,.52,K);g.box(p.x,.37,p.z,.84,.07,.56,B);"
         "for(const s of [-1,1]){g.box(p.x+s*.28,.04,p.z,.06,.42,.58,B);g.box(p.x+s*.3,0,p.z,.12,.05,.5,[.08,.08,.09]);g.box(p.x,.29,p.z+s*.275,.16,.06,.03,E?[.1,.1,.1]:[1.6,.75,.12]);}}")
# Le soubassement rattrape la pente entre le relief et le bas du mur : pierre claire plutôt que gris presque noir.
BASE = ("g.quad(...f,normal,[.22,.24,.25]);", "g.quad(...f,normal,[.56,.52,.45]);")
# Mobilier relevé par OpenStreetMap, posé à sa place réelle sur le relief.
POINTS = ("(z.v62SourcePoiIDs??=[]).push(sourceId);return;", "(z.v62SourcePoiIDs??=[]).push(sourceId);window.__SOMA_RUE79__?.point(z,g,pnt,p,sourceId);return;")
# Le chargeur de partie attend déjà carte et relief ; il attend aussi les cellules réelles hors du centre (90 s au plus, sa propre limite).
RESUME = ("&&!!window.__SOMA_SIGHT61__?.ready;\n if(available){window.__SOMA_GEOGRAPHIC_RESUME65__",
          "&&!!window.__SOMA_SIGHT61__?.ready&&document.readyState!=='loading'&&window.__SOMA_AUTOUR79__?.restored!==false;\n if(available){window.__SOMA_GEOGRAPHIC_RESUME65__")
READ = '(async t=>await window.__SOMA_AUTOUR79__?.imported(t)??t)(await %s.text())'
IMPORTS = (("const text=await file.text();parseImport37(text)", "const text=await " + READ % 'file' + ";parseImport37(text)"),
           ("if(f)importText(await f.text())", "if(f)importText(await " + READ % 'f' + ")"),
           ("if(file)importText(await file.text())", "if(file)importText(await " + READ % 'file' + ")"))
# Raccords de voirie : chaque arrivée de cellule relisait toutes les voies de toutes les cellules. Une cellule lue ne change plus : ses bords sont retenus.
SEAMS = ("function seamCandidates(record,side){\n if(!record?.boundsL93||!record.v53Validated)return[];",
         "const seams79=new WeakMap(),made79=new WeakMap();function seamCandidates(record,side){if(!record||typeof record!=='object')return[];let m=seams79.get(record);if(!m)seams79.set(record,m={});return m[side]||=seamsOf79(record,side);}\n"
         "function seamsOf79(record,side){\n if(!record?.boundsL93||!record.v53Validated)return[];")
SYNTH = ("if(!a?.v53Validated||!b?.v53Validated||isSynthetic(a)!==isSynthetic(b))return[];",
         "const made=r=>{let v=made79.get(r);if(v===undefined)made79.set(r,v=isSynthetic(r));return v;};if(!a?.v53Validated||!b?.v53Validated||made(a)!==made(b))return[];")
# Sauvegarde hors du centre : une cellule réelle déchargée en s'éloignant reste un lieu connu. Sans cela, un véhicule conduit ou un objet posé
# là-bas rendait la partie impossible à enregistrer. La position du joueur, elle, exige toujours une cellule chargée.
FAR = r'geo:V52-MC-[EW]\d{2,4}-[NS]\d{2,4}'
KEEP = (("return{edition,zones:set(WORLD.zones),", "const zones=set(WORLD.zones),far79=/^" + FAR + "$/;zones.has=id=>Set.prototype.has.call(zones,id)||typeof id==='string'&&far79.test(id);return{edition,zones,"),
        ("member(q.zone,k.zones,'Position');", "member(q.zone,set(WORLD.zones),'Position');"),
        ("&&/^\\d+$/.test(id.slice(z.length+15))))}", "&&/^\\d+$/.test(id.slice(z.length+15)))||/^" + FAR + "-reinforcement-\\d+$/.test(id))}"))
WINDOWS += (CACHE, BASE, POINTS, RESUME, SEAMS, SYNTH, *IMPORTS, *KEEP)


def patch_html(html, scripts):
    if any(f'id="{sid}"' in html for sid in SCRIPT_IDS):
        raise ValueError('Marseille mesurée v79 déjà appliquée.')
    for owner in OWNERS:
        if html.count(f'id="{owner}"') != 1:
            raise ValueError('Extension requise absente : ' + owner)
    raw = DATA.read_text(encoding='utf-8').strip()
    table = json.loads(raw)
    if table.get('schema') != 'soma-v79/marseille-heights/1' or '<' in raw:
        raise ValueError('Table des hauteurs mesurées invalide.')
    # Les façades mesurées dépassent souvent six niveaux : les fenêtres suivent la hauteur réelle.
    html = replace_once(html, ROWS, ROWS.replace('Math.min(6,', 'Math.min(40,'), 'v79 fenêtres jusqu’en haut')
    for before, after in WINDOWS:
        html = replace_once(html, before, after, 'v79 fenêtres marseillaises')
    blocks = ['<script type="application/json" id="soma-v79-marseille-heights">' + raw + '</script>']
    for name, sid in zip(MODULES, SCRIPT_IDS):
        runtime = scripts.get(name)
        if not isinstance(runtime, str) or not runtime.strip() or '</script' in runtime.lower():
            raise ValueError('Module Marseille v79 invalide : ' + name)
        blocks.append(f'<script id="{sid}">\n{runtime}\n</script>')
    return replace_once(html, '</body>', '\n' + '\n'.join(blocks) + '\n</body>', 'v79 measured Marseille')


def patch_viewer(html, scripts):
    return html
