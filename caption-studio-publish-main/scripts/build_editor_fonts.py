"""Prepare first-party editor faces. Run manually when updating the catalog.
Downloads only public Fontsource archives. Never installs or executes package code.
"""
import base64
import hashlib
import io
import json
import re
import tarfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/fonts/editor"
LOCK = ROOT / "scripts/editor-fonts.lock.json"


def fetch(url):
    for attempt in range(3):
        try:
            response = requests.get(url, timeout=35)
            if response.status_code < 500:
                break
        except requests.RequestException:
            if attempt == 2:
                raise
    response.raise_for_status()
    return response


def bundle(item):
    name, weights = item
    family = families[name]
    slug = family["id"]
    variable = family["variable"]
    package = "@fontsource-variable" if variable else "@fontsource"
    version = locked.get(name, {}).get("version", "latest")
    metadata = fetch(f"https://registry.npmjs.org/{package}%2F{slug}/{version}").json()
    version = metadata["version"]
    dist = metadata["dist"]
    assert dist["tarball"].startswith("https://registry.npmjs.org/")
    data = fetch(dist["tarball"]).content
    integrity = "sha512-" + base64.b64encode(hashlib.sha512(data).digest()).decode()
    if integrity != dist["integrity"] or integrity != locked.get(name, {}).get("integrity", integrity):
        raise ValueError(f"Unexpected archive for {name}")
    css = []
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as archive:
        def read(filename):
            return archive.extractfile("package/" + filename).read()
        license_file = next(f for f in ("LICENSE", "LICENSE.txt", "OFL.txt") if "package/" + f in archive.getnames())
        license_text = read(license_file).decode()
        for weight in (["wght"] if variable else sorted(set(weights) & set(family["weights"]) or {400})):
            for style in family["styles"]:
                if style == "italic" and name not in italics:
                    continue
                path = str(weight) + ("-italic" if style == "italic" else "") + ".css"
                if "package/" + path not in archive.getnames() and style == "italic":
                    continue  # Some families supply italics only at selected weights.
                for block in re.findall(r"@font-face\s*\{[^}]+\}", read(path).decode()):
                    src = re.search(r"url\(['\"]?\.\/files\/([\w-]+\.woff2)", block)
                    if not src:
                        raise ValueError(f"Missing WOFF2 for {name}")
                    filename = src[1]
                    if not re.fullmatch(r"[a-z0-9-]+\.woff2", filename):
                        raise ValueError(filename)
                    font = read("files/" + filename)
                    if font[:4] != b"wOF2":
                        raise ValueError("Invalid font")
                    (OUT / filename).write_bytes(font)
                    block = re.sub(r"src:[^;]+;", f"src:url(./{filename}) format('woff2');", block)
                    block = re.sub(r"font-family:[^;]+;", f"font-family:'{name}';", block)
                    if "https:" in block or "@" in block[1:]:
                        raise ValueError("Unexpected font rule")
                    css.append(block)
    if not css:
        raise ValueError(name)
    return name, {"version": version, "integrity": integrity}, "\n".join(css), license_text


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True, parents=True)
    wanted = json.loads((ROOT / "scripts/editor-fonts.json").read_text())
    locked = json.loads(LOCK.read_text()) if LOCK.exists() else {}
    catalog = fetch("https://api.fontsource.org/v1/fonts").json()
    axes = fetch("https://api.fontsource.org/v1/variable").json()
    families = {f["family"]: f for f in catalog if f["type"] == "google"}
    for family in families.values():
        family["variable"] = "wght" in axes.get(family["id"], {}).get("axes", {})
    for name, alias in {"Big Shoulders Display": "Big Shoulders", "Fredoka One": "Fredoka"}.items():
        if name not in families:
            families[name] = families[alias]
    italics = {"Inter", "Instrument Serif", "Tiro Devanagari Hindi", "Space Mono", "Fraunces",
               "IBM Plex Mono", "Libre Baskerville", "Montserrat", "Archivo", "Playfair Display",
               "Poppins", "Raleway", "Roboto", "Cormorant Garamond", "Old Standard TT", "Courier Prime"}
    missing = set(wanted) - set(families)
    if missing:
        raise ValueError(missing)
    options = {f["family"]: [f["id"], f["variable"], f["weights"]] for f in families.values()}
    (ROOT / "shared/editorFontCatalog.json").write_text(
        json.dumps(options, sort_keys=True, separators=(",", ":")) + "\n", encoding="utf-8")
    css, licenses, versions = [], [], {}
    with ThreadPoolExecutor(max_workers=5) as workers:
        for name, lock, rules, notice in workers.map(bundle, wanted.items()):
            versions[name] = lock
            css.append(rules)
            licenses.append(f"{name} (Fontsource {lock['version']})\n{notice}")
    (OUT / "editor.css").write_text("\n".join(css), encoding="utf-8", newline="\n")
    (OUT / "LICENSES.txt").write_text("\n\n".join(licenses), encoding="utf-8", newline="\n")
    LOCK.write_text(json.dumps(versions, indent=2) + "\n", encoding="utf-8")
    print(len(versions), "editor families bundled")
