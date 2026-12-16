const mongoose = require("mongoose");
const crypto = require("crypto");

const userSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true,
    sparse: true,
    immutable: true,
    default: () => `A1U-${crypto.randomBytes(6).toString("hex").toUpperCase()}`,
  },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  mobileNumber: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: [/^\+?[0-9\s()-]{7,20}$/, "Please enter a valid mobile number."],
  },
  address: { type: String, required: true, trim: true, maxlength: 500 },
  password: { type: String, required: true, select: false },
}, { timestamps: true });

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
