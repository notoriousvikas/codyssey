# Order Validation with Pydantic v2

Build `POST /api/orders` in `app/main.py` using Pydantic models.

## Rules
- `customer_email`: must contain `@` and `.`, normalized to lowercase
- `items`: list of `{ sku: str, qty: int >= 1, unit_price: float > 0 }`, at least 1 item
- `coupon_code`: optional string; if `'CAMPUS10'`, apply 10% discount
- Return `201` with `{ customer_email, item_count, total }` (rounded to 2 decimals).