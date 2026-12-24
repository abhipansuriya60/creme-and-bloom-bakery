import { allowed, load, save } from "./_lib.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!allowed(req)) return res.status(401).json({ error: "Wrong or missing key" });
  if (req.method === "GET") return res.json(await load());
  if (req.method !== "POST") return res.status(405).end();
  const s = req.body;
  if (!s?.cakes || !s?.orders || !s?.settings) return res.status(400).json({ error: "Bad state" });
  const updatedAt = await save(s, s._updatedAt || "");
  return updatedAt ? res.json({ updatedAt }) : res.status(409).json({ error: "Stale" });
}
