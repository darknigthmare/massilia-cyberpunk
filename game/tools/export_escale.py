#!/usr/bin/env python3
"""Build a single offline Escale page from the same assets as the campaign."""
import argparse
from base64 import b64encode
import hashlib
import json
import os
from pathlib import Path
import sys
import tempfile

GAME = Path(__file__).resolve().parents[1]
if __name__ == '__main__':
    sys.path.insert(0, str(GAME))

import build_v78
from tools import v78_cigale as cigale
from tools import v78_rade_region as region

SIGNATURE = '<!doctype html>\n<!-- Massilia Escale · export autonome v78 -->\n'


def native_code():
    parent = build_v78.B77.OUTPUT.read_bytes()
    if hashlib.sha256(parent).hexdigest() != build_v78.PARENT_SHA256:
        raise ValueError('Le parent v77 ne correspond pas à son empreinte gelée.')
    source = parent.decode('utf-8')
    start = source.index('const M4={')
    parts = [source[start:source.index('class Geo{', start)]]
    for key in ('VEHICLE_SPECS', 'WEAPONS', 'VEHICLE_MODELS', 'VEHICLE_TYPE_LABELS',
                'FLYING_VEHICLE_KINDS', 'WATER_VEHICLE_KINDS'):
        start = source.index('const ' + key + '=')
        snippet = source[start:source.index(';', start) + 1]
        # Only the campaign's legacy weapon renderer consumes this colour.
        if key == 'WEAPONS':
            snippet = snippet.replace('.map(w=>({...w,c:C.hex(w.col)}))', '')
        parts.append(snippet)
    return '\n'.join(parts)


def document():
    css = (region.DATA / 'terminal.css').read_text(encoding='utf-8')
    start = css.index('/* Interactive campaign atelier.')
    studio = css[start:css.index('/* Leave the silhouette', start)]
    if '</style' in studio.lower():
        raise ValueError('Feuille de style invalide.')
    dusk = b64encode(cigale.BACKGROUND.read_bytes()).decode('ascii')
    return SIGNATURE + """<html lang="fr"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Massilia · Escale 0.78</title>
""" + cigale.INPUT_GATE + """
<style>
body{--edge:6%;margin:0;color:#fffbef;background:#05111e;font:16px/1.55 system-ui,sans-serif}
#start{padding:clamp(34px,8vh,115px) var(--edge) 44px;background:linear-gradient(90deg,#021325eb,#0515260d),
 linear-gradient(0deg,#05111e,transparent 58%),url(data:image/webp;base64,""" + dusk + """) center / cover}
#start small{color:#7bffe1;font:700 14px monospace;letter-spacing:.18em}
#start h1{font:900 clamp(58px,11vw,156px)/.98 Arial,sans-serif;text-transform:uppercase;letter-spacing:-.05em;margin:.18em 0}
#start p{max-width:42ch;font-size:clamp(17px,2vw,22px);text-shadow:0 2px 6px #000}
#boot{display:flex;flex-wrap:wrap;gap:12px;margin:32px 0}
body nav#boot button:is(#escale-open78,#cigale-preview){position:static;min-height:48px}
#boot button:focus-visible,summary:focus-visible,a:focus-visible{outline:2px solid #ffc173;outline-offset:4px}
#guide{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:32px;padding:0 var(--edge) 50px}
#guide h2,#guide summary{color:#76f6d5;font:700 15px monospace;letter-spacing:.1em;text-transform:uppercase;margin:0 0 15px}
#guide p{color:#c3d4dc;margin:8px 0}#guide b{color:#ffd39d}#guide a{color:#97f9e2}
#guide summary{cursor:pointer}#guide details{font-size:14px}
""" + studio + """
</style></head>
<body><main>
<section id="start">
<small>SOMA　//　MASSILIA　2197</small>
<h1>Escale</h1>
<p>92 communes, 92 colis, 92 balises. Livrez les messages à moto, en coupé ou à pied. Ouvrez la carte avec M pour partir en reconnaissance.</p>
<nav id="boot" aria-label="Lancer le jeu ou visiter l’atelier"></nav>
<noscript>Activez JavaScript dans un navigateur compatible WebGL 2 pour lancer Escale.</noscript>
</section>
<section id="guide" aria-label="Guide de jeu et crédits">
<div><h2>Sur la route</h2>
<p><b>ZQSD, WASD ou flèches</b> pour avancer et tourner. Accélérez avec <b>Maj</b> et freinez avec <b>Espace</b>.</p>
<p>Faites glisser la vue pour regarder autour de vous. À l’arrêt, appuyez sur <b>V</b> pour changer de véhicule. Maintenez <b>C</b> en roulant pour regarder derrière vous.</p>
<p>À pied ou au volant, une patrouille peut vous suivre dans une rue adjacente après un signalement en véhicule.</p></div>
<div><h2>Votre livraison</h2>
<p>À l’arrêt, appuyez sur <b>E</b> pour prendre le colis. Franchissez les repères dans l’ordre et arrêtez-vous à l’arrivée pour le remettre avec <b>E</b>.</p>
<p>À l’approche d’un feu, ralentissez et arrêtez-vous avant le trait blanc au rouge. Si une patrouille demande un contrôle, restez à l’arrêt trois secondes. <b>Son</b> active le moteur et les alertes.</p>
<p><b>H</b> pour saluer ou klaxonner. <b>Échap</b> ou <b>M</b> pour ouvrir la carte, le choix de commune et les repères personnels. <b>R</b> relance le parcours. Vos meilleurs temps restent sur cet appareil si le stockage est disponible.</p></div>
<div><h2>Radio libre et balises</h2>
<p>En livraison, approchez deux passants violets et recueillez leurs témoignages à l’arrêt avec <b>F</b>. Après remise du colis, leurs deux répliques se relisent sur la carte de la commune.</p>
<p>Dans <b>M → Balise à pied</b>, choisissez <b>Agrandir la station S</b> pour distinguer votre point de relevé du lieu OSM. À l’arrêt, utilisez <b>E</b> en S puis au dépôt B.</p></div>
<details open><summary>Carte et crédits</summary>
<p>Les missions sont fictives. Relief de surface échantillonné à 100 m, hauteurs partielles et décors interprétés. Le profil de livraison indique le sol IGN RGE ALTI sous le trajet. Un pont peut être au-dessus de ce terrain.</p>
<p>© <a href="https://www.openstreetmap.org/copyright">contributeurs OpenStreetMap</a>.
Extrait Geofabrik du 19 décembre 2026. Base dérivée sous <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL 1.0</a>.</p>
<p>Hauteurs du bâti issues de la BDNB Open 2026-02.b du CSTB et de la BD TOPO IGN v3.5 des 15 décembre 2025 et 15 septembre 2026.
<a href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/">Licence Ouverte 2.0</a>.</p>
<p lang="en">Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS by the European Union and ESA. All rights reserved.</p>
</details>
</section></main>
"""


def write_page(out):
    meta = json.loads(region.metadata())
    scripts = {key: (GAME / 'src/v78' / (key + '.js')).read_text(encoding='utf-8')
               for key in cigale.MODULES}
    program = native_code() + '\n' + cigale.runtime(scripts)
    out.write(document().encode())
    for key in ('grid', 'roads', 'buildings', 'heights'):
        record = meta[key]
        payload = (region.DATA / record['file']).read_bytes()
        if hashlib.sha256(payload).hexdigest() != record['sha256']:
            raise ValueError('Données modifiées pendant l’export.')
        out.write(f'<script type="application/octet-stream" id="{record["file"]}">'.encode())
        out.write(b64encode(payload))
        out.write(b'</script>\n')
    out.write(('<script>\n' + program + """
window.addEventListener('DOMContentLoaded',()=>{
  document.querySelector('#cigale-studio [data-garage]').textContent='Escale · V pour changer de véhicule';
  window.MassiliaEscale78.open('13055');
},{once:true});
</script></body></html>
""").encode())


def export(output):
    target = Path(output).absolute()
    if target.suffix.lower() != '.html' or target.is_symlink() or target.resolve().is_relative_to(GAME):
        raise ValueError('Choisissez un fichier HTML hors du dossier game.')
    if target.exists():
        with target.open('rb') as previous:
            if previous.read(len(SIGNATURE.encode())) != SIGNATURE.encode():
                raise ValueError('Le fichier existant n’est pas un export Escale.')
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as out:
        temporary = Path(out.name)
        try:
            write_page(out)
            out.close()
            os.replace(temporary, target)
        finally:
            temporary.unlink(missing_ok=True)
    return target


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='Fichier HTML autonome à produire')
    page = export(parser.parse_args().output)
    print(f'{page} · {page.stat().st_size} octets')
