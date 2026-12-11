const express = require("express");
const mongoose = require("mongoose");
const Note = require("./models/Note");

const app = express();
app.use(express.json());

// Connect to process.env.MONGODB_URI and implement POST/GET/DELETE /api/notes
