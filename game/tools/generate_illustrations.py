"""Génère les illustrations in-lore de game/art/prompts.json via l'API d'images OpenAI.

Usage : python3 game/tools/generate_illustrations.py [--only ID ...] [--force]
Clé lue dans OPENAI_API_KEY. Les images (WebP) vont dans game/art/illustrations/
et leur provenance dans game/art/illustrations/manifest.json.
"""
import argparse, base64, concurrent.futures as cf, hashlib, json, os, pathlib, urllib.request, uuid

ART = pathlib.Path(__file__).resolve().parents[1] / "art"
OUT = ART / "illustrations"


def multipart(fields, files):
    boundary = uuid.uuid4().hex
    out = b""
    for k, v in fields.items():
        out += f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    for k, path in files.items():
        out += (f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{path.name}"\r\n'
                f'Content-Type: image/webp\r\n\r\n').encode() + path.read_bytes() + b"\r\n"
    return out + f"--{boundary}--\r\n".encode(), f"multipart/form-data; boundary={boundary}"


def generate(spec, style, model):
    """Génère une image ; `base` (id existant) la dérive par l'endpoint d'édition."""
    fields = {
        "model": spec.get("model", model),
        # A per-item "style" (e.g. the bilingual Akiba-Massilia quarter) replaces the global one.
        "prompt": f"{spec['prompt']}\n\nDirection artistique : {spec.get('style', style)}",
        "size": spec["size"],
        "quality": "high",
        "output_format": "webp",
        "output_compression": 85,
        "background": spec.get("background", "auto"),
        "n": 1,
    }
    if spec.get("base"):
        body, ctype = multipart(fields, {"image": OUT / f"{spec['base']}.webp"})
        url = "https://api.openai.com/v1/images/edits"
    else:
        body, ctype = json.dumps(fields).encode(), "application/json"
        url = "https://api.openai.com/v1/images/generations"
    req = urllib.request.Request(
        url, data=body,
        headers={"Content-Type": ctype,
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
            man[i] = {k: s[k] for k in ("kind", "size")} | {"base": s.get("base"), "npc": s.get("npc"),
                "faction": s.get("faction"), "district": s.get("district"),
                "file": f"{i}.webp", "sha256": sha, "model": s.get("model", cfg["model"]),
                "provenance": "généré par IA, illustration interprétée (pas un relevé réel)"}
            if s.get("counters"):  # contre-pub dessinée sans image de base
                man[i]["counters"] = s["counters"]
            print("OK", i)
    man_path.write_text(json.dumps(dict(sorted(man.items())), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
