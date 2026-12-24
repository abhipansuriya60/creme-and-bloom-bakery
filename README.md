# Crème & Bloom — Cake Shop Management

An animated luxury patisserie management website paired with a zero-dependency Python **MCP Server** for live AI-assisted bakery operations.

## Features
- **Dashboard**: Floating cake hero collage, animated KPI counters, interactive SVG revenue & category donut charts, live bake queue, and pantry alerts.
- **Cake Catalog**: 3D tilt-and-sheen cards, grid/table toggle, category filters, stock steppers, CRUD modal, and Quick Order cart.
- **Orders & Kitchen Board**: 5-stage Kanban board (`Pending → Baking → Decorating → Ready → Delivered`) with drag-and-drop, one-click advance buttons, and printable receipts.
- **Custom Cake Studio**: Live animated layered SVG cake designer with tiers, sponge/frosting/drip/toppers, flickering candles, inscription plaque, and dynamic pricing.
- **Ingredients & Customers**: Low-stock progress tracking, restock actions, VIP loyalty tiers (`Bronze`–`Platinum`), and bonus points gifting.
- **Settings**: Shop profile, currency switcher (`$` / `₹` / `€` / `£`), tax rate, oven capacity, chimes, JSON backup export, and demo reset.

## Deploy on Vercel
This repo deploys directly as a zero-build static site on Vercel (`vercel.json` included):
1. Push this folder to a GitHub repository.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Leave Framework Preset as **Other** (no build command needed) and click **Deploy**.

> Note: On Vercel static hosting, the app persists edits in browser `localStorage` (`Local Mode`). Run `mcp-server/server.py` locally for live bidirectional **MCP Live** sync.

## Local MCP Server (20 Tools)
```powershell
python mcp-server/server.py --port 8765
```
See [mcp-server/README.md](mcp-server/README.md) for the full tool reference.
