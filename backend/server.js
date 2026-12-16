const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
  })
);
app.use(express.json({ limit: "12mb" }));

app.use("/api/auth", require("./routes/auth"));
app.use("/api/products", require("./routes/products"));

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
