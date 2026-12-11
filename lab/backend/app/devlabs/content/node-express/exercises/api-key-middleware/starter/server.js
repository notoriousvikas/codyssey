const express = require("express");
const requireApiKey = require("./middleware/apiKey");

const app = express();
app.use(express.json());

// TODO: add global timing middleware setting X-Response-Time-Ms

// TODO: add GET /public and protected GET /api/secret

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Listening on ${PORT}`));
