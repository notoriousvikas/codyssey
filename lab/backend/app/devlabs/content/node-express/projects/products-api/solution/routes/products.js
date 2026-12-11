const express = require("express");
const ctrl = require("../controllers/productController");
const router = express.Router();

router.get("/", ctrl.listProducts);
router.post("/", ctrl.createProduct);
router.get("/:id", ctrl.getProduct);
router.put("/:id", ctrl.updateProduct);
router.delete("/:id", ctrl.deleteProduct);

module.exports = router;
