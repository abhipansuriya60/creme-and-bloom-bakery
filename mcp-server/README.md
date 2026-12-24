# Crème & Bloom — MCP Server & Live Sync API

Zero-dependency Python 3.11+ **Model Context Protocol (MCP)** server for the **Crème & Bloom** cake shop management website. Supports **both Stdio** (Antigravity / Claude Desktop / Cursor) and **Streamable HTTP `/mcp`** (Claude.ai web / remote clients).

## Files
- `cake_shop_mcp_server.py` — Stdio JSON-RPC 2.0 MCP server (20 tools)
- `server.py` — Threaded HTTP server serving the website + `/api/state`, `/api/health`, and Streamable HTTP `/mcp`
- `store.py` — Shared atomic JSON database helpers & seed data
- `cake_shop_db.json` — Shared live database (auto-created on first run)
- `claude_desktop_config.json` — Ready-to-copy config snippet for Claude Desktop

## Start the Live-Synced Server
```powershell
python "c:\Users\ABHI\Downloads\cake-shop-management\mcp-server\server.py" --port 8765
```
- Website: `http://localhost:8765` (shows green **`MCP Live`** badge)
- Remote Streamable HTTP MCP Endpoint: `http://localhost:8765/mcp`

## Connect to Claude

### Option A: Claude.ai (Live Website)
1. Expose your running local server over HTTPS (for example, using Cloudflare Tunnel):
   ```powershell
   cloudflared tunnel --url http://127.0.0.1:8765
   ```
   Copy the generated `https://<random>.trycloudflare.com` URL and append `/mcp`.
2. In **Claude.ai** → **Settings** → **Connectors** → **Add custom connector**:
   - Name: `Crème & Bloom Bakery`
   - Remote MCP server URL: `https://<random>.trycloudflare.com/mcp`
3. Keep `http://localhost:8765` open — every tool call from Claude updates your live website automatically in ~2 seconds!

### Option B: Claude Desktop (Windows)
Copy `claude_desktop_config.json` into:
`%APPDATA%\Claude\claude_desktop_config.json` (or merge the `"creme-bloom-bakery"` entry inside `"mcpServers"`), then restart Claude Desktop.

## Available MCP Tools (20)
1. `shop_summary` — KPI overview, revenue, orders by stage, oven load, low alerts, VIPs
2. `list_cakes` — List/filter/search cakes
3. `get_cake` — Full cake details by ID or name
4. `add_cake` — Add a new signature cake
5. `update_cake` — Edit price, stock, stock delta, weight, category, or description
6. `delete_cake` — Remove a cake from the catalog
7. `list_orders` — Filter orders by status, paid state, or search query
8. `create_order` — Place catalog cake order (auto-updates tax, stock, customer points/tier, revenue)
9. `create_custom_order` — Place bespoke tiered cake order matching Custom Cake Studio
10. `update_order_status` — Move or advance order (`pending → baking → decorating → ready → delivered`)
11. `toggle_order_paid` — Mark order Paid/Unpaid
12. `cancel_order` — Cancel and delete order
13. `list_ingredients` — View pantry stock (optional `low_only`)
14. `add_ingredient` — Add pantry ingredient
15. `update_ingredient_stock` — Restock full, adjust delta, or set exact qty
16. `list_customers` — View guests & VIP tiers
17. `add_customer` — Add loyalty customer (+50 welcome points)
18. `gift_loyalty_points` — Award bonus loyalty points
19. `update_settings` — Edit shop profile, currency (`$`/`₹`/`€`/`£`), tax, oven capacity, sound
20. `reset_demo_data` — Restore fresh demo dataset
