const express = require("express");
const mongoose = require("mongoose");
const Note = require("./models/Note");

const app = express();
app.use(express.json());

app.post("/api/notes", async (req, res) => {
  const { title, body = "" } = req.body || {};
  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "title is required" });
  }
  const note = await Note.create({ title: title.trim(), body });
  res.status(201).json(note);
});

app.get("/api/notes", async (req, res) => {
  const notes = await Note.find().sort({ createdAt: -1 });
  res.json(notes);
});

app.delete("/api/notes/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "Note not found" });
  }
  const deleted = await Note.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Note not found" });
  res.json({ deleted: true });
});

async function start() {
  await mongoose.connect(process.env.MONGODB_URI);
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Notes API listening on ${PORT}`));
}
start();
