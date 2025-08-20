import express from "express";
import { Item } from "../models/Item.js";
import { interpret } from "../services/llm.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { message } = req.body || {};
    if (!message || typeof message !== "string")
      return res.status(400).json({ error: "message required" });

    const cmd = await interpret(message, {
      apiKey: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL,
    });

    let data, text;
    switch (cmd.action) {
      case "add": {
        const query = cmd.sku ? { sku: cmd.sku } : { name: cmd.item };
        const doc = await Item.findOneAndUpdate(
          query,
          {
            $setOnInsert: {
              name: cmd.item,
              sku: cmd.sku || null,
              price: cmd.price ?? 0,
            },
            $inc: { quantity: cmd.quantity ?? 1 },
          },
          { new: true, upsert: true }
        );
        text = `✅ Added ${cmd.quantity ?? 1} to ${doc.name}. New qty: ${
          doc.quantity
        }`;
        data = doc;
        break;
      }
      case "update": {
        const query = cmd.sku ? { sku: cmd.sku } : { name: cmd.item };
        const update = {};
        if (cmd.quantity !== undefined) update.quantity = cmd.quantity;
        if (cmd.price !== undefined) update.price = cmd.price;
        const doc = await Item.findOneAndUpdate(
          query,
          { $set: update },
          { new: true }
        );
        if (!doc) return res.status(404).json({ error: "Item not found" });
        text = `✏️ Updated ${doc.name}`;
        data = doc;
        break;
      }
      case "delete": {
        const query = cmd.sku ? { sku: cmd.sku } : { name: cmd.item };
        const doc = await Item.findOneAndDelete(query);
        if (!doc) return res.status(404).json({ error: "Item not found" });
        text = `🗑️ Deleted ${doc.name}`;
        data = doc;
        break;
      }
      case "fetch":
      default: {
        const items = await Item.find().sort({ name: 1 });
        text = items.length ? "📦 Inventory returned" : "📦 Inventory empty";
        data = items;
      }
    }
    return res.json({ ok: true, command: cmd, message: text, data });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: String(err.message || err) });
  }
});

export default router;
