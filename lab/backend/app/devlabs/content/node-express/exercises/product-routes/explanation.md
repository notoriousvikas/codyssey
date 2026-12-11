### Solution Walkthrough
Separating `routes/products.js` keeps `server.js` focused on app bootstrap. Comparing IDs as strings avoids `number` vs `string` mismatches with `req.params.id`.
