import { allowed, version } from "./_lib.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!allowed(req)) return res.status(401).end();
  res.json({ updatedAt: await version() });
}
