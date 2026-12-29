const mongoose = require("mongoose");

const paymentOrderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  customerSnapshot: {
    name: { type: String, required: true },
    mobileNumber: { type: String, required: true },
    address: { type: String, required: true },
  },
  items: [{
    productId: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    subcategory: { type: String, required: true },
    size: { type: String, required: true },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, required: true },
    imageUrl: { type: String, default: "" },
  }],
  amount: { type: Number, required: true, min: 0.01 },
  currency: { type: String, default: "INR" },
  paymentSessionId: { type: String, default: "" },
  paymentStatus: { type: String, enum: ["PENDING", "PAID", "FAILED"], default: "PENDING", index: true },
  cashfreeOrderStatus: { type: String, default: "ACTIVE" },
  paymentReference: { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.models.PaymentOrder || mongoose.model("PaymentOrder", paymentOrderSchema);
