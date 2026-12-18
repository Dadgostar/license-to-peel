#!/usr/bin/env python3
"""Bundle src/, three.js and the fonts into one offline file: license-to-peel.html"""
import base64
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "license-to-peel.html"
FONTS = {"Patrick Hand": "patrick-hand.woff2", "Bangers": "bangers.woff2"}


def read(path):
    return (ROOT / path).read_text(encoding="utf-8")


def font_face(name, file):
    data = base64.b64encode((ROOT / "vendor" / file).read_bytes()).decode()
    return f"@font-face{{font-family:'{name}';src:url(data:font/woff2;base64,{data}) format('woff2')}}"


def inline(js):
    """Keep a literal </script in the code from closing the surrounding tag."""
    return js.replace("</script", "<\\/script")


# the first line of three.min.js only prints a deprecation warning, so swap it for a no-op
three = "void 0,\n" + read("vendor/three.min.js").split("\n", 1)[1]
# the numbers in the file names set the order
game = "\n".join(p.read_text(encoding="utf-8") for p in sorted((ROOT / "src").glob("*.js")))

page = read("src/page.html")
page = page.replace("/*FONTS*/", "".join(font_face(n, f) for n, f in FONTS.items()))
page = page.replace("/*THREE*/", inline(three)).replace("/*GAME*/", inline(game))

with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write(page)
print(f"{OUT.name}: {OUT.stat().st_size // 1024} KB")
