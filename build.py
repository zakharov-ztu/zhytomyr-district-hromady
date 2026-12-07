"""Збирає data/data.js із src/*.csv. Новий блок: покладіть src/<назва>_indicators_long.csv
з тими самими колонками, що й indicators_long.csv, і запустіть python3 build.py."""
import csv, glob, json, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
read = lambda p: list(csv.DictReader(open(p, encoding="utf-8-sig")))
hromady = {r["katottg"]: dict(id=r["katottg"], name=r["hromada_short"], type=r["type"], center=r["center"],
           url=r["source"], schools=[]) for r in read("src/hromady_registry.csv")}
ind = {}
for path in sorted(glob.glob("src/*indicators_long.csv")):
    for r in read(path):
        if r["katottg"] not in hromady:
            raise SystemExit(f"{path}: невідомий КАТОТТГ {r['katottg']}")
        if r["value"] == "":
            continue
        key = f'{r["sector"]}|{r["indicator"]}'
        i = ind.setdefault(key, dict(sector=r["sector"], name=r["indicator"], unit=r["unit"], source=r["source"], urls=[], values={}))
        if r.get("url") and r["url"] not in i["urls"]:
            i["urls"].append(r["url"])
        i["values"].setdefault(r["year"], {})[r["katottg"]] = float(r["value"])
for s in read("src/schools.csv"):
    if s["Статус"] == "працює":
        hromady[s["katottg"]]["schools"].append([s["Назва закладу освіти"], s["Тип закладу"], s["Населений пункт"].split(",")[0]])
geo = json.load(open("src/hromady_boundaries.geojson", encoding="utf-8"))
out = dict(hromady=list(hromady.values()), indicators=list(ind.values()), geo=geo,
           index=json.load(open("src/index.json", encoding="utf-8")))
open("data/data.js", "w", encoding="utf-8").write("window.DATA=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";")
print(len(hromady), "громад,", len(ind), "показників")
