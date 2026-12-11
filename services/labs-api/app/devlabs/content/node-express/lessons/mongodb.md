# MongoDB Integration with Mongoose

Connect once at startup using `process.env.MONGODB_URI`:
```js
const mongoose = require("mongoose");
await mongoose.connect(process.env.MONGODB_URI);
```
Define schemas with validation rules (`required`, `min`, `trim`) and timestamps (`{ timestamps: true }`). Always validate ObjectIds (`mongoose.isValidObjectId(id)`) before querying so malformed IDs return `400`/`404` instead of crashing with a `CastError`.
