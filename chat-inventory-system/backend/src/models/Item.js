import mongoose from "mongoose";

const ItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, lowercase: true },
    sku: { type: String, trim: true, default: null },
    quantity: { type: Number, default: 0, min: 0 },
    price: { type: Number, default: 0, min: 0 },
    metadata: { type: Object, default: {} },
  },
  { timestamps: true }
);

export const Item = mongoose.model("Item", ItemSchema);
