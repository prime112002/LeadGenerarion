import express from "express";
import { Item } from "../models/Item.js";
const router = express.Router();

router.get("/", async (_, res) => {
  const items = await Item.find().sort({ name: 1 });
  res.json(items);
});

router.post("/", async (req, res) => {
  const { name, sku, quantity, price } = req.body;
  const doc = await Item.create({
    name: name.toLowerCase(),
    sku,
    quantity,
    price,
  });
  res.status(201).json(doc);
});

router.put("/:id", async (req, res) => {
  const doc = await Item.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
  });
  res.json(doc);
});

router.delete("/:id", async (req, res) => {
  await Item.findByIdAndDelete(req.params.id);
  res.status(204).end();
});

export default router;
