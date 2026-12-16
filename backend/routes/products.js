const express = require("express");
const crypto = require("crypto");
const Product = require("../models/Product");
const requireAdmin = require("../middleware/adminAuth");

const router = express.Router();
const OWNER = process.env.GITHUB_OWNER || "kunalgadwani";
const REPO = process.env.GITHUB_REPO || "A1_collection";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const IMAGE_DIR = "frontend/a1-collection/public/products";

function githubHeaders() {
  if (!process.env.GITHUB_TOKEN) throw new Error("GITHUB_TOKEN is not configured on the backend.");
  return {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
}

async function uploadImage(image) {
  if (!image || typeof image.base64 !== "string" || !image.type) {
    throw new Error("Please select a product image.");
  }
  const allowed = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const extension = allowed[image.type];
  if (!extension) throw new Error("Use a JPG, PNG or WebP image.");
  const buffer = Buffer.from(image.base64, "base64");
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) {
    throw new Error("Product images must be smaller than 8 MB.");
  }
  const filename = `${Date.now()}-${crypto.randomBytes(5).toString("hex")}.${extension}`;
  const path = `${IMAGE_DIR}/${filename}`;
  const response = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`, {
    method: "PUT",
    headers: githubHeaders(),
    body: JSON.stringify({
      message: `Add product image: ${filename}`,
      content: buffer.toString("base64"),
      branch: BRANCH,
    }),
  });
  const data = await response.json();
  if (!response.ok) {
    console.error("GitHub image upload failed:", data.message);
    throw new Error("GitHub could not store the image. Check the backend GitHub token permissions.");
  }
  return {
    imagePath: path,
    imageSha: data.content.sha,
    imageUrl: `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${path}`,
  };
}

async function removeImage(product, strict = false) {
  if (!product?.imagePath || !product?.imageSha) return;
  try {
    const response = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}/contents/${product.imagePath}`, {
      method: "DELETE",
      headers: githubHeaders(),
      body: JSON.stringify({
        message: `Remove product image: ${product.imagePath.split("/").pop()}`,
        sha: product.imageSha,
        branch: BRANCH,
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      console.error("Could not remove old product image from GitHub:", data.message || response.status);
      if (strict) throw new Error("GitHub image deletion failed; product expiry cleanup will retry.");
    }
  } catch (error) {
    console.error("Could not remove old product image from GitHub:", error.message);
    if (strict) throw error;
  }
}

async function cleanupExpiredProducts() {
  const now = new Date();
  const legacyProducts = await Product.find({ expiresAt: { $exists: false } });
  for (const product of legacyProducts) {
    const days = [3, 4, 5].includes(product.expiryDays) ? product.expiryDays : 3;
    const created = product.createdAt || now;
    product.expiryDays = days;
    product.expiresAt = new Date(new Date(created).getTime() + days * 24 * 60 * 60 * 1000);
    await product.save();
  }
  const expiredProducts = await Product.find({ expiresAt: { $lte: now } });
  for (const product of expiredProducts) {
    await removeImage(product, true);
    await product.deleteOne();
    console.log(`Automatically expired product ${product.productId || product._id}.`);
  }
  return expiredProducts.length;
}

async function ensureProductIds(products) {
  for (const product of products) {
    if (!product.productId) {
      product.productId = `A1P-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
      await product.save();
    }
  }
  return products;
}

function validateFields(body) {
  const { name, category, subcategory, sizes, description, price } = body || {};
  if (!name?.trim() || !category?.trim() || !subcategory?.trim() || !description?.trim()) {
    return "Product name, category, subcategory and description are required.";
  }
  if (!Array.isArray(sizes) || sizes.length === 0 || sizes.some(size => typeof size !== "string" || !size.trim())) {
    return "Select at least one product size.";
  }
  if (price === "" || price === undefined || !Number.isFinite(Number(price)) || Number(price) < 0) {
    return "Enter a valid product price.";
  }
  return null;
}

// Public storefront catalogue: customers can browse products without signing in.
router.get("/", async (req, res, next) => {
  try {
    const filter = { $or: [{ expiresAt: { $gt: new Date() } }, { expiresAt: { $exists: false } }] };
    if (req.query.category) {
      const requestedCategory = String(req.query.category).trim();
      filter.category = requestedCategory;
    }
    const products = await ensureProductIds(await Product.find(filter).sort({ createdAt: -1 }));
    const publicProducts = products.map(product => ({
      productId: product.productId,
      name: product.name,
      category: product.category,
      subcategory: product.subcategory,
      sizes: product.sizes,
      description: product.description,
      price: product.price,
      imageUrl: product.imageUrl,
      expiryDays: product.expiryDays || 3,
      expiresAt: product.expiresAt,
      createdAt: product.createdAt,
    }));
    res.set("Cache-Control", "no-store");
    res.json({ success: true, products: publicProducts });
  } catch (error) {
    console.error("Public product list error:", error.message);
    res.status(500).json({ success: false, message: "Unable to load products." });
  }
});

router.use(requireAdmin);

router.get("/admin", async (req, res) => {
  try {
    const products = await ensureProductIds(await Product.find().sort({ createdAt: -1 }));
    res.json({ success: true, products });
  } catch (error) {
    console.error("Product list error:", error.message);
    res.status(500).json({ success: false, message: "Unable to load products." });
  }
});

router.post("/", async (req, res) => {
  try {
    const validationError = validateFields(req.body);
    if (validationError) return res.status(400).json({ success: false, message: validationError });
    if (!req.body.image) return res.status(400).json({ success: false, message: "Please upload a product image." });

    const image = await uploadImage(req.body.image);
    const product = await Product.create({
      name: req.body.name.trim(),
      category: req.body.category.trim(),
      subcategory: req.body.subcategory.trim(),
      sizes: [...new Set(req.body.sizes.map(size => size.trim()))],
      description: req.body.description.trim(),
      price: Number(req.body.price),
      ...image,
      expiryDays: [3, 4, 5].includes(Number(req.body.expiryDays)) ? Number(req.body.expiryDays) : 3,
      expiresAt: new Date(Date.now() + ([3, 4, 5].includes(Number(req.body.expiryDays)) ? Number(req.body.expiryDays) : 3) * 24 * 60 * 60 * 1000),
    });
    res.status(201).json({ success: true, message: "Product published successfully.", product });
  } catch (error) {
    console.error("Product create error:", error.message);
    res.status(500).json({ success: false, message: error.message || "Unable to create product." });
  }
});

router.put("/:id", async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ success: false, message: "Invalid product ID." });
    const validationError = validateFields(req.body);
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });

    const previousImage = { imagePath: product.imagePath, imageSha: product.imageSha };
    let replacementImage = null;
    if (req.body.image) replacementImage = await uploadImage(req.body.image);
    Object.assign(product, {
      name: req.body.name.trim(),
      category: req.body.category.trim(),
      subcategory: req.body.subcategory.trim(),
      sizes: [...new Set(req.body.sizes.map(size => size.trim()))],
      description: req.body.description.trim(),
      price: Number(req.body.price),
      expiryDays: [3, 4, 5].includes(Number(req.body.expiryDays)) ? Number(req.body.expiryDays) : (product.expiryDays || 3),
      expiresAt: new Date(Date.now() + ([3, 4, 5].includes(Number(req.body.expiryDays)) ? Number(req.body.expiryDays) : (product.expiryDays || 3)) * 24 * 60 * 60 * 1000),
      ...(replacementImage || {}),
    });
    await product.save();
    if (replacementImage) await removeImage(previousImage);
    res.json({ success: true, message: "Product updated successfully.", product });
  } catch (error) {
    console.error("Product update error:", error.message);
    res.status(500).json({ success: false, message: error.message || "Unable to update product." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ success: false, message: "Invalid product ID." });
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ success: false, message: "Product not found." });
    await product.deleteOne();
    await removeImage(product);
    res.json({ success: true, message: "Product deleted successfully." });
  } catch (error) {
    console.error("Product delete error:", error.message);
    res.status(500).json({ success: false, message: "Unable to delete product." });
  }
});

router.cleanupExpiredProducts = cleanupExpiredProducts;

module.exports = router;
