# Shopping Cart Reducer

Implement `cartReducer(state, action)` and `cartTotal(state)` in `cart.js`.

Actions:
- `{ type: 'ADD', item: { id, name, price, qty? } }`
- `{ type: 'SET_QTY', id, qty }` (remove if `qty <= 0`)
- `{ type: 'REMOVE', id }`
- `{ type: 'CLEAR' }`