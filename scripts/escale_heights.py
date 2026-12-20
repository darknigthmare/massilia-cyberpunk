"""Reproduce the v78 height layer on Linux with Python 3.11+, g++ and GEOS C.

For each of 13, 83 and 84, extract csv/batiment_construction.csv from the
CSTB departmental CSV archive and save it as 13.csv, 83.csv or 84.csv.
Archive links and checksums are recorded in game/data/v78/escale-heights.json.
Run python3 scripts/escale_heights.py /path/to/csvs for the BDNB pass only.
Add --ign-dir /path/to/ign for the combined layer. The IGN directory contains
013/BATIMENT.{shp,shx,dbf,prj,cpg} and likewise for departments 083 and 084,
from the September 2026 BDTOPO 3-5 Lambert-93 shapefiles (BATI theme). GDAL's
ogr2ogr utility is only needed for this second pass. After the one-to-one
matches it can assign a common IGN height to a contiguous partition of OSM
footprints with no other height or level information. No runtime download.
"""
import argparse
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import struct
import subprocess
import tempfile

DATA = Path(__file__).resolve().parents[1] / 'game/data/v78'
BASE = 'https://open-data.s3.fr-par.scw.cloud/bdnb_millesime_2026-02-b/'
FOOTPRINT_SHA = '7bd703ba4fa77858a27e70782292344f692068e16b388652dde4929fa0147769'
# SHA-256 values of the published archive and the extracted file respectively.
SOURCES = {
    '13': ('31bbe46ef5a288bb6f6db6ecf680dfba88128689b4dafcb6b6f0b1a2dc0dbe38',
           'f15f0b56642bdf028570b85311d3045ebf4d8984c60f0d14a017cc2d9c782e4f'),
    '83': ('944aa97cbb52b3834cd7298cdaca3ebd11864d3464de47431fce64980e129d17',
           'ed416c156886e54e9d180fe61503def70e10070c1df68374f8867cc3a99d58bd'),
    '84': ('e65edc4c2e548ce0910ce231bc0662c24e5da73636f06b583e043b0efdba322e',
           'c05289ea40020a800f34f77e5c05de51b90f6321b794977db9d1fa3b0befbd3a')
}

IGN_DIGESTS = {
    '013': {
        'cpg': '3ad3031f5503a4404af825262ee8232cc04d4ea6683d42c5dd0a2f2a27ac9824',
        'dbf': '0aaf90090ba97609c317c3840564923dc2bed98e0d2cd033363e15eb6f2e04ec',
        'prj': '88fd73ff8b13e826726f33a6da48f15dd720da8dcbb4c135b60918a21325e505',
        'shp': '530663e705a372c871cbca3073a6c8e8186675e42281387d056235ef33dc3853',
        'shx': 'cf0ab15e371d54bc4eeac320affc1ba41a0d8ed6d32a098ae2599a8369d1ca39'
    },
    '083': {
        'cpg': '3ad3031f5503a4404af825262ee8232cc04d4ea6683d42c5dd0a2f2a27ac9824',
        'dbf': '24a113d118297da56324b23951e5504246e6601bef3d7e542538c924950d43d2',
        'prj': '88fd73ff8b13e826726f33a6da48f15dd720da8dcbb4c135b60918a21325e505',
        'shp': 'bcd4741a7c2fa541defdf169d12051ac128d3df04cb542a0b8cb21478a4651b4',
        'shx': '2c68150b37c3d9774b6ca93390fd47471668876921c863d09e6766477683124a'
    },
    '084': {
        'cpg': '3ad3031f5503a4404af825262ee8232cc04d4ea6683d42c5dd0a2f2a27ac9824',
        'dbf': 'c1001a69eea06a67cfc10d500995d85268ca34bd9ac958980c434710a79778cd',
        'prj': '88fd73ff8b13e826726f33a6da48f15dd720da8dcbb4c135b60918a21325e505',
        'shp': '496c300c5ba7e9513ef5778f8fc16ca0341357a3c263c4a6bf3e93c9d098206b',
        'shx': '91e9190945cc732e43de1e2ee69fa2b5bb844b5e1327611423211f1427c07861'
    }
}
IGN_BASE = 'https://data.geopf.fr/telechargement/download/BDTOPO/'


def ign_sources():
    items = []
    for dep, files in IGN_DIGESTS.items():
        name = f'BDTOPO_3-5_TOUSTHEMES_SHP_LAMB93_D{dep}_2026-09-15'
        items.append(dict(department=dep, url=f'{IGN_BASE}{name}/{name}.7z',
                          layer='BATI/BATIMENT', fileSha256=files))
    return items


def export_ign(folder, work):
    # The envelope includes the full Rade grid plus more than the maximum
    # int16 offset of a local decimetre ring. Select features, never clip.
    paths = []
    for dep, files in IGN_DIGESTS.items():
        for ext, digest in files.items():
            with (folder / dep / f'BATIMENT.{ext}').open('rb') as f:
                if hashlib.file_digest(f, 'sha256').hexdigest() != digest:
                    raise ValueError(f'Empreinte IGN incorrecte, {dep} BATIMENT.{ext}')
        target = work / f'{dep}.csv'
        subprocess.run(['ogr2ogr', '-f', 'CSV', target, folder / dep / 'BATIMENT.shp',
                        '-dim', 'XY', '-lco', 'GEOMETRY=AS_WKT', '-lco', 'SEPARATOR=SEMICOLON',
                        '-select', 'ID,HAUTEUR,ETAT,ACQU_ALTI,PREC_ALTI',
                        '-spat', '836000', '6225000', '934000', '6306000'], check=True)
        paths.append(target)
    return paths


def merge(base, source, extra, supplement):
    """Combine the disjoint streams with BDNB priority in original record order."""
    if len(base) != len(extra) or len(base) != source['buildings'] * 2:
        raise ValueError('Longueurs de flux incompatibles')
    for key in ('buildings', 'explicitOSM', 'geos'):
        if source[key] != supplement[key]:
            raise ValueError(f'Passes incompatibles pour {key}')
    raw = bytearray(base)
    for i, (height,) in enumerate(struct.iter_unpack('<H', extra)):
        if height:
            if raw[2*i] or raw[2*i+1]:
                raise ValueError('Conflit entre BDNB et IGN')
            struct.pack_into('<H', raw, 2*i, height)
    stats = dict(source)
    for key in ('matched', 'matchedLevels', 'matchedEstimated', 'overlays',
                'eligiblePairs', 'ambiguousOSM', 'excludedRows', 'sourceRows', 'invalidGeometry'):
        stats[key] = source[key] + supplement[key]
        stats[key+'BDNB'] = source[key]
        stats[key+'IGN'] = supplement[key]
    for key, value in supplement.items():
        if key.startswith('ign') or key == 'ambiguousIGN':
            stats[key] = value
    # Fragments count as attributed OSM footprints, not as independent
    # height observations. Keep both denominators in the public report.
    groups, parts = stats['ignPartitions'], stats['ignFragments']
    if not 2 * groups <= parts <= min(16 * groups, stats['matchedEstimatedIGN']):
        raise ValueError('Décompte des partitions IGN incohérent')
    stats['ignDirectMatches'] = stats['matchedIGN'] - parts
    stats['ignPartitionRule'] = dict(minimumCoverageEach=.90, minParts=2, maxParts=16,
                                     contiguous=True, disjointInteriors=True, missingOSMLevels=True)
    stats['ignSources'] = ign_sources()
    stats['ignEdition'] = 'IGN BD TOPO 3.5, 2026-09-15, BATIMENT.HAUTEUR'
    stats['ignSelection'] = 'ETAT = En service, HAUTEUR > 0, ACQU_ALTI ≠ Pas de Z'
    stats['priority'] = ['OSM height', 'BDNB', 'IGN', 'OSM building:levels', 'default']
    return bytes(raw), stats



def inputs(folder):
    for dep, (_, digest) in SOURCES.items():
        with (folder / f'{dep}.csv').open('rb') as f:
            if hashlib.file_digest(f, 'sha256').hexdigest() != digest:
                raise ValueError(f'Empreinte CSV BDNB incorrecte, département {dep}')
    meta = json.loads((DATA / 'rade-region.json').read_bytes())
    layer = (DATA / 'rade-buildings.bin').read_bytes()
    if (hashlib.sha256(layer).hexdigest() != FOOTPRINT_SHA or
            meta['buildings']['sha256'] != FOOTPRINT_SHA or meta['crs'] != 'EPSG:2154' or
            (meta['west'], meta['north']) != (840000, 6300000)):
        raise ValueError('Flux ou référentiel régional incompatible')
    return meta, gzip.decompress(layer)


def check_alignment(footprints, raw, stats):
    """Independently walk the renderer's little-endian records and enforce priorities."""
    pos = count = levels = estimated = explicit = 0
    while pos < len(footprints):
        end = pos + 6 + struct.unpack_from('<I', footprints, pos + 2)[0]
        pos += 6
        while pos < end:
            prior, points, faces = struct.unpack_from('<hBB', footprints, pos + 4)
            height, = struct.unpack_from('<H', raw, count * 2)
            if prior > 0:
                if height:
                    raise ValueError('Une hauteur OSM explicite serait remplacée')
                explicit += 1
            elif height:
                if prior < 0:
                    levels += 1
                else:
                    estimated += 1
            pos += 8 + points * 4 + faces * 3
            count += 1
        if pos != end:
            raise ValueError('Bloc tronqué')
    if (len(raw) != count * 2 or count != stats['buildings'] or explicit != stats['explicitOSM']
            or levels != stats['matchedLevels'] or estimated != stats['matchedEstimated']
            or levels + estimated != stats['matched']):
        raise ValueError('Désalignement des hauteurs et des emprises')


def package(inputs_data, output, raw, stats):
    meta, footprints = inputs_data
    check_alignment(footprints, raw, stats)
    if stats['buildings'] != meta['stats']['buildings'] or stats['explicitOSM'] != meta['stats']['height']:
        raise ValueError('Le bilan des hauteurs diverge du catalogue régional')
    buffer = io.BytesIO()
    with gzip.GzipFile(filename='', mode='wb', fileobj=buffer, compresslevel=9, mtime=0) as f:
        f.write(raw)
    packed = buffer.getvalue()
    sources = []
    for dep, (archive, csv) in SOURCES.items():
        stem = f'millesime_2026-02-b_dep{dep}'
        sources.append(dict(department=dep, url=f'{BASE}{stem}/open_data_{stem}_csv.zip',
                            publishedZipSha256=archive, member='csv/batiment_construction.csv', csvSha256=csv))
    info = dict(schema=1, file='escale-heights.bin', bytes=len(packed), rawBytes=len(raw),
                sha256=hashlib.sha256(packed).hexdigest(), sourceBuildingsSha256=FOOTPRINT_SHA, **stats,
                encoding='gzip uint16le', unit='dm', missing=0, crs='EPSG:2154', minimumCoverageEach=.80,
                product='CSTB, BDNB Open 2026-02.b, batiment_construction.hauteur',
                origin='IGN BD TOPO v3.5, 2025-12-15, géométries retraitées par le CSTB',
                dictionary=BASE + 'millesime_2026-02-b_doc/documentation.xlsx',
                dictionarySha256='965decd64d4ddbf737e7b708ca003dedcf0126435615e3bd4a086078d07e13ae',
                sources=sources, licence='Licence Ouverte 2.0',
                licenceUrl='https://www.etalab.gouv.fr/licence-ouverte-open-licence/',
                footprints='© contributeurs OpenStreetMap, Geofabrik 2026-12-19',
                derivedDatabaseLicence='https://opendatacommons.org/licenses/odbl/1-0/')
    if 'matchedIGN' in info:
        info['product'] += ' + IGN BD TOPO 3.5 BATIMENT.HAUTEUR'
    output.mkdir(parents=True, exist_ok=True)
    (output / info['file']).write_bytes(packed)
    (output / 'escale-heights.json').write_text(
        json.dumps(info, ensure_ascii=False, indent=2, allow_nan=False) + '\n', encoding='utf-8')
    print(f"{info['matched']} hauteurs sur {info['buildings']} emprises, {info['bytes']} octets")


def generate(folder, output, jobs, ign_dir=None):
    data = inputs(folder)
    with tempfile.TemporaryDirectory() as work:
        work = Path(work)
        exe, source, codes, result = [work / name for name in ('join', 'buildings', 'codes', 'raw')]
        source.write_bytes(data[1])
        codes.write_text(''.join(f"{r['code']}\n" for r in data[0]['anchors']), encoding='ascii')
        subprocess.run(['g++', '-std=c++17', '-O3', '-fopenmp', Path(__file__).with_suffix('.cpp'),
                        '-l:libgeos_c.so.1', '-o', exe], check=True)
        args = [exe, source, codes, result, *(folder / f'{dep}.csv' for dep in SOURCES)]
        env = dict(os.environ, OMP_NUM_THREADS=str(jobs))
        stats = json.loads(subprocess.check_output(args, env=env))
        raw = result.read_bytes()
        if ign_dir:
            extra = work / 'IGN.raw'
            args = [exe, source, codes, extra, *export_ign(ign_dir, work), result]
            supplement = json.loads(subprocess.check_output(args, env=env))
            raw, stats = merge(raw, stats, extra.read_bytes(), supplement)
        package(data, output, raw, stats)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('--output', type=Path, default=DATA)
    parser.add_argument('--jobs', type=int, default=3)
    parser.add_argument('--ign-dir', type=Path)
    args = parser.parse_args()
    generate(args.source, args.output, args.jobs, args.ign_dir)
