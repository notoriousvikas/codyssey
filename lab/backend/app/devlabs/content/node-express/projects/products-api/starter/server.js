const express = require("express");
const connectDB = require("./config/db");
const productRoutes = require("./routes/products");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
app.use(express.json());

// TODO: add GET /health, mount /api/products, register errorHandler, and start after connectDB()
