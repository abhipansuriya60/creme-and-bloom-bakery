import SEED from "./_seed.js";
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
async function redis(...cmd) {
  const r = await fetch(URL_, { method: "POST", headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
export function allowed(req) {
  const secret = process.env.SHOP_KEY;
  const q = new URL(req.url, "http://x").searchParams.get("key");
  return !!secret && (q === secret || req.headers.authorization === `Bearer ${secret}`);
}
export async function load() {
  const raw = await redis("GET", "shop:state");
  return raw ? JSON.parse(raw) : { ...structuredClone(SEED), _updatedAt: "" };
}
export const version = async () => (await redis("GET", "shop:ver")) || "";
// Atomic compare-and-set, so the browser and Claude can't silently overwrite each other
const CAS = "if (redis.call('GET',KEYS[2]) or '')==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2]) redis.call('SET',KEYS[2],ARGV[3]) return 1 end return 0";
export async function save(state, base) {
  const next = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  state._updatedAt = next;
  const ok = await redis("EVAL", CAS, 2, "shop:state", "shop:ver", base, JSON.stringify(state), next);
  return ok ? next : null;
}
