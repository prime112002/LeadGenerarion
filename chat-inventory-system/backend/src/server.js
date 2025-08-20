import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import chatRoute from "./routes/chat.js";
import itemsRoute from "./routes/items.js";

const app = express();
const PORT = process.env.PORT || 5000;

const origins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors({ origin: (o, cb) => cb(null, true) })); // during dev allow all; change in prod
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/chat", chatRoute);
app.use("/items", itemsRoute);

async function start() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI missing in .env");
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "inventory" });
  console.log("✅ MongoDB connected");
  app.listen(PORT, () => console.log(`🚀 Server listening on :${PORT}`));
}

start().catch((e) => {
  console.error("❌ Mongo error:", e);
  process.exit(1);
});
