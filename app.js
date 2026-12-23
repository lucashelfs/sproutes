const PHONE = matchMedia("(max-width: 700px) and (orientation: portrait)"); // keep in sync with style.css
const LANG_KEY = "sproutes-lang";
const PRICE_RANGES = [[0, 60], [60, 120], [120, 250], [250, Infinity]]; // BRL per person, per Tier

const STRINGS = {
  pt: {
    sheet: "Expandir ou recolher a lista",
    routes: "Rotas",
    noRoutes: "Rotas em breve.",
    places: "Lugares",
    allTypes: "Todos os tipos",
    allPrices: "Qualquer preço",
    typeLabel: "Tipo",
    priceLabel: "Preço",
    back: "← Voltar",
    perPerson: "por pessoa",
    stopSpend: "Gasto nesta parada",
    estimate: "Estimativa sem transporte",
    unverified: "preço estimado, não conferido",
    openInMaps: "Abrir no Google Maps",
    directions: "Abrir rota no Google Maps",
    loadError: "Falha ao carregar os dados",
    modes: { walk: "A pé", transit: "Transporte público", app: "Carro de app" },
    types: { bar: "Bar", restaurante: "Restaurante", "padaria-cafe": "Padaria e café", lanche: "Lanche" },
    cuisines: {
      brasileira: "Brasileira", japonesa: "Japonesa", mexicana: "Mexicana", tailandesa: "Tailandesa",
      hamburguer: "Hambúrguer", carnes: "Carnes", italiana: "Italiana", cervejaria: "Cervejaria",
      argentina: "Argentina", peruana: "Peruana", padaria: "Padaria", cafe: "Café", doces: "Doces",
      arabe: "Árabe", indiana: "Indiana", francesa: "Francesa", contemporanea: "Contemporânea", coreana: "Coreana",
    },
  },
  en: {
    sheet: "Expand or shrink the list",
    routes: "Routes",
    noRoutes: "Routes coming soon.",
    places: "Places",
    allTypes: "All types",
    allPrices: "Any price",
    typeLabel: "Type",
    priceLabel: "Price",
    back: "← Back",
    perPerson: "per person",
    stopSpend: "Spend at this stop",
    estimate: "Estimate, transport not included",
    unverified: "estimated price, not checked",
    openInMaps: "Open in Google Maps",
    directions: "Open route in Google Maps",
    loadError: "Failed to load data",
    modes: { walk: "Walk", transit: "Public transport", app: "Ride app" },
    types: { bar: "Bar", restaurante: "Restaurant", "padaria-cafe": "Bakery & café", lanche: "Quick bite" },
    cuisines: {
      brasileira: "Brazilian", japonesa: "Japanese", mexicana: "Mexican", tailandesa: "Thai",
      hamburguer: "Burgers", carnes: "Grill", italiana: "Italian", cervejaria: "Brewery",
      argentina: "Argentinian", peruana: "Peruvian", padaria: "Bakery", cafe: "Coffee", doces: "Sweets",
      arabe: "Arab", indiana: "Indian", francesa: "French", contemporanea: "Contemporary", coreana: "Korean",
    },
  },
};

let lang = localStorage.getItem(LANG_KEY) || ((navigator.language || "pt").startsWith("pt") ? "pt" : "en");
let places = [], routes = [], byId = {}, markers = {};
let route = null, place = null, type = "", price = "";
let map, mapReady = false;

const t = (key) => STRINGS[lang][key];
const tx = (obj) => obj?.[lang] || obj?.pt || "";
const panelEl = document.getElementById("panel");
const panel = document.getElementById("panel-body");

function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text != null) e.textContent = text;
  return e;
}

function button(className, text, onClick) {
  const b = el("button", className, text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}

function link(text, href) {
  const a = el("a", "maps-link", text);
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener";
  return a;
}

// Sum per stop of its `spend`, else its Place's Tier range; open-ended if a $$$$ Tier is used.
function costRange(stops) {
  let min = 0, max = 0;
  for (const s of stops) {
    const [lo, hi] = s.spend || PRICE_RANGES[byId[s.place].price - 1];
    min += lo;
    max += hi;
  }
  return max === Infinity ? `R$${min}+` : `R$${min}–${max}`;
}

const query = (p) => `${p.name}, ${p.address}, São Paulo`;

function directionsUrl(stops) {
  const q = stops.map(query);
  const params = new URLSearchParams({ api: 1, origin: q[0], destination: q.at(-1) });
  if (q.length > 2) params.set("waypoints", q.slice(1, -1).join("|"));
  return "https://www.google.com/maps/dir/?" + params;
}

function card(p, number) {
  const div = el("article", "place-card");
  const plate = button("plate", null, () => select(null, p));
  plate.append(el("span", "plate-area", p.neighborhood), el("span", "plate-name", (number ? `${number}. ` : "") + p.name));
  const meta = el("p", "meta");
  const tier = el("span", "price", "$".repeat(p.price));
  const [lo, hi] = PRICE_RANGES[p.price - 1];
  tier.title = `${hi === Infinity ? `R$${lo}+` : `R$${lo}–${hi}`} ${t("perPerson")}`;
  meta.append(el("span", null, t("types")[p.type]), el("span", null, t("cuisines")[p.cuisine] || p.cuisine), tier);
  if (!p.verified) meta.append(el("span", "unverified", t("unverified")));
  div.append(plate, meta, el("p", "address", p.address));
  if (p.note) div.append(el("p", "notes", tx(p.note)));
  if (p.tags.length) {
    const tags = el("ul", "tags");
    tags.append(...p.tags.map((tag) => el("li", null, tag)));
    div.append(tags);
  }
  div.append(link(t("openInMaps"), "https://www.google.com/maps/search/?" + new URLSearchParams({ api: 1, query: query(p) })));
  return div;
}

function filtered() {
  return places.filter((p) => (!type || p.type === type) && (!price || p.price === Number(price)));
}

function dropdown(label, value, options, onChange) {
  const s = el("select");
  s.setAttribute("aria-label", label);
  s.append(...options.map(([v, text]) => new Option(text, v, false, v === value)));
  s.addEventListener("change", () => onChange(s.value));
  return s;
}

function renderPanel() {
  panel.replaceChildren();
  if (route) {
    const stops = route.stops.map((s) => byId[s.place]);
    panel.append(button("back", t("back"), () => select()), el("h2", null, tx(route.title)));
    if (route.description) panel.append(el("p", "hint", tx(route.description)));
    panel.append(el("p", "cost", `${costRange(route.stops)} ${t("perPerson")}`), el("p", "hint", t("estimate")));
    panel.append(link(t("directions"), directionsUrl(stops)));
    route.stops.forEach((s, i) => {
      if (s.leg) panel.append(el("p", "leg", `${t("modes")[s.leg.mode]}: ${tx(s.leg.text)}`));
      panel.append(card(stops[i], i + 1));
      if (s.note) panel.append(el("p", "notes", tx(s.note)));
      if (s.spend) panel.append(el("p", "spend", `${t("stopSpend")}: R$${s.spend[0]}–${s.spend[1]}`));
    });
    return;
  }
  if (place) {
    panel.append(button("back", t("back"), () => select()), card(place));
    return;
  }
  const filters = el("div", "filters");
  filters.append(
    dropdown(t("typeLabel"), type, [["", t("allTypes")], ...Object.entries(t("types"))], (v) => { type = v; render(); }),
    dropdown(t("priceLabel"), price, [["", t("allPrices")], ...[1, 2, 3, 4].map((n) => [String(n), "$".repeat(n)])], (v) => { price = v; render(); }),
  );
  panel.append(filters, el("h2", null, t("routes")));
  if (!routes.length) panel.append(el("p", "hint", t("noRoutes")));
  panel.append(...routes.map((r) => button("route-button", tx(r.title), () => select(r))));
  const list = filtered();
  panel.append(el("h2", null, `${t("places")} (${list.length})`));
  panel.append(...[...list].sort((a, b) => a.name.localeCompare(b.name, lang)).map((p) => card(p)));
}

function renderMap() {
  if (!map) return;
  Object.values(markers).forEach((m) => m.remove());
  markers = {};
  const shown = route ? route.stops.map((s) => byId[s.place]) : filtered();
  shown.forEach((p, i) => {
    const b = button("marker" + (route || p === place ? " picked" : ""), route ? String(i + 1) : "", () => select(null, p));
    b.title = p.name;
    markers[p.id] = new maplibregl.Marker({ element: b }).setLngLat([p.lng, p.lat]).addTo(map);
    b.setAttribute("aria-label", p.name); // after Marker(), which sets a generic label
  });
  if (mapReady) {
    map.getSource("route").setData({
      type: "Feature",
      geometry: { type: "LineString", coordinates: route ? shown.map((p) => [p.lng, p.lat]) : [] },
    });
  }
}

function fit(list, animate = true) {
  if (!map || !list.length) return;
  const bounds = new maplibregl.LngLatBounds();
  list.forEach((p) => bounds.extend([p.lng, p.lat]));
  const sheet = PHONE.matches ? map.getContainer().clientHeight * (route || place ? 0.5 : 0.15) : 0;
  map.fitBounds(bounds, { padding: { top: 50, left: 40, right: 40, bottom: 40 + sheet }, maxZoom: 15, animate });
}

function render() {
  renderPanel();
  renderMap();
}

// select() = home, select(route), select(null, place)
function select(nextRoute = null, nextPlace = null) {
  route = nextRoute;
  place = nextPlace;
  // replaceState: Back should leave the site, not step through selections.
  history.replaceState(null, "", route ? `#${route.id}` : location.pathname + location.search);
  if (route || place) panelEl.dataset.sheet = "half";
  render();
  panel.scrollTop = 0;
  fit(route ? route.stops.map((s) => byId[s.place]) : place ? [place] : filtered());
}

function setLang(next) {
  lang = next;
  localStorage.setItem(LANG_KEY, lang);
  document.documentElement.lang = lang;
  document.getElementById("sheet-handle").setAttribute("aria-label", t("sheet"));
  document.querySelectorAll("#lang-switcher button").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang));
  if (places.length) render();
}

async function load(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

async function main() {
  document.querySelectorAll("#lang-switcher button").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
  document.getElementById("sheet-handle").addEventListener("click", () => {
    panelEl.dataset.sheet = panelEl.dataset.sheet === "half" ? "full" : panelEl.dataset.sheet === "full" ? "collapsed" : "half";
  });
  setLang(lang);
  [places, routes] = await Promise.all([load("data/places.json"), load("data/routes.json")]);
  byId = Object.fromEntries(places.map((p) => [p.id, p]));
  render(); // the list works even if the map library or tiles fail

  map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/positron",
    center: [-46.66, -23.56],
    zoom: 11.5,
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }));
  map.on("load", () => {
    map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    map.addLayer({ id: "route", type: "line", source: "route", paint: { "line-color": "#d2291c", "line-width": 3, "line-dasharray": [2, 1] } });
    mapReady = true;
    renderMap();
  });
  renderMap();
  const fromHash = routes.find((r) => `#${r.id}` === location.hash);
  if (fromHash) select(fromHash);
  else fit(places, false);
}

main().catch((err) => {
  panel.prepend(el("p", "hint", `${t("loadError")}: ${err.message}`));
  console.error(err);
});
