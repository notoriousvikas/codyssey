const express = require("express");
const app = express();
app.use(express.json());

// Implement POST /api/users with full field-level validation

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));
