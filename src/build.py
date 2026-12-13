"""Builds public/index.html, public/privacy.html and public/terms.html from the files in src/.
Run:  python3 src/build.py
"""
import os, json, html

S = os.path.dirname(os.path.abspath(__file__)) + "/"
P = S + "../public/"
r = lambda n: open(S + n, encoding="utf-8").read()

APP_VER = "1.3"
MAIL = "kjjr7329@gmail.com"
docs = json.loads(r("docs.json"))

# texts of the policy pages are injected into the dictionary so the app and the web pages always match
doc_js = "\n".join(
    f"STR.{lang}.{k}={json.dumps(docs[lang][k], ensure_ascii=False)};"
    for lang in ("en", "ko") for k in ("pv_body", "tm_body")
)

js = "\n".join([r("i18n.js"), doc_js, r("app1.js"), r("app2.js"), r("app3.js"), r("app4.js"), r("pi.js")])
css = r("css_v1.css") + r("css_add.css") + r("css_pi.css")
out = r("head.html") + "<style>" + css + "</style>\n</head>\n" + r("body.html") + "\n<script>\n" + js + "</script>\n</body>\n</html>\n"
open(P + "index.html", "w", encoding="utf-8").write(out)


def page(kind):
    title_key, body_key = (("pv_title", "pv_body") if kind == "privacy" else ("tm_title", "tm_body"))
    blocks = []
    for lang in ("en", "ko"):
        body = docs[lang][body_key].replace("{mail}", MAIL).replace("{ver}", APP_VER)
        blocks.append(
            f'<section lang="{lang}" id="{lang}"><h1>{html.escape(docs[lang][title_key])}</h1>'
            f'<pre>{html.escape(body)}</pre></section>'
        )
    return f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rider Garage — {html.escape(docs['en'][title_key])}</title>
<link rel="icon" href="favicon.ico">
<style>
body{{margin:0;background:#f3f2ef;color:#1a1c1e;font-family:system-ui,-apple-system,"Noto Sans KR",sans-serif;line-height:1.6}}
.wrap{{max-width:720px;margin:0 auto;padding:24px 18px 60px}}
header{{display:flex;align-items:center;gap:10px;margin-bottom:8px}}
header img{{width:40px;height:40px;border-radius:10px}}
nav a{{color:#ec5a13;font-weight:600;margin-right:14px;text-decoration:none}}
h1{{font-size:22px;margin:26px 0 8px}}
pre{{white-space:pre-wrap;font-family:inherit;font-size:15px;background:#fff;border:1px solid #e4e2dd;border-radius:12px;padding:16px}}
</style></head>
<body><div class="wrap">
<header><img src="icons/icon-192.png" alt=""><b>Rider Garage</b></header>
<nav><a href="#en">English</a><a href="#ko">한국어</a><a href="/">← App</a></nav>
{''.join(blocks)}
</div></body></html>
"""


open(P + "privacy.html", "w", encoding="utf-8").write(page("privacy"))
open(P + "terms.html", "w", encoding="utf-8").write(page("terms"))
print("built index.html", len(out), "bytes + privacy.html + terms.html")
