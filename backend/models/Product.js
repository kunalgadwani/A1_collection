const mongoose = require("mongoose");
const crypto = require("crypto");

const productSchema = new mongoose.Schema({
  productId: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
    immutable: true,
    default: () => `A1P-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
  },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, trim: true },
  subcategory: { type: String, required: true, trim: true, maxlength: 80 },
  sizes: { type: [String], required: true, validate: v => Array.isArray(v) && v.length > 0 },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  price: { type: Number, required: true, min: 0 },
  imageUrl: { type: String, required: true },
  imagePath: { type: String, required: true },
  imageSha: { type: String, required: true },
  expiryDays: { type: Number, enum: [3, 4, 5], default: 3 },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), index: true },
}, { timestamps: true });

module.exports = mongoose.models.Product || mongoose.model("Product", productSchema);
