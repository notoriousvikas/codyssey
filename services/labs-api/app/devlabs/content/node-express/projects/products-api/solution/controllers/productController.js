const mongoose = require("mongoose");
const Product = require("../models/Product");
const { AppError } = require("../middleware/errorHandler");

function validatePayload(body, partial = false) {
  const errors = [];
  if (!partial || body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) errors.push("name must be a non-empty string");
  }
  if (!partial || body.price !== undefined) {
    if (typeof body.price !== "number" || body.price < 0) errors.push("price must be a non-negative number");
  }
  if (body.stock !== undefined && (!Number.isInteger(body.stock) || body.stock < 0)) {
    errors.push("stock must be a non-negative integer");
  }
  if (errors.length) throw new AppError(errors.join("; "), 422);
}

exports.listProducts = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = Number(req.query.maxPrice);
    }
    const items = await Product.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (e) { next(e); }
};

exports.createProduct = async (req, res, next) => {
  try {
    validatePayload(req.body || {}, false);
    const created = await Product.create(req.body);
    res.status(201).json(created);
  } catch (e) { next(e); }
};

exports.getProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Product not found", 404);
    const item = await Product.findById(req.params.id);
    if (!item) throw new AppError("Product not found", 404);
    res.json(item);
  } catch (e) { next(e); }
};

exports.updateProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Product not found", 404);
    validatePayload(req.body || {}, true);
    const item = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!item) throw new AppError("Product not found", 404);
    res.json(item);
  } catch (e) { next(e); }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("Product not found", 404);
    const item = await Product.findByIdAndDelete(req.params.id);
    if (!item) throw new AppError("Product not found", 404);
    res.json({ deleted: true, id: String(item._id) });
  } catch (e) { next(e); }
};
