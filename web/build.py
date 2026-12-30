# يبني نسخة الموقع في مجلد _site
import json, pathlib, shutil
out = pathlib.Path("_site")
shutil.rmtree(out, ignore_errors=True)
shutil.copytree("www", out)
for n in ("sw.js", "icon-192.png", "icon-512.png"):
    shutil.copy("web/" + n, out / n)
(out / "manifest.webmanifest").write_text(json.dumps({
    "name": "REZKISLAMIC PRO", "short_name": "REZKISLAMIC", "lang": "ar", "dir": "rtl",
    "start_url": "./", "scope": "./", "display": "standalone",
    "background_color": "#1c1022", "theme_color": "#1c1022",
    "icons": [{"src": f"icon-{s}.png", "sizes": f"{s}x{s}", "type": "image/png"} for s in (192, 512)],
}, ensure_ascii=False), encoding="utf-8")
p = out / "index.html"
s = p.read_text(encoding="utf-8")
head = '<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png"><style>#newv,#ver{display:none!important}#webnote{font-size:.75rem;text-align:center;opacity:.85;margin:10px 0}</style>'
tail = '''<script>
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");
(()=>{const n=document.createElement("p");n.id="webnote";n.textContent="نسخة الموقع: الأذان والتنبيهات لا تعمل والشاشة مقفولة أو الموقع مغلق.";document.getElementById("home").append(n)})();
</script>'''
assert "<title>" in s
s = s.replace("<title>", head + "<title>", 1)
i = s.rfind("</body>")
s = s[:i] + tail + s[i:] if i >= 0 else s + tail
p.write_text(s, encoding="utf-8")
print("ok")
