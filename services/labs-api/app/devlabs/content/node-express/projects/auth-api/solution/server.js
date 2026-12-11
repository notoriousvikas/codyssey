const express = require("express");
const authRoutes = require("./routes/auth");

const app = express();
app.use(express.json());
app.use("/api", authRoutes);
app.use((err, req, res, next) => {
  res.status(err.statusCode || 500).json({ error: err.message || "Internal server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Auth API on ${PORT}`));
