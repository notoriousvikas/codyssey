const express = require("express");
const { AppError, errorHandler } = require("./middleware/errorHandler");

const app = express();
app.use(express.json());

// Implement /items/:id, /boom/sync, /boom/async and register errorHandler

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));
