import fetch from "node-fetch";

const SYSTEM_PROMPT = `You are an assistant that outputs ONLY a JSON object representing an inventory command.
Allowed actions: add, update, delete, fetch.
- add: { "action":"add","item":"iphone","quantity":5, "price":600 }
- update: { "action":"update","item":"iphone","quantity":10, "price":500 }
- delete: { "action":"delete","item":"iphone" }
- fetch: { "action":"fetch" }
Reply with exactly one JSON object.`;

function safeNum(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n : undefined;
}

function heuristicParse(text) {
  const t = (text || "").toLowerCase();
  if (/\b(show|list|all|fetch|display)\b/.test(t)) return { action: "fetch" };
  const add = /\b(add|create|insert|increase)\b/.test(t);
  const del = /\b(delete|remove)\b/.test(t);
  const upd = /\b(update|set|change)\b/.test(t);
  const qtyMatch = t.match(/(-?\d+(\.\d+)?)/);
  const quantity = qtyMatch ? safeNum(qtyMatch[1]) : undefined;
  const priceMatch =
    t.match(/(\$|rs|rs\.?)\s?(-?\d+(\.\d+)?)/) ||
    t.match(/price\s+(-?\d+(\.\d+)?)/);
  const price = priceMatch
    ? safeNum(priceMatch[2] || priceMatch[1])
    : undefined;
  let item = (t.match(
    /(?:add|update|set|change|delete|remove)\s+([a-z0-9\-\s]+)/
  ) || [])[1];
  if (item) item = item.replace(/\d+.*/, "").trim();
  if (add && item)
    return { action: "add", item, quantity: quantity ?? 1, price };
  if (upd && item) return { action: "update", item, quantity, price };
  if (del && item) return { action: "delete", item };
  return { action: "fetch" };
}

export async function interpret(userText, { apiKey, model }) {
  if (!apiKey) return heuristicParse(userText);

  const body = {
    model: model || "openrouter/auto",
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: userText },
    ],
    max_tokens: 200,
  };

  try {
    const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!resp.ok) throw new Error(`OpenRouter ${resp.status}`);
    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    let parsed;
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = heuristicParse(userText);
    }
    // normalize
    const action = ["add", "update", "delete", "fetch"].includes(parsed?.action)
      ? parsed.action
      : "fetch";
    const item = parsed?.item
      ? String(parsed.item).toLowerCase().trim()
      : undefined;
    const quantity =
      parsed?.quantity !== undefined ? safeNum(parsed.quantity) : undefined;
    const price =
      parsed?.price !== undefined ? safeNum(parsed.price) : undefined;
    return { action, item, quantity, price, sku: parsed?.sku };
  } catch (err) {
    console.error("LLM error:", String(err));
    return heuristicParse(userText);
  }
}
