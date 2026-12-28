"""Makes data/places.tsv.gz, the places Kadam suggests while someone types: Indian cities, towns and neighbourhoods.

    python3 scripts/places.py FOLDER

FOLDER keeps the answers from OpenStreetMap, one per state, so a stopped run can go on. Villages are left out to keep
the file small; the Find button still knows them. Data (c) OpenStreetMap contributors, ODbL. Names it lacks in our
languages come from Wikidata, CC0.
"""
import gzip, json, math, os, re, sys, time, urllib.parse, urllib.request

STATES = "AP AR AS BR CG GA GJ HR HP JH KA KL MP MH MN ML MZ NL OD PB RJ SK TN TS UK UP WB AN CH DH DL JK LA LD PY".split()
OTHER_CODE = {"CG": "CT", "OD": "OR", "TS": "TG", "UK": "UT"}
LANGS = ["hi", "kn", "mr", "gu"]
KINDS = ["city", "town", "suburb", "quarter", "neighbourhood"]
LATIN = re.compile(r"^[A-Za-z][A-Za-z0-9 .'()/&,-]*$")
OURS = re.compile(r"^[\x20-\x7e\u0900-\u097f\u0a80-\u0aff\u0c80-\u0cff\u200b-\u200d]+$")


def download(state, file):
    codes = "|".join({state, OTHER_CODE.get(state, state)})
    query = (f'[out:json][timeout:180];rel["ISO3166-2"~"^IN-({codes})$"]["boundary"="administrative"]->.r;.r out tags;'
             f'.r map_to_area->.a;node["place"~"^({"|".join(KINDS)})$"]["name"](area.a);out;')
    for attempt in range(8):
        try:
            request = urllib.request.Request("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": query}).encode(),
                                             {"User-Agent": "community-groups-web-app/1.0"})
            with urllib.request.urlopen(request, timeout=200) as answer:
                found = json.load(answer)
            if not any(e["type"] == "relation" for e in found["elements"]):
                raise ValueError("no such state")
            with open(file, "w") as f:
                json.dump(found, f)
            return
        except Exception as error:
            print(state, error, flush=True)
            time.sleep(15 * (attempt + 1))
    sys.exit(f"{state} could not be downloaded")


def wikidata(ids, file):
    """Names in our languages, by Wikidata ID."""
    if os.path.exists(file):
        with open(file) as f:
            return json.load(f)
    names = {}
    for i in range(0, len(ids), 400):
        values = " ".join("wd:" + q for q in ids[i:i + 400])
        query = f'SELECT ?p ?n WHERE {{ VALUES ?p {{ {values} }} ?p rdfs:label ?n FILTER(lang(?n) IN ({",".join(chr(34) + l + chr(34) for l in LANGS)})) }}'
        request = urllib.request.Request("https://query.wikidata.org/sparql", urllib.parse.urlencode({"query": query}).encode(),
                                         {"User-Agent": "community-groups-web-app/1.0", "Accept": "application/json"})
        with urllib.request.urlopen(request, timeout=60) as answer:
            for row in json.load(answer)["results"]["bindings"]:
                names.setdefault(row["p"]["value"].rsplit("/", 1)[1], {})[row["n"]["xml:lang"]] = clean(row["n"]["value"])
        time.sleep(1)
    with open(file, "w") as f:
        json.dump(names, f)
    return names


def clean(name):
    return re.sub(r"\s+", " ", name).strip()


def english(tags):
    return next((clean(tags[k]) for k in ("name:en", "name", "int_name") if LATIN.match(clean(tags.get(k, "")))), None)


def km(a, b):
    return math.hypot((a["lat"] - b["lat"]) * 111, (a["lon"] - b["lon"]) * 111 * math.cos(math.radians(a["lat"])))


def population(tags):
    digits = re.sub(r"\D", "", tags.get("population", "").split(".")[0])
    return int(digits) if digits else 0


def ours(tags):
    """A name in each of our languages, or "" where nobody has written one."""
    more = labels.get(tags.get("wikidata"), {})
    return [clean(tags.get(f"name:{lang}") or more.get(lang, "")) for lang in LANGS]


folder = sys.argv[1]
os.makedirs(folder, exist_ok=True)
found = []
for state in STATES:
    file = os.path.join(folder, f"{state}.json")
    if not os.path.exists(file):
        download(state, file)
    with open(file) as f:
        found.append(json.load(f)["elements"])

ids = sorted({q for elements in found for e in elements if re.fullmatch(r"Q\d+", q := e["tags"].get("wikidata", ""))})
labels = wikidata(ids, os.path.join(folder, "wikidata.names"))
states, places = [], []
for elements in found:
    tags = next(e["tags"] for e in elements if e["type"] == "relation")
    states.append("|".join([english(tags)] + ours(tags)))
    for e in elements:
        if e["type"] == "node" and (name := english(e["tags"])):
            t = e["tags"]
            others = {clean(n) for k in ("name", "alt_name", "old_name", "int_name") for n in t.get(k, "").split(";")}
            places.append({"lat": e["lat"], "lon": e["lon"], "state": len(states) - 1, "kind": KINDS.index(t["place"]), "people": population(t),
                           "names": [name] + ours(t),
                           "others": sorted(n for n in others - {name} if n and OURS.match(n) and "|" not in n)})

places.sort(key=lambda p: (p["kind"], -p["people"], p["names"][0], p["lat"]))
unique, seen = [], {}
for p in places:  # the same place is sometimes drawn twice
    twins = seen.setdefault(p["names"][0].lower(), [])
    if not any(km(p, q) < 3 for q in twins):
        twins.append(p)
        unique.append(p)

towns = [(i, p) for i, p in enumerate(unique) if p["kind"] < 2]
for p in unique:
    p["city"] = ""
    if p["kind"] >= 2:  # a neighbourhood is named with the nearest city, or town
        near = [(km(p, q) - (15 if q["kind"] == 0 else 0), i) for i, q in towns if abs(p["lat"] - q["lat"]) < 0.3 and km(p, q) < (30 if q["kind"] == 0 else 12)]
        p["city"] = min(near)[1] if near else ""

lines = []
for p in unique[:len(towns)] + sorted(unique[len(towns):], key=lambda p: len(towns) if p["city"] == "" else p["city"]):  # those of big cities first
    lines.append("\t".join([f'{p["lat"]:.4f}', f'{p["lon"]:.4f}', str(p["state"]), str(p["city"]), "|".join(p["others"]), *p["names"]]).replace("\n", " "))

os.makedirs("data", exist_ok=True)
with gzip.GzipFile("data/places.tsv.gz", "wb", mtime=0) as f:
    f.write("\n".join(["\t".join(states), *lines]).encode())
print(len(lines), "places,", os.path.getsize("data/places.tsv.gz"), "bytes")
