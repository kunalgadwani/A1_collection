const express = require("express");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Product = require("../models/Product");
const PaymentOrder = require("../models/PaymentOrder");

const router = express.Router();
const API_VERSION = "2025-01-01";

function cashfreeConfig() {
  const appId = process.env.CASHFREE_APP_ID;
  const secretKey = process.env.CASHFREE_SECRET_KEY;
  const mode = (process.env.CASHFREE_MODE || "sandbox").toLowerCase();
  if (!appId || !secretKey) {
    const error = new Error("Cashfree API credentials are not configured on the backend.");
    error.status = 503;
    throw error;
  }
  if (mode !== "sandbox" && mode !== "production") {
    const error = new Error("CASHFREE_MODE must be sandbox or production.");
    error.status = 500;
    throw error;
  }
  return {
    appId,
    secretKey,
    mode,
    baseUrl: mode === "production" ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg",
  };
}

function requireCustomer(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ success: false, message: "Please log in before checkout." });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== "user" || !payload.sub) {
      return res.status(403).json({ success: false, message: "Customer access only." });
    }
    req.customerId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Your session has expired. Please log in again." });
  }
}

function cashfreeHeaders(config) {
  return {
    "x-client-id": config.appId,
    "x-client-secret": config.secretKey,
    "x-api-version": API_VERSION,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

function safeEqualText(left, right) {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Create the order amount from current database prices; never trust prices sent by the browser.
router.post("/create-order", requireCustomer, async (req, res) => {
  let savedOrder;
  try {
    const config = cashfreeConfig();
    const user = await User.findById(req.customerId);
    if (!user) return res.status(404).json({ success: false, message: "Customer account not found. Please log in again." });

    const requestedItems = req.body?.items;
    if (!Array.isArray(requestedItems) || requestedItems.length === 0 || requestedItems.length > 50) {
      return res.status(400).json({ success: false, message: "Your cart is empty or contains too many items." });
    }

    const normalized = [];
    const productIds = [...new Set(requestedItems.map(item => String(item?.productId || "")))];
    if (productIds.some(id => !id)) return res.status(400).json({ success: false, message: "A cart item is invalid." });

    const products = await Product.find({
      productId: { $in: productIds },
      $or: [{ expiresAt: { $gt: new Date() } }, { expiresAt: { $exists: false } }],
    });
    const productMap = new Map(products.map(product => [product.productId, product]));

    for (const item of requestedItems) {
      const product = productMap.get(String(item.productId));
      const quantity = Number(item.quantity);
      const size = typeof item.size === "string" ? item.size.trim() : "";
      if (!product || !product.sizes.includes(size)) {
        return res.status(400).json({ success: false, message: "One or more cart items are no longer available. Please refresh your cart." });
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        return res.status(400).json({ success: false, message: "A cart quantity is invalid." });
      }
      normalized.push({
        productId: product.productId,
        name: product.name,
        category: product.category,
        subcategory: product.subcategory,
        size,
        unitPrice: product.priceMode === "bySize" ? Number(product.sizePrices.get(size) ?? product.price) : Number(product.price),
        quantity,
        imageUrl: product.imageUrl || "",
      });
    }

    const amount = Number(normalized.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2));
    if (!Number.isFinite(amount) || amount < 1) {
      return res.status(400).json({ success: false, message: "The order total must be at least ₹1." });
    }

    const customerPhone = user.mobileNumber.replace(/\D/g, "").slice(-10);
    if (customerPhone.length !== 10) {
      return res.status(400).json({ success: false, message: "Please update your account with a valid 10-digit mobile number before checkout." });
    }

    const orderId = `a1_${Date.now()}_${crypto.randomBytes(5).toString("hex")}`;
    const frontendUrl = (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/$/, "");
    savedOrder = await PaymentOrder.create({
      orderId,
      customer: user._id,
      customerSnapshot: { name: user.name, mobileNumber: user.mobileNumber, address: user.address },
      items: normalized,
      amount,
      currency: "INR",
      paymentStatus: "PENDING",
    });

    const cashfreeResponse = await fetch(`${config.baseUrl}/orders`, {
      method: "POST",
      headers: cashfreeHeaders(config),
      body: JSON.stringify({
        order_id: orderId,
        order_amount: amount,
        order_currency: "INR",
        customer_details: {
          customer_id: String(user.userId || user._id).slice(0, 50),
          customer_name: user.name,
          customer_phone: customerPhone,
        },
        order_meta: {
          return_url: `${frontendUrl}/payment/return?order_id={order_id}`,
          ...(process.env.BACKEND_PUBLIC_URL ? { notify_url: `${process.env.BACKEND_PUBLIC_URL.replace(/\/$/, "")}/api/payments/webhook` } : {}),
        },
        order_note: "A1 Collection online order",
      }),
    });
    const responseData = await cashfreeResponse.json().catch(() => ({}));
    if (!cashfreeResponse.ok || !responseData.payment_session_id) {
      await savedOrder.deleteOne();
      const message = responseData.message || responseData.type || "Cashfree could not create the payment session.";
      return res.status(502).json({ success: false, message });
    }

    savedOrder.paymentSessionId = responseData.payment_session_id;
    savedOrder.cashfreeOrderStatus = responseData.order_status || "ACTIVE";
    await savedOrder.save();

    return res.status(201).json({
      success: true,
      orderId,
      paymentSessionId: responseData.payment_session_id,
      mode: config.mode,
      amount,
      currency: "INR",
    });
  } catch (error) {
    if (savedOrder && !savedOrder.paymentSessionId) await savedOrder.deleteOne().catch(() => {});
    console.error("Cashfree create-order error:", error.message);
    return res.status(error.status || 500).json({ success: false, message: error.message || "Unable to start checkout." });
  }
});

// Always confirm the final order state with Cashfree on the server after the browser returns.
router.get("/verify/:orderId", requireCustomer, async (req, res) => {
  try {
    const config = cashfreeConfig();
    const order = await PaymentOrder.findOne({ orderId: req.params.orderId, customer: req.customerId });
    if (!order) return res.status(404).json({ success: false, message: "Order not found." });

    if (order.paymentStatus !== "PAID") {
      const response = await fetch(`${config.baseUrl}/orders/${encodeURIComponent(order.orderId)}`, {
        headers: cashfreeHeaders(config),
        cache: "no-store",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return res.status(502).json({ success: false, message: data.message || "Unable to verify payment with Cashfree." });
      }

      order.cashfreeOrderStatus = data.order_status || order.cashfreeOrderStatus;
      if (data.order_status === "PAID") {
        const paidAmount = Number(data.order_amount);
        if (!Number.isFinite(paidAmount) || paidAmount.toFixed(2) !== order.amount.toFixed(2) || data.order_currency !== order.currency) {
          return res.status(409).json({ success: false, message: "The verified payment amount does not match this order. Please contact support." });
        }
        order.paymentStatus = "PAID";
      } else if (data.order_status === "EXPIRED" || data.order_status === "TERMINATED") {
        order.paymentStatus = "FAILED";
      }
      await order.save();
    }

    return res.json({
      success: true,
      orderId: order.orderId,
      paymentStatus: order.paymentStatus,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error) {
    console.error("Cashfree verification error:", error.message);
    return res.status(error.status || 500).json({ success: false, message: error.message || "Unable to verify payment." });
  }
});

// Cashfree sends signed webhooks. The JSON middleware in server.js preserves the exact raw request body.
router.post("/webhook", async (req, res) => {
  try {
    const config = cashfreeConfig();
    const timestamp = req.headers["x-webhook-timestamp"];
    const signature = req.headers["x-webhook-signature"];
    if (!timestamp || !signature || !req.rawBody) {
      return res.status(400).json({ success: false, message: "Invalid webhook request." });
    }
    const expected = crypto.createHmac("sha256", config.secretKey)
      .update(String(timestamp) + req.rawBody.toString("utf8"))
      .digest("base64");
    if (!safeEqualText(signature, expected)) {
      return res.status(401).json({ success: false, message: "Webhook signature verification failed." });
    }

    const payload = req.body || {};
    const orderId = payload.data?.order?.order_id;
    const paymentStatus = payload.data?.payment?.payment_status;
    const cfPaymentId = payload.data?.payment?.cf_payment_id;
    if (!orderId) return res.status(400).json({ success: false, message: "Webhook order ID is missing." });

    const order = await PaymentOrder.findOne({ orderId });
    if (!order) return res.status(200).json({ success: true, received: true });

    if (paymentStatus === "SUCCESS") {
      order.paymentStatus = "PAID";
      order.paymentReference = cfPaymentId ? String(cfPaymentId) : order.paymentReference;
    } else if (paymentStatus === "FAILED" || paymentStatus === "USER_DROPPED") {
      if (order.paymentStatus !== "PAID") order.paymentStatus = "FAILED";
    }
    await order.save();
    return res.json({ success: true, received: true });
  } catch (error) {
    console.error("Cashfree webhook error:", error.message);
    return res.status(500).json({ success: false, message: "Webhook processing failed." });
  }
});

module.exports = router;
