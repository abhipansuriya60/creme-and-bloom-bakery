import { allowed, load, save } from "./_lib.js";
const STATUS = ["pending", "baking", "decorating", "ready", "delivered"];
const str = { type: "string" }, num = { type: "number" }, bool = { type: "boolean" };
const tool = (name, description, properties, required = []) => ({ name, description, inputSchema: { type: "object", properties, required } });
const TOOLS = [
  tool("get_shop_data", "Read one section of the bakery data", { section: { type: "string", enum: ["cakes", "orders", "ingredients", "customers", "settings"] } }, ["section"]),
  tool("create_order", "Create a new order", { customer_name: str, items: { type: "array", items: { type: "object", properties: { cake_id: str, qty: { type: "integer", minimum: 1 } }, required: ["cake_id", "qty"] } }, due_date: { type: "string", description: "YYYY-MM-DD" }, due_time: str, note: str, paid: bool }, ["customer_name", "items", "due_date"]),
  tool("update_order", "Change an order's status or payment", { order_id: str, status: { type: "string", enum: STATUS }, paid: bool }, ["order_id"]),
  tool("update_cake", "Change a cake's price or display stock", { cake_id: str, price: num, stock: { type: "integer", minimum: 0 } }, ["cake_id"]),
  tool("set_ingredient_quantity", "Set how much of an ingredient is in the pantry", { ingredient_id: str, quantity: { type: "number", minimum: 0 } }, ["ingredient_id", "quantity"]),
];
const find = (list, id) => { const x = list.find((i) => i.id === id); if (!x) throw new Error(`No item with id ${id}`); return x; };
const money = (n) => Number(n.toFixed(2));
function apply(s, name, a) {
  if (name === "create_order") {
    if (!a.items?.length) throw new Error("An order needs at least one item");
    const items = a.items.map(({ cake_id, qty }) => {
      const c = find(s.cakes, cake_id);
      if (!Number.isInteger(qty) || qty < 1 || qty > c.stock) throw new Error(`${c.name}: ${c.stock} in stock, asked for ${qty}`);
      c.stock -= qty; c.sold += qty;
      return { cakeId: c.id, name: c.name, qty, price: c.price };
    });
    const subtotal = money(items.reduce((t, i) => t + i.price * i.qty, 0));
    const tax = money(subtotal * (Number(s.settings.taxRate) || 0) / 100);
    const total = money(subtotal + tax);
    const cust = s.customers.find((c) => c.name.toLowerCase() === a.customer_name.toLowerCase());
    if (cust) { cust.ordersCount += 1; cust.totalSpent = money(cust.totalSpent + total); cust.points += Math.round(total * 0.7); }
    const id = `ORD-${Math.max(1055, ...s.orders.map((o) => Number(o.id.split("-")[1]) || 0)) + 1}`;
    const order = { id, customerId: cust?.id || "walk-in", customerName: a.customer_name, items, subtotal, tax, total, status: "pending", paid: !!a.paid, dueDate: a.due_date, dueTime: a.due_time || "15:00", channel: "Claude", note: a.note || "" };
    s.orders.unshift(order);
    return order;
  }
  if (name === "update_order") {
    const o = find(s.orders, a.order_id);
    if (a.status !== undefined) { if (!STATUS.includes(a.status)) throw new Error("Unknown status"); o.status = a.status; }
    if (a.paid !== undefined) o.paid = !!a.paid;
    return o;
  }
  if (name === "update_cake") {
    const c = find(s.cakes, a.cake_id);
    if (a.price !== undefined) c.price = Math.max(0, Number(a.price));
    if (a.stock !== undefined) c.stock = Math.max(0, Math.trunc(a.stock));
    const { image, ...rest } = c; return rest;
  }
  if (name === "set_ingredient_quantity") {
    const i = find(s.ingredients, a.ingredient_id);
    i.quantity = Math.max(0, Number(a.quantity)); return i;
  }
  throw new Error("Unknown tool");
}
async function call(name, args = {}) {
  for (let tries = 0; tries < 3; tries++) {
    const s = await load();
    if (name === "get_shop_data") {
      const d = s[args.section];
      return Array.isArray(d) ? d.map(({ image, ...rest }) => rest) : d;
    }
    const base = s._updatedAt || "";
    const out = apply(s, name, args);
    if (await save(s, base)) return out;
  }
  throw new Error("Shop data is busy, try again");
}
export default async function handler(req, res) {
  if (!allowed(req)) return res.status(403).json({ error: "Wrong or missing key" });
  if (req.method !== "POST") return res.status(405).end();
  const { id, method, params } = req.body || {};
  if (id === undefined) return res.status(202).end(); // notifications
  const reply = (result) => res.json({ jsonrpc: "2.0", id, result });
  if (method === "initialize") return reply({ protocolVersion: params?.protocolVersion || "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "creme-and-bloom", version: "1.0.0" } });
  if (method === "ping") return reply({});
  if (method === "tools/list") return reply({ tools: TOOLS });
  if (method === "tools/call") {
    try { return reply({ content: [{ type: "text", text: JSON.stringify(await call(params.name, params.arguments)) }] }); }
    catch (e) { return reply({ isError: true, content: [{ type: "text", text: e.message }] }); }
  }
  res.json({ jsonrpc: "2.0", id, error: { code: -32601, message: "Method not found" } });
}
