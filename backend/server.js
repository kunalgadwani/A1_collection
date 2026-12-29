const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
require("dotenv").config({ path: require("path").join(__dirname, ".env") });

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
  })
);
app.use(express.json({
  limit: "32mb",
  verify: (req, res, buffer) => { req.rawBody = Buffer.from(buffer); },
}));

app.use("/api/auth", require("./routes/auth"));
const productRoutes = require("./routes/products");
app.use("/api/products", productRoutes);
app.use("/api/payments", require("./routes/payments"));

// Return a clear response when image uploads exceed the JSON body limit.
app.use((error, req, res, next) => {
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "The uploaded images are too large. Use smaller JPG, PNG or WebP files (maximum 8 MB each)." });
  }
  if (error) {
    console.error("Request parsing error:", error.message);
    return res.status(400).json({ success: false, message: "The request could not be processed. Please check the product details and images." });
  }
  next();
});

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "A1_COLLECTION API is running.",
  });
});

app.get("/api/health", (req, res) => {
  const databaseConnected = mongoose.connection.readyState === 1;

  res.status(databaseConnected ? 200 : 503).json({
    success: databaseConnected,
    status: databaseConnected ? "healthy" : "database disconnected",
    database: databaseConnected ? "connected" : "disconnected",
    service: "A1_COLLECTION backend",
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  if (!process.env.MONGODB_URI) {
    console.error("MongoDB connection failed: MONGODB_URI is missing from backend/.env");
    process.exit(1);
  }

  if (!process.env.JWT_SECRET) {
    console.error("Authentication cannot start: JWT_SECRET is missing from backend/.env");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });

    console.log("MongoDB connected successfully!");
    try {
      const removed = await productRoutes.cleanupExpiredProducts();
      console.log(`Product expiry check complete. Removed ${removed} expired product(s).`);
    } catch (error) {
      console.error("Initial product expiry cleanup failed:", error.message);
    }
    setInterval(async () => {
      try {
        await productRoutes.cleanupExpiredProducts();
      } catch (error) {
        console.error("Scheduled product expiry cleanup failed:", error.message);
      }
    }, 60 * 1000);

    app.listen(PORT, () => {
      console.log(`A1_COLLECTION backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("MongoDB connection failed. Check your Atlas URI, password, and Network Access settings.");
    console.error(error.message);
    process.exit(1);
  }
}

startServer();
