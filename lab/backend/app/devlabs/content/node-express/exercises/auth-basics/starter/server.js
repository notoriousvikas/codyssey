const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json());

// Implement POST /auth/register, POST /auth/login, and GET /auth/me

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Auth server on ${PORT}`));
