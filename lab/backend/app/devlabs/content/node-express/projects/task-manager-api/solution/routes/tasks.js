const express = require("express");
const authenticate = require("../middleware/auth");
const ctrl = require("../controllers/taskController");
const router = express.Router();

router.use(authenticate);
router.get("/", ctrl.listTasks);
router.post("/", ctrl.createTask);
router.get("/:id", ctrl.getTask);
router.patch("/:id", ctrl.updateTask);
router.put("/:id", ctrl.updateTask);
router.delete("/:id", ctrl.deleteTask);

module.exports = router;
