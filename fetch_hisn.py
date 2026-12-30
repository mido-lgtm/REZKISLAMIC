# ينزل نصوص حصن المسلم وروابط التسجيلات وقت البناء
import json, urllib.request
def get(u):
    u = u.replace("http://", "https://")
    r = urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=30)
    return json.loads(r.read().decode("utf-8-sig"))
out = []
try:
    for c in next(iter(get("https://www.hisnmuslim.com/api/ar/husn_ar.json").values())):
        try:
            items = next(iter(get(c["TEXT"]).values()))
            out.append({"t": c["TITLE"], "l": [[x["ARABIC_TEXT"], x["AUDIO"].replace("http://", "https://")] for x in items]})
        except Exception as e:
            print("skip", c.get("TITLE"), e)
except Exception as e:
    print("::warning::hisnmuslim unavailable:", e)
json.dump(out, open("www/hisn.json", "w", encoding="utf-8"), ensure_ascii=False)
print("categories:", len(out))
