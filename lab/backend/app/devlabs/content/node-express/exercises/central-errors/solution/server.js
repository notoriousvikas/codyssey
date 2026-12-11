const express = require("express");
const { AppError, errorHandler } = require("./middleware/errorHandler");

const app = express();
app.use(express.json());

app.get("/items/:id", (req, res, next) => {
  if (req.params.id === "1") return res.json({ id: "1", name: "Widget" });
  next(new AppError("Item not found", 404, "ITEM_NOT_FOUND"));
});

app.get("/boom/sync", () => {
  throw new Error("db password leaked");
});

app.get("/boom/async", async (req, res, next) => {
  try {
    await Promise.reject(new Error("unexpected timeout"));
  } catch (err) {
    next(err);
  }
});

app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));
