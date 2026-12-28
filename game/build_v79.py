#!/usr/bin/env python3
"""Build edition 0.79 over the verified, unchanged 0.78 sources and world."""
from __future__ import annotations

import argparse
import hashlib
import importlib
import json
import os
from pathlib import Path
import re
import tempfile

import build_v78 as B78
from build_v68 import replace_once, rewrite_script

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / 'SOMA_MASSILIA_URBAIN_v0_79.html'
REPORT = ROOT / 'data/v79/BUILD_REPORT.json'
PARENT_SHA256 = 'e550b4ed050a953b9a5f19180f451299d79ecd9e9c4eba4e2906fcbd16dd2af1'
VERSION = '0.79.0'
EXTENSIONS = ('tools.v79_codex', 'tools.v79_cyberspace', 'tools.v79_factions', 'tools.v79_billboards',
              'tools.v79_bible', 'tools.v79_netrun', 'tools.v79_soma', 'tools.v79_act4',
              'tools.v79_landmarks', 'tools.v79_arcade', 'tools.v79_hikari',
              'tools.v79_arsenal', 'tools.v79_operations', 'tools.v79_people', 'tools.v79_workshop',
              'tools.v79_combat', 'tools.v79_garage', 'tools.v79_bonds', 'tools.v79_places', 'tools.v79_venue', 'tools.v79_spaces',
              'tools.v79_world', 'tools.v79_audio', 'tools.v79_perf',
              'tools.v79_marseille', 'tools.v79_city', 'tools.v79_i18n')
FROZEN_PARENT_SOURCES = {
    **B78.FROZEN_PARENT_SOURCES,
    'build_v78.py': 'c0a6d0efb535825dc008956fff31723ce319f499db4c6d54782740990934927c',
    'tools/build_metropole_viewer_v78.py': 'b686bb2a65fe62d94ce8f091ec6a07ffe384e667d6f6810bdb455d334528f3e6',
    'tools/serve_v78.py': 'a13c8c80ae4002e356336042cc2a0ab8b85521132da1c6ba3f176b488809319e',
    'tools/launch_cache_v78.py': '112248208cb0869b1387cb5350e70994f8a64dd547dd45567fd798845cbf9927',
    'tools/v78_architecture.py': 'bf39f2bb4d748af6a04f88dec6b8f084e7c46bad30a6e78b25a46061da178789',
    'tools/v78_missions.py': '9f4ce313847dab0de4eb14b3e6b52418992f8483a51ab232906f5480aad43c17',
    'tools/v78_combat.py': '4661a8e26a037f470a177e461c958f539adaf5f4e681d0b35dfa02d368740dc3',
    'tools/v78_world.py': '71e2ad3136e52366f0eed539cf8744115c1841114678f096d77e31d9a67dab50',
    'src/v78/architecture-roof-core.js': '24c98ce08afcd8c561037ba60d4067185473c49461b55c492ea2be8d4c1bb0e1',
    'src/v78/combat-chamber-runtime.js': '8dc107f5da61aee78729bbc032f29e914cb4112fff4cba5e791ac5547fcb5da6',
    'src/v78/missions-runtime.js': 'bea8787f8f4d96be76f833aff10688729a43ed65fdedc80112e3577a328e810f',
    'src/v78/world-transaction-runtime.js': 'cf9f41e9a3d5fbc1882f7aff26ee75fe8843e0e59e102f1ad90bbaf7e8e13515',
}
V79_TOOLS = ('build_v79.py', 'tools/build_metropole_viewer_v79.py', 'tools/serve_v79.py', 'tools/launch_cache_v79.py',
             *(name.replace('.', '/') + '.py' for name in EXTENSIONS))
SOURCE_DATA = ('art/prompts.json', 'art/illustrations/manifest.json', 'art/models/manifest.json',
               'art/marseille/manifest.json', 'data/v79/marseille-heights.json')
ORIGINAL_ROOT_FILES = frozenset({
    'LANCER_JEU.cmd', 'MANIFEST_v67.json', 'README.md', 'README_v67.md',
    'RECONSTRUIRE_JEU.cmd', 'SOMA_MASSILIA_AUDIT_COMPLET_v0_67.md',
    'SOMA_MASSILIA_CHANGELOG_v0_67.md', 'SOMA_MASSILIA_RAPPORT_v0_67.html',
    'SOMA_MASSILIA_URBAIN_v0_67.html', 'SOMA_MASSILIA_VERIFICATION_v0_67.txt',
    'VERIFIER_ARCHIVE.cmd', 'build.py',
})


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fingerprint(path):
    return B78.fingerprint(Path(path))


def source_path(relative):
    """Keep declared generation inputs inside the source tree without links."""
    relative = Path(relative)
    path = ROOT / relative
    if (relative.is_absolute() or '..' in relative.parts or not path.resolve().is_relative_to(ROOT.resolve()) or
            any((ROOT / Path(*relative.parts[:index])).is_symlink()
                for index in range(1, len(relative.parts) + 1))):
        raise ValueError('Chemin de source 0.79 invalide : ' + str(relative))
    return path


def extensions():
    """All extensions are required; a missing feature is a build error."""
    return tuple(importlib.import_module(name) for name in EXTENSIONS)


def module_names():
    names = []
    for extension in extensions():
        declared = extension.MODULES
        if not isinstance(declared, (tuple, list)) or not declared:
            raise ValueError('Déclaration de modules 0.79 vide ou invalide.')
        for name in declared:
            if not isinstance(name, str) or not re.fullmatch(r'[a-z][a-z0-9-]*', name) or name in names:
                raise ValueError('Nom de module 0.79 invalide ou dupliqué.')
            names.append(name)
    return tuple(names)


def inputs():
    frozen = {relative: fingerprint(source_path(relative)) for relative in FROZEN_PARENT_SOURCES}
    for relative, found in frozen.items():
        if found['sha256'] != FROZEN_PARENT_SOURCES[relative]:
            raise ValueError('Source parent gelée différente : ' + relative)
    parent = B78.inputs()
    names = module_names()
    sources = (*V79_TOOLS, *(f'src/v79/{name}.js' for name in names), *SOURCE_DATA)
    return {'parentInputs': parent, 'frozenParentSources': frozen, 'modules79': list(names),
            'sources79': {relative: fingerprint(source_path(relative)) for relative in sources}}


def source_scripts(snapshot):
    scripts = {}
    for name in snapshot['modules79']:
        if not isinstance(name, str) or not re.fullmatch(r'[a-z][a-z0-9-]*', name) or name in scripts:
            raise ValueError('Nom de module 0.79 invalide ou dupliqué.')
        relative = f'src/v79/{name}.js'
        expected = snapshot['sources79'][relative]
        if expected['bytes'] > 2 * 1024 * 1024:
            raise ValueError('Module 0.79 trop volumineux : ' + name)
        with source_path(relative).open('rb') as stream:
            raw = stream.read(2 * 1024 * 1024 + 1)
        if len(raw) != expected['bytes'] or digest(raw) != expected['sha256']:
            raise ValueError('Module 0.79 modifié pendant la lecture : ' + name)
        text = raw.decode('utf-8')
        if not text.strip() or '</script' in text.lower():
            raise ValueError('Contenu de script 0.79 vide ou fermeture interdite : ' + name)
        scripts[name] = text
    return scripts


EDITION_RUNTIME = r'''(function(root){
  'use strict';
  function setup(){
    if(!root.__SOMA_V70__?.ready||!root.__SOMA_V78__?.ready){setTimeout(setup,100);return;}
    const version='0.79.0';
    root.__SOMA_V79__=Object.freeze({version,ready:true,ephemeral:true,newGeographicCells:0,
      snapshot:()=>({version,ephemeral:true,newGeographicCells:0})});
    root.__SOMA__.version=version;
    document.title='SOMA//MASSILIA 0.79 — Marseille augmentée';
    for(const selector of ['.v34-edition span','.topbar .brand small']){
      const item=document.querySelector(selector);if(item)item.textContent='0.79';
    }
  }
  setup();
})(window);'''


def patch_edition(html):
    if 'id="soma-v79-edition"' in html:
        raise ValueError('Édition 0.79 déjà appliquée.')
    html = rewrite_script(html, 'soma-v69-world-runtime', lambda value: replace_once(value,
        "button.onclick=()=>location.assign('metropole-viewer-v78.html');",
        "button.onclick=()=>location.assign('metropole-viewer-v79.html');",
        'vrai bouton de survol 0.79'))
    # Historical map runtimes contain SVG <title> strings inside body scripts.
    # Only the document head owns the browser's title.
    head = re.search(r'<head>[\s\S]*?</head>', html)
    if head is None:
        raise ValueError('En-tête parent absent.')
    titles = list(re.finditer(r'<title>[\s\S]*?</title>', head[0]))
    if len(titles) != 1:
        raise ValueError('Titre parent absent ou dupliqué.')
    html = replace_once(html, titles[0][0],
                        '<title>SOMA//MASSILIA 0.79 — Marseille augmentée</title>', 'titre 0.79')
    return replace_once(html, '</body>',
        '\n<script id="soma-v79-edition">\n' + EDITION_RUNTIME + '\n</script>\n</body>',
        'version publique après les adaptateurs 0.78 et 0.79')


def patch_html(html, scripts):
    for extension in extensions():
        html = extension.patch_html(html, scripts)
    return declare_encoding(patch_edition(html))


def declare_encoding(html):
    """Le navigateur cherche l'encodage dans les 1 024 premiers octets ; celui du parent arrive après 9,6 Mo et des noms s'affichaient mal."""
    return replace_once(html, '<html lang="fr">\n<head>\n', '<html lang="fr">\n<head>\n<meta charset="utf-8">\n', 'v79 encodage en tête')


def illustration_report():
    """AI-generated art served beside the HTML; checked against its manifest."""
    manifest = json.loads(source_path('art/illustrations/manifest.json').read_text(encoding='utf-8'))
    for name, entry in manifest.items():
        if entry.get('file') != name + '.webp' or not re.fullmatch(r'[a-z0-9-]+', name):
            raise ValueError('Entrée d’illustration invalide : ' + name)
        if fingerprint(source_path('art/illustrations/' + entry['file']))['sha256'] != entry['sha256']:
            raise ValueError('Illustration différente de son manifeste : ' + name)
    return {'count': len(manifest), 'generated': True, 'interpretation': True,
            'kinds': sorted({entry['kind'] for entry in manifest.values()})}


def model_report():
    """Characters, plush toys and clips (AI-generated) and city models (sculpted locally), checked against the manifest."""
    manifest = json.loads(source_path('art/models/manifest.json').read_text(encoding='utf-8'))
    files, local = manifest['files'], manifest.get('sculpted', {}).get('files', [])
    if not set(local) <= set(files):
        raise ValueError('Modèle sculpté absent du manifeste.')
    for name, entry in files.items():
        if not re.fullmatch(r'[a-z0-9-]+\.(?:s79|webp)', name):
            raise ValueError('Entrée de modèle invalide : ' + name)
        if fingerprint(source_path('art/models/' + name)) != entry:
            raise ValueError('Modèle différent de son manifeste : ' + name)
    return {'count': len(files), 'bytes': sum(entry['bytes'] for entry in files.values()),
            'generated': len(files) - len(local), 'sculptedLocally': len(local), 'interpretation': True}


def survey_report():
    """Measured roofs, trees and aerial photos of the real cells, checked against their manifest."""
    manifest = json.loads(source_path('art/marseille/manifest.json').read_text(encoding='utf-8'))
    for name, entry in manifest['files'].items():
        if not re.fullmatch(r'[A-Za-z0-9-]+\.(?:m79|webp)', name):
            raise ValueError('Entrée de relevé invalide : ' + name)
        if fingerprint(source_path('art/marseille/' + name)) != entry:
            raise ValueError('Relevé différent de son manifeste : ' + name)
    return {'count': len(manifest['files']), 'bytes': sum(entry['bytes'] for entry in manifest['files'].values()),
            'measured': True, 'certified': False, **manifest['report']}


def require_unchanged(before, after, label='reconstruction 0.79'):
    if before != after:
        changed = [key for key in sorted(set(before) | set(after)) if before.get(key) != after.get(key)]
        raise ValueError('Une entrée a changé pendant la ' + label + ' : ' + ', '.join(changed))


def build_release():
    before = inputs()
    parent, parent_report = B78.build_release()
    if digest(parent) != PARENT_SHA256:
        raise ValueError('Le parent 0.78 reconstruit diffère de son SHA256 gelé.')
    data = patch_html(parent.decode('utf-8'), source_scripts(before)).encode('utf-8')
    require_unchanged(before, inputs())
    report = {'version': VERSION, 'output': OUTPUT.name, 'bytes': len(data), 'sha256': digest(data),
              'parentVersion': '0.78.0', 'parentSHA256': PARENT_SHA256,
              'originalFilesVerified': parent_report['originalFilesVerified'],
              'sourceGeometryUnchanged': True, 'sourceAssetsUnchanged': True,
              'renderingModified': True, 'renderedGeometryByteIdenticalToParent': True,
              'illustrations': illustration_report(), 'models': model_report(), 'surveys': survey_report(),
              'renderingChanges': ['Moteur dédié aux deux intérieurs fictifs d’arcade',
                                   'Moteur de la ville réelle : ciel, météo, mer, lumière, niveaux de détail',
                                   'Modèles sculptés localement pour habitants, véhicules, robots, animaux et armes'],
              'campaignGeographicRenderingModified': True,
              'newGeographicCells': 0,
              'geographicWorld': parent_report['geographicWorld'],
              'worldManifestSHA256': parent_report['worldManifestSHA256'],
              'preparedCells': parent_report['preparedCells'], 'completeMetropole': False,
              'certifiedOneToOne': False, 'newPersistenceDomain': False,
              'campaignPersistenceDomain': 'core.v70', 'inputs': before}
    return data, report


def build():
    return build_release()[0]


def atomic_write(path, data):
    """Publish generated outputs only, preserving sources and every parent."""
    path = Path(path).absolute()
    try:
        relative = path.relative_to(ROOT)
    except ValueError as error:
        raise ValueError('Chemin de sortie 0.79 invalide.') from error
    if (not relative.parts or '..' in relative.parts or
            not path.resolve().is_relative_to(ROOT.resolve()) or
            any((ROOT / Path(*relative.parts[:index])).is_symlink()
                for index in range(1, len(relative.parts) + 1))):
        raise ValueError('Chemin de sortie 0.79 invalide.')
    protected_html = re.fullmatch(r'(?:SOMA_MASSILIA_URBAIN_v0_|metropole-viewer-v)([0-9]+)\.html', relative.name)
    generated_report = relative.parts in {('data', 'v79', 'BUILD_REPORT.json'),
                                          ('data', 'v79', 'VIEWER_BUILD_REPORT.json')}
    if (str(relative) in FROZEN_PARENT_SOURCES or str(relative) in V79_TOOLS or
            str(relative) in SOURCE_DATA or
            str(relative) in ORIGINAL_ROOT_FILES or
            relative.parts[0] in {'src', 'tools', 'baseline', 'docs', 'tests'} or
            (relative.parts[0] == 'data' and not generated_report) or
            relative.name == 'metropole-viewer.html' or
            (protected_html and int(protected_html[1]) < int(VERSION.split('.')[1])) or
            (not generated_report and (len(relative.parts) != 1 or path.suffix in
                                       {'.py', '.js', '.json', '.md', '.toml', '.ini', '.cfg'})) or
            path.is_dir()):
        raise ValueError('Une sortie 0.79 ne peut pas remplacer un parent gelé ou une source.')
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix='.v79-', delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(data)
        os.replace(temporary, path)
        temporary = None
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def prepare(*, verify=False):
    data, report = build_release()
    encoded = (json.dumps(report, ensure_ascii=False, sort_keys=True, indent=2, allow_nan=False) + '\n').encode('utf-8')
    if verify:
        if not OUTPUT.is_file() or OUTPUT.read_bytes() != data:
            raise ValueError('Le HTML 0.79 ne correspond pas aux sources actuelles.')
        if not REPORT.is_file() or REPORT.read_bytes() != encoded:
            raise ValueError('Le rapport 0.79 ne correspond pas aux entrées vérifiées.')
    else:
        atomic_write(OUTPUT, data)
        atomic_write(REPORT, encoded)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify', action='store_true')
    args = parser.parse_args()
    try:
        report = prepare(verify=args.verify)
        print(json.dumps({key: report[key] for key in ('version', 'bytes', 'sha256',
            'originalFilesVerified', 'newGeographicCells')} | {'verified': args.verify}, ensure_ascii=False))
    except (OSError, ValueError, KeyError, TypeError, ImportError, AttributeError) as error:
        parser.exit(1, f'Reconstruction 0.79 impossible : {error}\n')


if __name__ == '__main__':
    main()
