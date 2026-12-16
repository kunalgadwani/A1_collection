const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const router = express.Router();

function createToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
}

function normalizeMobile(value) {
  return typeof value === "string" ? value.trim().replace(/[\s()-]/g, "") : "";
}

function requireCustomer(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ success: false, message: "Please log in to continue." });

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

async function ensureUserId(user) {
  if (!user.userId) {
    user.userId = `A1U-${require("crypto").randomBytes(6).toString("hex").toUpperCase()}`;
    await user.save();
  }
  return user;
}

function customerDetails(user) {
  return {
    id: user.id,
    userId: user.userId,
    name: user.name,
    mobileNumber: user.mobileNumber,
    address: user.address,
    role: "user"
  };
}

router.post("/signup", async (req, res) => {
  try {
    const { name, address, password } = req.body || {};
    const mobileNumber = normalizeMobile(req.body?.mobileNumber);

    if (!name?.trim() || !mobileNumber || !address?.trim() || !password) {
      return res.status(400).json({ success: false, message: "Name, mobile number, address and password are required." });
    }
    if (!/^\+?[0-9]{7,15}$/.test(mobileNumber)) {
      return res.status(400).json({ success: false, message: "Please enter a valid mobile number." });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
    }
    if (await User.exists({ mobileNumber })) {
      return res.status(409).json({ success: false, message: "An account with this mobile number already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      name: name.trim(),
      mobileNumber,
      address: address.trim(),
      password: hashedPassword
    });
    await ensureUserId(user);
    const token = createToken({ sub: user.id, role: "user" });
    return res.status(201).json({
      success: true,
      message: "Account created successfully.",
      token,
      user: customerDetails(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "An account with this mobile number already exists." });
    }
    console.error("Signup error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to create your account right now." });
  }
});

router.post("/user/login", async (req, res) => {
  try {
    const mobileNumber = normalizeMobile(req.body?.mobileNumber);
    const password = req.body?.password;
    if (!mobileNumber || !password) {
      return res.status(400).json({ success: false, message: "Mobile number and password are required." });
    }
    const user = await User.findOne({ mobileNumber }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: "Incorrect mobile number or password." });
    }
    await ensureUserId(user);
    const token = createToken({ sub: user.id, role: "user" });
    return res.json({
      success: true,
      message: "Login successful.",
      token,
      user: customerDetails(user)
    });
  } catch (error) {
    console.error("User login error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to log in right now." });
  }
});

// Return the authenticated customer's saved profile.
router.get("/user/me", requireCustomer, async (req, res) => {
  try {
    const user = await User.findById(req.customerId);
    if (!user) return res.status(404).json({ success: false, message: "Customer account not found." });
    await ensureUserId(user);
    return res.json({ success: true, user: customerDetails(user) });
  } catch (error) {
    console.error("Profile fetch error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to load your profile right now." });
  }
});

// Update only the authenticated customer's own profile.
router.patch("/user/me", requireCustomer, async (req, res) => {
  try {
    const { name, address } = req.body || {};
    const mobileNumber = normalizeMobile(req.body?.mobileNumber);

    if (!name?.trim() || !mobileNumber || !address?.trim()) {
      return res.status(400).json({ success: false, message: "Name, mobile number and address are required." });
    }
    if (!/^\+?[0-9]{7,15}$/.test(mobileNumber)) {
      return res.status(400).json({ success: false, message: "Please enter a valid mobile number." });
    }

    const duplicate = await User.exists({ mobileNumber, _id: { $ne: req.customerId } });
    if (duplicate) {
      return res.status(409).json({ success: false, message: "That mobile number is already linked to another account." });
    }

    const user = await User.findByIdAndUpdate(
      req.customerId,
      { $set: { name: name.trim(), mobileNumber, address: address.trim() } },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ success: false, message: "Customer account not found." });
    await ensureUserId(user);

    return res.json({ success: true, message: "Your account details have been updated.", user: customerDetails(user) });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "That mobile number is already linked to another account." });
    }
    console.error("Profile update error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to update your details right now." });
  }
});

router.post("/admin/login", async (req, res) => {
  try {
    const { adminId, password } = req.body || {};
    if (!process.env.ADMIN_ID || !process.env.ADMIN_PASSWORD_HASH) {
      return res.status(503).json({ success: false, message: "Admin login has not been configured on the server." });
    }
    if (!adminId || !password) return res.status(400).json({ success: false, message: "Admin ID and password are required." });
    const idMatches = adminId.trim().toLowerCase() === process.env.ADMIN_ID.trim().toLowerCase();
    const passwordMatches = await bcrypt.compare(password, process.env.ADMIN_PASSWORD_HASH);
    if (!idMatches || !passwordMatches) return res.status(401).json({ success: false, message: "Invalid admin ID or password." });
    const token = createToken({ sub: "store-admin", role: "admin" });
    return res.json({ success: true, message: "Admin login successful.", token, user: { id: "store-admin", name: "Store Admin", role: "admin" } });
  } catch (error) {
    console.error("Admin login error:", error.message);
    return res.status(500).json({ success: false, message: "Unable to log in right now." });
  }
});

module.exports = router;
