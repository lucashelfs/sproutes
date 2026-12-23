---
name: add-route
description: Turn the curator's description of a crawl into a Rota predefinida in data/routes.json. Use when the user wants to add or change a route (rota, rolê, roteiro) on sproutes.
---

Shape and field rules: `docs/ROUTE_SCHEMA.md`. Vocabulary: `GLOSSARY.md`.
The Rota is the curator's voice: stops, order and tips come from them.

1. Read the schema, `data/routes.json` and `data/places.json`.
2. Match each stop to a Lugar `id`. A stop with no Lugar is added to `data/places.json` first: confirm it with the curator, source its address and coordinates, set `verified: false`.
3. **Always ask the Gasto da parada for every stop**, listing each with its tip and Tier: "quanto se gasta nesta parada? (faixa em R$, ou vazio para usar o Tier)". Write `spend` only from their answer. Ask together with any other open question, in one message.
4. Write `pt` and `en` for every text. Leg times are estimates from the coordinates (straight line × 1.3, 80 m/min); say so.
5. Show the Rota (order, legs, tips, spend, resulting total, any title or description you wrote) and wait for approval.
6. Write it, then run `python3 check.py` until it prints `ok`.
7. Report. Commit and push only when asked.
