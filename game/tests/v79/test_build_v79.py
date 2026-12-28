import json
import sys
import unittest
from pathlib import Path

GAME = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(GAME))
import build_v79 as B79  # noqa: E402
from tools import v79_codex, v79_cyberspace  # noqa: E402


class CodexPatchTest(unittest.TestCase):
    PARENT = ('<html><head><title>x</title></head><body><div class="modal" id="pause"></div>'
              '<script>`<div id="v62-loading" hidden></div>`</script>'
              '<script id="soma-v78-edition"></script></body></html>')

    def test_patch_appends_codex_once(self):
        html = v79_codex.patch_html(self.PARENT, {'codex-runtime': 'window.x=1;'})
        self.assertEqual(html.count('id="soma-v79-codex"'), 1)
        self.assertLess(html.index('soma-v78-edition'), html.index('soma-v79-codex'))
        with self.assertRaises(ValueError):
            v79_codex.patch_html(html, {'codex-runtime': 'window.x=1;'})

    def test_patch_requires_parent_and_safe_script(self):
        with self.assertRaises(ValueError):
            v79_codex.patch_html(self.PARENT.replace('soma-v78-edition', 'other'), {'codex-runtime': 'x'})
        with self.assertRaises(ValueError):
            v79_codex.patch_html(self.PARENT, {'codex-runtime': '</script><b>'})


class CyberspacePatchTest(unittest.TestCase):
    PARENT = ('<html><body><button id="continueGame"></button><button id="newGame"></button>'
              '<script id="soma-v54-runtime"></script></body></html>')

    def test_patch_appends_once_and_requires_native_entry(self):
        html = v79_cyberspace.patch_html(self.PARENT, {'cyberspace-runtime': 'window.y=1;'})
        self.assertEqual(html.count('id="soma-v79-cyberspace"'), 1)
        with self.assertRaises(ValueError):
            v79_cyberspace.patch_html(html, {'cyberspace-runtime': 'window.y=1;'})
        with self.assertRaises(ValueError):
            v79_cyberspace.patch_html(self.PARENT.replace('soma-v54-runtime', 'x'), {'cyberspace-runtime': 'y'})


class EncodingTest(unittest.TestCase):
    def test_encoding_is_declared_where_browsers_look(self):
        html = B79.declare_encoding('<!doctype html>\n<html lang="fr">\n<head>\n<script></script>')
        self.assertLess(html.encode().index(b'charset="utf-8"'), 1024)
        with self.assertRaises(ValueError):
            B79.declare_encoding('<html><head>')


class BuildInputsTest(unittest.TestCase):
    def test_v78_sources_are_frozen(self):
        for name in ('build_v78.py', 'tools/v78_world.py', 'src/v78/missions-runtime.js'):
            self.assertIn(name, B79.FROZEN_PARENT_SOURCES)
        snapshot = B79.inputs()
        self.assertEqual(snapshot['modules79'], ['codex-runtime', 'cyberspace-runtime', 'factions-runtime', 'billboards-runtime',
                          'bible-runtime', 'netrun-runtime', 'soma-runtime', 'act4-runtime', 'landmarks-runtime',
                          'arcade-rhythm', 'arcade-games', 'arcade-rail', 'arcade-retro', 'arcade-prize', 'arcade-cards2',
                          'arcade-table', 'arcade-sport', 'arcade-sim', 'arcade-leisure', 'arcade-gacha', 'arcade-fx', 'arcade-runtime', 'hikari-runtime',
                          'arsenal-runtime', 'operations-runtime', 'people-runtime', 'workshop-runtime',
                          'combat-runtime', 'garage-runtime', 'bonds-scenes', 'bonds-runtime', 'places-runtime',
                          'venue-engine', 'venue-rooms', 'venue-look', 'venue-wear', 'venue-runtime',
                          'spaces-runtime', 'spaces-kit', 'deep-core', 'deep-rooms', 'deep-runtime', 'mega-data', 'mega-rooms', 'mega-runtime', 'home-runtime',
                          'base-runtime', 'play-core', 'play-runtime', 'work-data', 'work-runtime', 'civic-runtime', 'score-runtime', 'move-runtime', 'street-runtime', 'outdoor-runtime', 'hud-runtime', 'voice-runtime', 'bench-runtime', 'air-runtime', 'kit-runtime', 'folk-runtime', 'ride-runtime', 'net-runtime', 'chrome-runtime', 'tech-runtime', 'skin-runtime', 'speed-runtime', 'rally-runtime', 'guest-runtime', 'recall-runtime', 'glow-runtime', 'ease-runtime',
                          'world-runtime', 'audio-runtime', 'perf-runtime',
                          'marseille-core', 'marseille-runtime', 'marseille-autour-runtime', 'marseille-rue', 'marseille-commerce', 'shop-runtime', 'marseille-cadastre',
                          'city-sky', 'city-mesh', 'city-matter', 'city-water', 'city-spray', 'city-grass', 'city-models', 'city-moves', 'city-life', 'city-engine', 'meuble-runtime', 'city-runtime', 'i18n-runtime', 'i18n-en-core',
                          'i18n-en-hikari', 'i18n-en-catalogue', 'i18n-en-world', 'i18n-en-wave', 'i18n-en-scenes', 'i18n-en-places', 'i18n-en-venue', 'i18n-en-city', 'spaces-i18n'])
        self.assertIn('art/illustrations/manifest.json', snapshot['sources79'])

    def test_illustrations_match_manifest(self):
        report = B79.illustration_report()
        manifest = json.loads((GAME / 'art/illustrations/manifest.json').read_text(encoding='utf-8'))
        self.assertEqual(report['count'], len(manifest))
        self.assertTrue(report['interpretation'])

    def test_models_match_manifest(self):
        report = B79.model_report()
        listed = json.loads((GAME / 'art/models/manifest.json').read_text(encoding='utf-8'))['files']
        found = {path.name for path in (GAME / 'art/models').iterdir()} - {'manifest.json'}
        self.assertEqual(set(listed), found)
        self.assertEqual(report['count'], len(found))
        # Plafond relevé de 48 à 136 Mio au lot 29 : modèles refaits sous Blender (108 Mo), personnages d'arcade (24 Mo).
        self.assertLess(report['bytes'], 144 * 1024 * 1024)  # 136 + 8 Mo d'habitacles de véhicules

    def test_outputs_cannot_overwrite_sources(self):
        for target in ('build_v78.py', 'SOMA_MASSILIA_URBAIN_v0_78.html', 'src/v79/codex-runtime.js'):
            with self.assertRaises(ValueError):
                B79.atomic_write(GAME / target, b'')


if __name__ == '__main__':
    unittest.main()
