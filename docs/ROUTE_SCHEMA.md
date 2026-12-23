# Formato de Rota predefinida

Arquivo: `data/routes.json`, um array de Rotas. Escrito à mão pela Curadoria.

O exemplo abaixo só ilustra o formato. Não é uma Rota curada.

```json
[
  {
    "id": "exemplo-botecos-pompeia",
    "title": { "pt": "Botecos da Pompeia", "en": "Pompeia dive bars" },
    "description": { "pt": "Uma frase sobre o rolê.", "en": "One line about the crawl." },
    "neighborhood": "Pompeia",
    "theme": "boteco",
    "stops": [
      { "place": "lardo-bar-e-sebo" },
      {
        "place": "bico",
        "leg": { "mode": "walk", "text": { "pt": "Ao lado, 1 min.", "en": "Next door, 1 min." } }
      },
      {
        "place": "bar-da-dona-iria",
        "leg": { "mode": "walk", "text": { "pt": "A pé, 4 min.", "en": "4 min walk." } },
        "note": { "pt": "Feche a noite aqui.", "en": "End the night here." },
        "spend": [40, 60]
      }
    ]
  }
]
```

## Campos

| Campo | Obrigatório | Regra |
|---|---|---|
| `id` | sim | slug único em kebab-case, usado no link da Rota |
| `title` | sim | `pt` e `en` |
| `description` | não | `pt` e `en` |
| `neighborhood` | não | bairro, se a Rota for de um bairro |
| `theme` | não | tema, se a Rota for temática |
| `stops` | sim | pelo menos 2, na ordem de visita |
| `stops[].place` | sim | `id` de um Lugar em `data/places.json` |
| `stops[].leg` | a partir da 2ª parada | como chegar vindo da parada anterior |
| `stops[].leg.mode` | sim, se houver `leg` | `walk`, `transit` ou `app` |
| `stops[].leg.text` | sim, se houver `leg` | instrução escrita à mão, `pt` e `en` |
| `stops[].note` | não | dica da parada dentro desta Rota, `pt` e `en` |
| `stops[].spend` | não | Gasto da parada, `[min, max]` em R$ por pessoa |

Não se escreve na Rota: o total (soma, por parada, do `spend` ou, sem ele, do Tier de preço do Lugar) nem coordenadas (vêm do Lugar).
