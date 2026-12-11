const express = require("express");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const productRoutes = require("./routes/products");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", db: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.use("/api/products", productRoutes);
app.use((req, res) => res.status(404).json({ error: "Not found" }));
app.use(errorHandler);

async function start() {
  await connectDB();
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Products API listening on ${PORT}`));
}
start();
