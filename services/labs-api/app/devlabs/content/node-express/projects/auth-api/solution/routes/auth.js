const express = require("express");
const ctrl = require("../controllers/authController");
const { authenticate, requireRole } = require("../middleware/auth");
const router = express.Router();

router.post("/auth/register", ctrl.register);
router.post("/auth/login", ctrl.login);
router.get("/auth/me", authenticate, ctrl.me);
router.get("/admin/users", authenticate, requireRole("admin"), ctrl.listUsers);

module.exports = router;
