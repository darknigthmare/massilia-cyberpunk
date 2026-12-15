"""Install centre estimates in the independent viewer after the v78 roof patch."""
from build_v68 import replace_once, rewrite_script

MODULES = ('centre-height-data', 'centre-eaves-data', 'centre-lidar-data', 'rome-partial-data', 'centre-height-core')


def patch_html(html, scripts):
    return html


def geometry(body):
    # The parent owns the OSM height priority, terrain mask, wall and roof
    # generation. Reuse its eaves path, including the IGN source ground.
    patches = (
        ("const meshes=p['soma:mesh53']||[];", "const outline=p['soma:mesh53']||[];"),
        ('counts.unknownFootprintAreaM2+=meshes.reduce', 'counts.unknownFootprintAreaM2+=outline.reduce'),
        ('const eavesReference=referenceAllowed&&ownBinding',
         'const originalEaves=referenceAllowed&&ownBinding'),
        ('const ref=eavesReference||legacyReference?candidate:null;',
         '''const centre=root.__SOMA_CENTRE_HEIGHTS__;
        const additions=referenceAllowed&&!candidate?centre.references(record,p):null;
        for(const extra of additions||[null]){
        const meshes=extra?.mesh?[extra.mesh]:outline;
        const first=!extra||extra===additions[0];
        const eavesReference=originalEaves||!!extra?.ignId;
        const ref=(extra?.surface||extra?.sample)?null:extra||(originalEaves||legacyReference?candidate:null);'''),
        ('const dim=A.roofDimensions(p,F.dimension(p,fallback,ref));if(!dim.valid)continue;',
         '''const originalDim=A.roofDimensions(p,F.dimension(p,fallback,ref));
        const dim=ref?originalDim:centre.adjust(record,p,originalDim,extra);
        if(!dim.valid)continue;'''),
        ("if(dim.heightSource.startsWith('estimated')||dim.heightSource==='procedural-estimate')counts.estimatedBuildings++;",
         "if(first&&(dim.heightSource.startsWith('estimated')||dim.heightSource==='procedural-estimate'))counts.estimatedBuildings++;"),
        # Only after the renderer has verified the existing DEM and its mask.
        ("if(dim.heightSource==='ign-bdtopo-height')counts.ignHeightBuildings++;",
         """if(dim.heightSource==='estimated-lidar-roof'||dim.heightSource==='estimated-partial-lidar'||dim.heightSource==='estimated-lidar-step')base=dim.groundAltitude;
        if(first&&dim.heightSource==='ign-bdtopo-height')counts.ignHeightBuildings++;"""),
        ('}:A.roofPlan(p,dim,canonical);',
         '}:centre.roofPlan(p,dim,extra)??A.roofPlan(p,dim,canonical);'),
        ('A.roofTriangles(triangles,plan,projector)',
         'A.roofTriangles(centre.splitRoof(triangles,plan,projector),plan,projector)'),
        ('if(eavesReference)counts.unsurveyedRoofs++;', 'if(first&&eavesReference)counts.unsurveyedRoofs++;'),
        # A shared edge contributes only the exposed riser of the taller
        # section. Never build internal foundations, windows or duplicate faces.
        ('const ha=base+plan.heightAt(...aa),hb=base+plan.heightAt(...bb),floor=base+dim.minHeight;',
         '''const step=extra?.mesh?centre.adjoiningTop(aa,bb,extra):null;
            const ha=base+plan.heightAt(...aa),hb=base+plan.heightAt(...bb),floor=step??(base+dim.minHeight);
            if(step!==null&&step>=ha)continue;'''),
        ('counts.sourceWallSegments++;', 'if(step!==null)continue;\n            counts.sourceWallSegments++;'),
        ('inspection71.push({start:startVertex71,', '''centre.describe(facts,p,extra);
          inspection71.push({start:startVertex71,'''),
        ('}counts.buildings++;', '}if(first)counts.buildings++;\n        }'),
    )
    for old, new in patches:
        body = replace_once(body, old, new, 'hauteurs et volumes du centre ' + old[:24])
    return body


def inspector(body):
    body = replace_once(body, 'const HEIGHT={', """const HEIGHT={
    'estimated-local-levels':'Estimation selon les niveaux OSM. Médiane des hauteurs à l’égout de 21 bâtiments comparables du centre. Hauteur non relevée ici.',
    'estimated-local-area':'Estimation selon la surface au sol. Médiane des hauteurs à l’égout de 21 bâtiments comparables du centre. Hauteur non relevée ici.',
    'estimated-lidar-step':'Deux surfaces estimées par LiDAR HD IGN 2021. La limite entre les niveaux est interprétée.',
    'estimated-partial-lidar':'Estimation partielle. Une partie de l’emprise reste interprétée. Volume réel incertain, hors du taux de couverture.',
    'estimated-nearby-kiosk':'Estimation à partir d’un seul kiosque voisin (OSM 69135715). La place Castellane a été réaménagée depuis le LiDAR de 2021. Hauteur réelle inconnue.',
    'estimated-transit-shelter':'Hauteur indicative d’un abri de transport, sans mesure disponible.',
    'estimated-lidar-roof':'Estimation par LiDAR HD IGN 2021. Surface médiane du toit au-dessus du terrain. Égout et faîtage inconnus.',
    'estimated-lidar-shelter':'Abri estimé sous les arbres. Les retours LiDAR sont classés en végétation haute. Attribution incertaine.',
    """, 'distinguer les estimations des mesures')
    body = replace_once(body, "row(s.heightKind==='eaves'?",
        "row(s.partial78?.patch?'Hauteur médiane du groupe dominant':s.heightKind==='lidar-median'?'Hauteur médiane du modèle':s.heightKind==='eaves'?",
        'hauteur médiane sous pente')
    body = replace_once(body, "row('Toiture',s.roof.displayedShape",
        """if(s.lidar78?.plane){
          const r=s.lidar78.plane;
          const slope=sign=>Math.round(100*Math.hypot((r.tiltX??0)+sign*r.dx,(r.tiltY??0)+sign*r.dy))+' %';
          const detail=r.tiltX==null?slope(1):slope(1)+' et '+slope(-1);
          row('Toiture',(s.lidar78.gabled?'Deux pans estimés par LiDAR · ':'Pan estimé par LiDAR · ')+detail,
            'Du point bas à '+number(r.low)+' NGF au point haut à '+number(r.high)+
            ' NGF. Écart sur les mailles de contrôle au 95ᵉ percentile de '+Math.round(r.heldP95*100)+' cm. Forme non certifiée.');
        }else if(s.partial78?.patch){
          row('Toiture','Un pan et un prolongement plat',
            'Pente estimée sur '+s.partial78.patch.area.toLocaleString('fr-FR',{maximumFractionDigits:2})+
            ' m². La limite entre les deux surfaces reste incertaine.');
        }else row('Toiture',s.roof.displayedShape""", 'pente ajustée au nuage de points')
    body = replace_once(body, "row('Base du modèle · NGF',",
        """if(s.ign78)row('IGN BD TOPO',s.ign78.id,
          (s.ign78.parts>1?'Un des six volumes interprétés dans le contour OSM. Recouvrement global ':
            s.ign78.registration?'Recouvrement après recalage local ':'Recouvrement des emprises ')+
          (s.ign78.iou*100).toFixed(2)+' % (intersection sur union).');
        if(s.ign78?.registration){
          const r=s.ign78.registration;
          row('Recalage local',number(Math.hypot(r.dx,r.dy))+' · '+r.controls.length+' témoins',
            'Recouvrement initial de '+(r.originalIoU*100).toFixed(1)+' %. Contour OSM conservé. '+
            'Altitude IGN par '+r.method.toLowerCase()+', précision indiquée de '+number(r.precision)+'.');
        }
        if(s.lidar78?.wing!=null)row('Volumes du Camas',s.lidar78.wing?'Aile basse':'Corps principal',
          'Deux altitudes médianes de toit. Limite estimée dans le prolongement du mur du décroché OSM.');
        if(s.lidar78)row('Surface LiDAR · NGF',number(s.lidar78.topNGF),
          s.lidar78.points+' retours classés en bâtiment. '+(s.lidar78.direct?'Enveloppe des points sur ':'Mailles retenues sur ')+
          s.lidar78.coverage+' % de la zone intérieure. Écart P90–P10 de '+number(s.lidar78.spread)+'.');
        if(s.step78){
          const r=s.step78;
          row('Toiture à deux niveaux',r.level?'Pan haut · '+Math.round(100*Math.hypot(r.dx,r.dy))+' %':'Partie basse',
            r.points+' points sur cette surface. Hauteur médiane du toit à '+number(r.topNGF)+' NGF. '+
            r.checked+' sur '+r.total+' points à 30 cm ou moins en contrôle par bande. '+
            'La position de la marche reste incertaine, avec des écarts de hauteur de plus de 2 m à proximité.');
        }
        if(s.partial78){
          const r=s.partial78;
          row('Indice LiDAR partiel',number(r.topNGF)+' NGF',
            r.points+' retours sur '+r.totalPoints+' retenus '+(r.patch?'pour la médiane ':'')+
            'dans '+r.stripCount+' bandes de vol. '+
            'Enveloppe sur '+r.coverage+' % de la zone intérieure. Autres hauteurs possibles.');
          if(r.adjacent)row('Toit mitoyen',r.rejected+' retours écartés',
            'La pente haute se prolonge sur le voisin '+r.adjacent+'. Médiane des '+r.gridCells+
            ' mailles du groupe bas étendue au contour. Attribution incertaine.');
          if(r.patch){
            const t=r.patch;
            row('Pan partiel',Math.round(100*Math.hypot(t.dx,t.dy))+' %',
              t.points+' points de classe bâtiment sur '+t.totalPoints+' dans la partie inclinée. '+
              'Le reste du toit est prolongé à plat, sans mesure de pente fiable.');
          }
        }
        if(s.canopy78)row('Indice LiDAR · classe 5',s.canopy78.points+' retours',
          'Deux bandes de vol. Enveloppe des points sur '+Math.round(100*s.canopy78.coverage)+' % de l’abri. Hauteur non certifiée.');
        row('Base du modèle · NGF',""", 'indices IGN et interprétation')
    body = replace_once(body, "s.baseQuality==='matched-source-base'?",
        """s.baseQuality==='derived-lidar-dtm'?'Médiane du terrain IGN LiDAR HD sous les points retenus.':
        s.baseQuality==='matched-source-base'?""", 'distinguer le terrain LiDAR')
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
