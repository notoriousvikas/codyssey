const express = require("express");
const productRoutes = require("./routes/products");

const app = express();
app.use(express.json());
app.use("/api/products", productRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));
