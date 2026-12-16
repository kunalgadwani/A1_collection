const jwt = require("jsonwebtoken");

module.exports = function requireAdmin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ success: false, message: "Administrator login required." });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.role !== "admin" || payload.sub !== "store-admin") {
      return res.status(403).json({ success: false, message: "Administrator access only." });
    }
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Admin session expired. Please log in again." });
  }
};
