# Filterable Catalog API

Split your routes into `app/routers/items.py` using `APIRouter` and mount it in `app/main.py`.

## Endpoints
- `POST /api/items` -> `201` creates `{ id, name, category, price }`
- `GET /api/items` -> `200` list filtered by optional `category`, `max_price`, and `limit`
- `GET /api/items/{item_id}` -> `200` item or `404`