const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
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
