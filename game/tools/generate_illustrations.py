"""Génère les illustrations in-lore de game/art/prompts.json via l'API d'images OpenAI.

Usage : python3 game/tools/generate_illustrations.py [--only ID ...] [--force]
Clé lue dans OPENAI_API_KEY. Les images (WebP) vont dans game/art/illustrations/
et leur provenance dans game/art/illustrations/manifest.json.
"""
import argparse, base64, concurrent.futures as cf, hashlib, json, os, pathlib, urllib.request

ART = pathlib.Path(__file__).resolve().parents[1] / "art"
OUT = ART / "illustrations"


def generate(spec, style, model):
    body = json.dumps({
        "model": model,
        "prompt": f"{spec['prompt']}\n\nDirection artistique : {style}",
        "size": spec["size"],
        "quality": "high",
        "output_format": "webp",
        "output_compression": 85,
        "n": 1,
    }).encode()
    req = urllib.request.Request(
        "https://api.openai.com/v1/images/generations", data=body,
        headers={"Content-Type": "application/json",
                 "Authorization": f"Bearer {os.environ.get('OPENAI_API_KEY', 'proxy')}"})
    with urllib.request.urlopen(req, timeout=600) as r:
        data = base64.b64decode(json.load(r)["data"][0]["b64_json"])
    path = OUT / f"{spec['id']}.webp"
    path.write_bytes(data)
    return spec["id"], hashlib.sha256(data).hexdigest()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", nargs="*")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    cfg = json.loads((ART / "prompts.json").read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    man_path = OUT / "manifest.json"
    man = json.loads(man_path.read_text(encoding="utf-8")) if man_path.exists() else {}
    todo = [s for s in cfg["items"]
            if (not a.only or s["id"] in a.only)
            and (a.force or not (OUT / f"{s['id']}.webp").exists())]
    with cf.ThreadPoolExecutor(4) as ex:
        futs = {ex.submit(generate, s, cfg["style"], cfg["model"]): s for s in todo}
        for f in cf.as_completed(futs):
            s = futs[f]
            try:
                i, sha = f.result()
            except Exception as e:  # garder les autres images
                print("ÉCHEC", s["id"], e)
                continue
            man[i] = {k: s[k] for k in ("kind", "size") } | {
                "faction": s.get("faction"), "district": s.get("district"),
                "file": f"{i}.webp", "sha256": sha, "model": cfg["model"],
                "provenance": "généré par IA, illustration interprétée (pas un relevé réel)"}
            print("OK", i)
    man_path.write_text(json.dumps(dict(sorted(man.items())), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
