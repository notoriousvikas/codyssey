function cartReducer(state = { items: [] }, action) {
  const items = state.items || [];
  switch (action.type) {
    case "ADD": {
      const addQty = action.item.qty || 1;
      const exists = items.some((i) => i.id === action.item.id);
      return {
        items: exists
          ? items.map((i) => (i.id === action.item.id ? { ...i, qty: i.qty + addQty } : i))
          : [...items, { ...action.item, qty: addQty }],
      };
    }
    case "SET_QTY":
      return {
        items: action.qty <= 0
          ? items.filter((i) => i.id !== action.id)
          : items.map((i) => (i.id === action.id ? { ...i, qty: action.qty } : i)),
      };
    case "REMOVE":
      return { items: items.filter((i) => i.id !== action.id) };
    case "CLEAR":
      return { items: [] };
    default:
      return state;
  }
}

function cartTotal(state) {
  return (state.items || []).reduce((sum, i) => sum + i.price * i.qty, 0);
}

module.exports = { cartReducer, cartTotal };
