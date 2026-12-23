# sproutes

Lugares de comida e bebida em São Paulo que a gente gosta, num mapa, com rotas para turistar dentro de um orçamento.

Sem backend, sem build, sem framework. HTML/CSS/JS, [MapLibre GL](https://maplibre.org/), tiles do [OpenFreeMap](https://openfreemap.org/), dados em JSON.

## Rodar local

```bash
python3 -m http.server 8000
```

## Dados

- `data/places.json`: Lugares. `price` é o Tier por pessoa (1 até R$60, 2 R$60–120, 3 R$120–250, 4 acima). `verified: false` mostra o preço como estimado; troque para `true` depois de conferir tipo, cozinha e preço. `note` (`pt`/`en`) é opcional.
- `data/routes.json`: Rotas predefinidas. Formato em `docs/ROUTE_SCHEMA.md`; a skill `add-route` monta a partir de uma descrição.

Depois de editar: `python3 check.py`.

## Depois

Rota personalizada salva no navegador, filtro por orçamento, cálculo de transporte.
