# ينزّل بداية كل صفحة في مصحف المدينة (604) وكل جزء (30) مرة واحدة ويحفظها داخل التطبيق
import json, os, urllib.request
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "www/js/pages.js")

req = urllib.request.Request("https://api.alquran.cloud/v1/meta", headers={"User-Agent": "Mozilla/5.0"})
d = json.load(urllib.request.urlopen(req, timeout=60))["data"]
counts = [s["numberOfAyahs"] for s in d["surahs"]["references"]]
pages = [[r["surah"], r["ayah"]] for r in d["pages"]["references"]]
juz = [[r["surah"], r["ayah"]] for r in d["juzs"]["references"]]

def check(ok, msg):
    if not ok:
        raise SystemExit("خطأ في بيانات الصفحات: " + msg)

check(len(counts) == 114 and sum(counts) == 6236, "عدد السور أو الآيات")
check(len(pages) == 604 and len(juz) == 30, "عدد الصفحات أو الأجزاء")
for name, lst in (("pages", pages), ("juz", juz)):
    check(lst[0] == [1, 1], name + " لا تبدأ بالفاتحة")
    check(all(a < b for a, b in zip(lst, lst[1:])), name + " غير مرتبة")
    check(all(1 <= a <= counts[s - 1] for s, a in lst), name + " رقم آية خارج السورة")
# نقاط معروفة في مصحف المدينة
check(pages[1] == [2, 1] and pages[2] == [2, 6] and pages[49] == [3, 1] and pages[76] == [4, 1] and pages[603] == [112, 1], "لا تطابق مصحف المدينة")

with open(OUT, "w", encoding="utf-8") as f:
    f.write("window.PAGES=%s;\nwindow.JUZ=%s;\n" % (json.dumps(pages), json.dumps(juz)))
print("OK: pages.js (604 صفحة)")
