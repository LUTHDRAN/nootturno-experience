"""Download the latin (and selected extra) woff2 subsets from Google Fonts and emit css/fonts.css."""
import re, sys, urllib.request, pathlib

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
ROOT = pathlib.Path(__file__).resolve().parent.parent
FAMILIES = [
    ("Noto+Serif+Display:wdth,wght@62.5..100,300..900", {"latin", "greek"}),
    ("Montserrat:wght@400..800", {"latin"}),
    ("Sacramento", {"latin"}),
    ("Cinzel:wght@700..900", {"latin"}),
]

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    return urllib.request.urlopen(req, timeout=60).read()

out = []
for fam, subsets in FAMILIES:
    css = get(f"https://fonts.googleapis.com/css2?family={fam}&display=swap").decode()
    for m in re.finditer(r"/\* ([\w-]+) \*/\s*(@font-face \{.*?\})", css, re.S):
        subset, block = m.group(1), m.group(2)
        if subset not in subsets:
            continue
        url = re.search(r"url\((https://[^)]+\.woff2)\)", block).group(1)
        name = re.search(r"font-family: '([^']+)'", block).group(1).replace(" ", "")
        fn = f"{name}-{subset}.woff2"
        (ROOT / "fonts" / fn).write_bytes(get(url))
        out.append(block.replace(url, f"../fonts/{fn}"))
        print("saved", fn, (ROOT / "fonts" / fn).stat().st_size)
(ROOT / "css" / "fonts.css").write_text("\n".join(out) + "\n")
