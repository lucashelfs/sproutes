"""Validates data/places.json and data/routes.json. Run: python3 check.py"""
import json

PLACE_KEYS = {"id", "name", "neighborhood", "address", "lat", "lng", "type", "cuisine", "price", "tags", "verified"}
places = json.load(open("data/places.json"))
routes = json.load(open("data/routes.json"))
ids = [p["id"] for p in places]
assert len(ids) == len(set(ids)), "duplicate place id"
for p in places:
    assert PLACE_KEYS <= p.keys(), f"{p.get('id')}: missing {PLACE_KEYS - p.keys()}"
    assert p["type"] in {"bar", "restaurante", "padaria-cafe", "lanche"}, f"{p['id']}: bad type"
    assert p["price"] in {1, 2, 3, 4}, f"{p['id']}: price must be 1-4"
    assert -24.1 < p["lat"] < -23.3 and -46.85 < p["lng"] < -46.3, f"{p['id']}: outside São Paulo"
assert len({r["id"] for r in routes}) == len(routes), "duplicate route id"
for r in routes:
    assert r["title"]["pt"] and r["title"]["en"], f"{r['id']}: title needs pt and en"
    assert len(r["stops"]) >= 2, f"{r['id']}: needs at least 2 stops"
    for i, s in enumerate(r["stops"]):
        assert s["place"] in ids, f"{r['id']}: unknown place {s['place']}"
        assert i == 0 or "leg" in s, f"{r['id']}: stop {i + 1} needs a leg"
        if "spend" in s:
            lo, hi = s["spend"]
            assert 0 <= lo <= hi, f"{r['id']}: spend must be [min, max]"
        if "leg" in s:
            assert s["leg"]["mode"] in {"walk", "transit", "app"}, f"{r['id']}: bad leg mode"
            assert s["leg"]["text"]["pt"] and s["leg"]["text"]["en"], f"{r['id']}: leg text needs pt and en"
print(f"ok: {len(places)} places, {len(routes)} routes")
