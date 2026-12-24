"""Zero-dependency Stdio MCP Server for Crème & Bloom Cake Shop Management.

Implements Model Context Protocol (JSON-RPC 2.0 over stdio) and reads/writes
the shared cake_shop_db.json database used by the live web dashboard.
"""
from __future__ import annotations

import argparse
import copy
import json
import sys
from pathlib import Path
from typing import Any

# Ensure local store module is importable regardless of CWD
sys.path.insert(0, str(Path(__file__).resolve().parent))

from store import (
    CURRENCY_RATES,
    SEED_DATA,
    STATUS_FLOW,
    ensure_db,
    find_by_id_or_name,
    fmt_money,
    load_db,
    save_db,
    tier_for_spend,
    uid,
)

IMAGE_PRESETS = {
    "strawberry": "assets/cake-strawberry.jpg",
    "chocolate": "assets/cake-chocolate.jpg",
    "wedding": "assets/cake-wedding.jpg",
    "pistachio": "assets/cake-pistachio.jpg",
    "cheesecake": "assets/cake-cheesecake.jpg",
    "cupcakes": "assets/cake-cupcakes.jpg",
}

DEFAULT_DATA_FILE = Path(__file__).resolve().parent / "cake_shop_db.json"
DATA_FILE = DEFAULT_DATA_FILE

TOOLS: list[dict[str, Any]] = [
    {
        "name": "shop_summary",
        "description": "Get the Crème & Bloom bakery overview: revenue, orders by kitchen stage, oven capacity load, display cake stock, low pantry alerts, and VIP customers.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "list_cakes",
        "description": "List or search cakes in the catalog, optionally filtered by category or low-stock status.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "category": {"type": "string", "description": "Filter by category (e.g. Birthday, Chocolate, Wedding, Fruit, Cheesecake, Cupcakes)."},
                "query": {"type": "string", "description": "Search text matching cake name or description."},
                "low_stock_only": {"type": "boolean", "description": "If true, return only cakes with stock <= 3."},
            },
        },
    },
    {
        "name": "get_cake",
        "description": "Look up full details of a single cake by ID or name.",
        "inputSchema": {
            "type": "object",
            "properties": {"cake": {"type": "string", "description": "Cake ID (e.g. ck-1) or name."}},
            "required": ["cake"],
        },
    },
    {
        "name": "add_cake",
        "description": "Add a new signature cake to the Crème & Bloom catalog.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": {"type": "string", "description": "Cake name."},
                "category": {"type": "string", "description": "Birthday, Chocolate, Wedding, Fruit, Cheesecake, or Cupcakes."},
                "price": {"type": "number", "description": "Base price in USD."},
                "weight": {"type": "string", "description": "Weight or size label (default '1.0 kg')."},
                "stock": {"type": "integer", "description": "Initial display stock count (default 6)."},
                "description": {"type": "string", "description": "Tasting notes or description."},
                "image_preset": {
                    "type": "string",
                    "enum": list(IMAGE_PRESETS.keys()),
                    "description": "Studio photography preset to display.",
                },
            },
            "required": ["name", "category", "price"],
        },
    },
    {
        "name": "update_cake",
        "description": "Update an existing cake's price, stock, category, weight, name, or description.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "cake": {"type": "string", "description": "Cake ID or name."},
                "name": {"type": "string"},
                "category": {"type": "string"},
                "price": {"type": "number"},
                "weight": {"type": "string"},
                "stock": {"type": "integer"},
                "stock_delta": {"type": "integer", "description": "Add or subtract from current stock."},
                "description": {"type": "string"},
            },
            "required": ["cake"],
        },
    },
    {
        "name": "delete_cake",
        "description": "Remove a cake from the catalog by ID or name.",
        "inputSchema": {
            "type": "object",
            "properties": {"cake": {"type": "string", "description": "Cake ID or name."}},
            "required": ["cake"],
        },
    },
    {
        "name": "list_orders",
        "description": "List bakery orders, optionally filtered by status, paid state, or search text.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "status": {"type": "string", "enum": STATUS_FLOW},
                "paid": {"type": "boolean"},
                "query": {"type": "string", "description": "Matches order ID, customer name, item name, or note."},
            },
        },
    },
    {
        "name": "create_order",
        "description": "Place a new order for one or more catalog cakes. Automatically computes tax/total, updates cake stock & sold count, customer loyalty points/tier, and 7-day revenue.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "customer_name": {"type": "string", "description": "Customer name (or 'Walk-in Guest')."},
                "items": {
                    "type": "array",
                    "description": "List of cakes to order.",
                    "items": {
                        "type": "object",
                        "properties": {
                            "cake": {"type": "string", "description": "Cake ID or name."},
                            "qty": {"type": "integer", "description": "Quantity (default 1)."},
                        },
                        "required": ["cake"],
                    },
                },
                "due_date": {"type": "string", "description": "YYYY-MM-DD pickup/delivery date."},
                "due_time": {"type": "string", "description": "HH:MM pickup/delivery time."},
                "note": {"type": "string", "description": "Inscription or special instructions."},
                "paid": {"type": "boolean", "description": "Whether already paid (default true)."},
                "channel": {"type": "string", "description": "Order channel (default 'MCP Assistant')."},
            },
            "required": ["customer_name", "items"],
        },
    },
    {
        "name": "create_custom_order",
        "description": "Design and submit a bespoke tiered custom cake order matching the Custom Cake Studio options and pricing.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "customer_name": {"type": "string"},
                "tiers": {"type": "integer", "enum": [1, 2, 3], "description": "Number of cake tiers (1, 2, or 3)."},
                "sponge": {"type": "string", "enum": ["vanilla", "chocolate", "redvelvet", "pistachio", "lemon"]},
                "frosting": {"type": "string", "enum": ["ivory", "blush", "mocha", "sage", "gold"]},
                "drip": {"type": "string", "enum": ["none", "dark", "berry", "caramel", "white"]},
                "toppers": {
                    "type": "array",
                    "items": {"type": "string", "enum": ["berries", "roses", "macarons", "goldleaf", "candles"]},
                },
                "inscription": {"type": "string", "description": "Short plaque message."},
                "due_date": {"type": "string", "description": "YYYY-MM-DD."},
                "paid": {"type": "boolean"},
            },
            "required": ["customer_name"],
        },
    },
    {
        "name": "update_order_status",
        "description": "Move an order to a specific kitchen stage (pending, baking, decorating, ready, delivered) or omit status to advance it to the next stage.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "order_id": {"type": "string", "description": "Order ID such as ORD-1050."},
                "status": {"type": "string", "enum": STATUS_FLOW, "description": "Target status; omit to advance one step."},
            },
            "required": ["order_id"],
        },
    },
    {
        "name": "toggle_order_paid",
        "description": "Mark an order as paid or unpaid.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "order_id": {"type": "string"},
                "paid": {"type": "boolean", "description": "Target paid state; omit to toggle."},
            },
            "required": ["order_id"],
        },
    },
    {
        "name": "cancel_order",
        "description": "Cancel and remove an order from the shop queue.",
        "inputSchema": {
            "type": "object",
            "properties": {"order_id": {"type": "string"}},
            "required": ["order_id"],
        },
    },
    {
        "name": "list_ingredients",
        "description": "List pantry ingredients with current quantities, max capacity, supplier, and low-stock flags.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "low_only": {"type": "boolean", "description": "If true, show only ingredients at or below alert level."},
            },
        },
    },
    {
        "name": "add_ingredient",
        "description": "Add a new ingredient or packaging item to the pantry inventory.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": {"type": "string"},
                "category": {"type": "string"},
                "supplier": {"type": "string"},
                "quantity": {"type": "number"},
                "max": {"type": "number"},
                "unit": {"type": "string"},
                "min_alert": {"type": "number"},
            },
            "required": ["name", "quantity", "max", "unit"],
        },
    },
    {
        "name": "update_ingredient_stock",
        "description": "Restock an ingredient to full capacity, adjust by a delta, or set an exact quantity.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "ingredient": {"type": "string", "description": "Ingredient ID or name."},
                "restock_full": {"type": "boolean", "description": "Set quantity to max capacity."},
                "quantity": {"type": "number", "description": "Exact quantity to set."},
                "delta": {"type": "number", "description": "Amount to add (positive) or consume (negative)."},
            },
            "required": ["ingredient"],
        },
    },
    {
        "name": "list_customers",
        "description": "List customers with VIP loyalty tiers, order counts, spend totals, points, and birthdays.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "tier": {"type": "string", "enum": ["Platinum", "Gold", "Silver", "Bronze"]},
                "query": {"type": "string"},
            },
        },
    },
    {
        "name": "add_customer",
        "description": "Add a new loyalty customer (includes 50 welcome points).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": {"type": "string"},
                "email": {"type": "string"},
                "phone": {"type": "string"},
                "birthday": {"type": "string"},
                "fav": {"type": "string"},
            },
            "required": ["name", "email"],
        },
    },
    {
        "name": "gift_loyalty_points",
        "description": "Award bonus loyalty points to a customer by ID or name.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "customer": {"type": "string"},
                "points": {"type": "integer", "description": "Points to add (default 50)."},
            },
            "required": ["customer"],
        },
    },
    {
        "name": "update_settings",
        "description": "Update shop name, owner name, phone, address, currency ($, ₹, €, £), tax rate, oven capacity, or sound toggle.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "shop_name": {"type": "string"},
                "owner_name": {"type": "string"},
                "phone": {"type": "string"},
                "address": {"type": "string"},
                "currency": {"type": "string", "enum": ["$", "₹", "€", "£"]},
                "tax_rate": {"type": "number"},
                "oven_capacity": {"type": "integer"},
                "sound_enabled": {"type": "boolean"},
            },
        },
    },
    {
        "name": "reset_demo_data",
        "description": "Reset the Crème & Bloom database back to the initial demo dataset.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
]


def _append_order(
    data: dict[str, Any],
    customer_name: str,
    items: list[dict[str, Any]],
    due_date: str,
    due_time: str,
    note: str,
    paid: bool,
    channel: str,
) -> dict[str, Any]:
    subtotal = round(sum(float(i["price"]) * int(i["qty"]) for i in items), 2)
    tax_rate = float(data["settings"].get("taxRate") or 0)
    tax = round(subtotal * (tax_rate / 100.0), 2)
    total = round(subtotal + tax, 2)

    existing_nums = [
        int(str(o["id"]).split("-")[1])
        for o in data["orders"]
        if str(o.get("id", "")).startswith("ORD-") and str(o["id"]).split("-")[1].isdigit()
    ]
    next_num = (max(existing_nums) + 1) if existing_nums else 1056

    cust = find_by_id_or_name(data["customers"], customer_name)
    if cust:
        cust["ordersCount"] = int(cust.get("ordersCount", 0)) + 1
        cust["totalSpent"] = round(float(cust.get("totalSpent", 0)) + total, 2)
        cust["points"] = int(cust.get("points", 0)) + round(total * 0.7)
        cust["tier"] = tier_for_spend(cust["totalSpent"])
    elif customer_name.strip().lower() != "walk-in guest":
        cust = {
            "id": uid("cu"),
            "name": customer_name.strip(),
            "email": f"{customer_name.strip().lower().replace(' ', '.')}@guest.com",
            "phone": "—",
            "ordersCount": 1,
            "totalSpent": total,
            "points": round(total * 0.7),
            "birthday": "—",
            "tier": tier_for_spend(total),
            "fav": items[0]["name"] if items else "Custom Cake",
        }
        data["customers"].insert(0, cust)

    order = {
        "id": f"ORD-{next_num}",
        "customerId": cust["id"] if cust else "walk-in",
        "customerName": customer_name.strip(),
        "items": items,
        "subtotal": subtotal,
        "tax": tax,
        "total": total,
        "status": "pending",
        "paid": bool(paid),
        "dueDate": due_date,
        "dueTime": due_time,
        "channel": channel,
        "note": note,
    }
    data["orders"].insert(0, order)

    d7 = data.get("revenue", {}).get("7d", [])
    if d7:
        d7[-1]["revenue"] = round(float(d7[-1]["revenue"]) + total)
        d7[-1]["orders"] = int(d7[-1]["orders"]) + 1
    return order


def execute_tool(name: str, args: dict[str, Any]) -> tuple[str, bool]:
    data = load_db(DATA_FILE)
    settings = data["settings"]

    if name == "shop_summary":
        total_rev = sum(float(o.get("total", 0)) for o in data["orders"])
        by_stage = {st: sum(1 for o in data["orders"] if o.get("status") == st) for st in STATUS_FLOW}
        active = sum(1 for o in data["orders"] if o.get("status") != "delivered")
        in_oven = sum(1 for o in data["orders"] if o.get("status") in {"pending", "baking", "decorating"})
        cap = max(1, int(settings.get("ovenCapacity", 12)))
        low_ings = [i for i in data["ingredients"] if float(i["quantity"]) <= float(i["minAlert"])]
        low_cakes = [c for c in data["cakes"] if int(c["stock"]) <= 3]
        vips = [c["name"] for c in data["customers"] if c.get("tier") in {"Platinum", "Gold"}]

        summary = {
            "shop": settings.get("shopName"),
            "activeOrderRevenue": fmt_money(total_rev, settings),
            "totalOrders": len(data["orders"]),
            "activeOrders": active,
            "ordersByStage": by_stage,
            "ovenLoad": f"{in_oven}/{cap} ({min(100, round(in_oven / cap * 100))}%)",
            "totalCakeSkus": len(data["cakes"]),
            "totalDisplayStock": sum(int(c["stock"]) for c in data["cakes"]),
            "lowStockCakes": [{"id": c["id"], "name": c["name"], "stock": c["stock"]} for c in low_cakes],
            "lowPantryIngredients": [
                {"id": i["id"], "name": i["name"], "quantity": i["quantity"], "unit": i["unit"], "minAlert": i["minAlert"]}
                for i in low_ings
            ],
            "vipCustomers": vips,
        }
        return json.dumps(summary, indent=2, ensure_ascii=False), False

    if name == "list_cakes":
        cakes = data["cakes"]
        cat = (args.get("category") or "").strip().lower()
        q = (args.get("query") or "").strip().lower()
        if cat:
            cakes = [c for c in cakes if c.get("category", "").lower() == cat]
        if q:
            cakes = [c for c in cakes if q in f"{c.get('name','')} {c.get('description','')} {c.get('category','')}".lower()]
        if args.get("low_stock_only"):
            cakes = [c for c in cakes if int(c.get("stock", 0)) <= 3]
        out = [
            {
                "id": c["id"],
                "name": c["name"],
                "category": c["category"],
                "price": fmt_money(c["price"], settings),
                "weight": c["weight"],
                "stock": c["stock"],
                "sold": c["sold"],
                "rating": c["rating"],
            }
            for c in cakes
        ]
        return json.dumps({"count": len(out), "cakes": out}, indent=2, ensure_ascii=False), False

    if name == "get_cake":
        cake = find_by_id_or_name(data["cakes"], args.get("cake", ""))
        if not cake:
            return f"Cake not found: {args.get('cake')}", True
        return json.dumps(cake, indent=2, ensure_ascii=False), False

    if name == "add_cake":
        preset = args.get("image_preset") or "strawberry"
        cake = {
            "id": uid("ck"),
            "name": str(args["name"]).strip(),
            "category": str(args["category"]).strip(),
            "price": round(float(args["price"]), 2),
            "weight": str(args.get("weight") or "1.0 kg"),
            "stock": max(0, int(args.get("stock", 6))),
            "sold": 0,
            "rating": 5.0,
            "prepHours": 3,
            "featured": False,
            "accent": "#C85A6C",
            "image": IMAGE_PRESETS.get(preset, IMAGE_PRESETS["strawberry"]),
            "description": str(args.get("description") or "Crafted fresh daily in our studio kitchen."),
        }
        data["cakes"].insert(0, cake)
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Added cake '{cake['name']}'", "cake": cake}, indent=2, ensure_ascii=False), False

    if name == "update_cake":
        cake = find_by_id_or_name(data["cakes"], args.get("cake", ""))
        if not cake:
            return f"Cake not found: {args.get('cake')}", True
        for field in ("name", "category", "weight", "description"):
            if field in args and args[field] is not None:
                cake[field] = str(args[field]).strip()
        if "price" in args and args["price"] is not None:
            cake["price"] = round(float(args["price"]), 2)
        if "stock" in args and args["stock"] is not None:
            cake["stock"] = max(0, int(args["stock"]))
        if "stock_delta" in args and args["stock_delta"] is not None:
            cake["stock"] = max(0, int(cake["stock"]) + int(args["stock_delta"]))
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Updated cake '{cake['name']}'", "cake": cake}, indent=2, ensure_ascii=False), False

    if name == "delete_cake":
        cake = find_by_id_or_name(data["cakes"], args.get("cake", ""))
        if not cake:
            return f"Cake not found: {args.get('cake')}", True
        data["cakes"] = [c for c in data["cakes"] if c["id"] != cake["id"]]
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Deleted cake '{cake['name']}' ({cake['id']})"}, indent=2), False

    if name == "list_orders":
        orders = data["orders"]
        if args.get("status"):
            orders = [o for o in orders if o.get("status") == args["status"]]
        if "paid" in args and args["paid"] is not None:
            orders = [o for o in orders if bool(o.get("paid")) == bool(args["paid"])]
        q = (args.get("query") or "").strip().lower()
        if q:
            orders = [
                o
                for o in orders
                if q in f"{o.get('id','')} {o.get('customerName','')} {o.get('note','')} {' '.join(x['name'] for x in o.get('items',[]))}".lower()
            ]
        return json.dumps({"count": len(orders), "orders": orders}, indent=2, ensure_ascii=False), False

    if name == "create_order":
        raw_items = args.get("items") or []
        if not raw_items:
            return "Order must contain at least one item.", True
        resolved = []
        for entry in raw_items:
            cake = find_by_id_or_name(data["cakes"], entry.get("cake", ""))
            if not cake:
                return f"Cake not found: {entry.get('cake')}", True
            qty = max(1, int(entry.get("qty", 1)))
            resolved.append({"cakeId": cake["id"], "name": cake["name"], "qty": qty, "price": cake["price"]})
            cake["stock"] = max(0, int(cake["stock"]) - qty)
            cake["sold"] = int(cake.get("sold", 0)) + qty
        order = _append_order(
            data,
            customer_name=str(args["customer_name"]),
            items=resolved,
            due_date=str(args.get("due_date") or "2026-12-25"),
            due_time=str(args.get("due_time") or "15:00"),
            note=str(args.get("note") or ""),
            paid=bool(args.get("paid", True)),
            channel=str(args.get("channel") or "MCP Assistant"),
        )
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Created order {order['id']} ({fmt_money(order['total'], settings)})", "order": order}, indent=2, ensure_ascii=False), False

    if name == "create_custom_order":
        opts = data.get("customOptions") or SEED_DATA["customOptions"]
        tiers = int(args.get("tiers", 2))
        sp_id = args.get("sponge", "redvelvet")
        fr_id = args.get("frosting", "ivory")
        dr_id = args.get("drip", "none")
        tp_ids = list(args.get("toppers") or [])
        sponge = next((x for x in opts["sponges"] if x["id"] == sp_id), opts["sponges"][0])
        frost = next((x for x in opts["frostings"] if x["id"] == fr_id), opts["frostings"][0])
        drip = next((x for x in opts["drips"] if x["id"] == dr_id), opts["drips"][0])
        toppers = [x for x in opts["toppers"] if x["id"] in tp_ids]
        base = {1: 48, 2: 96, 3: 158}.get(tiers, 96)
        price = base + sponge["price"] + frost["price"] + drip["price"] + sum(t["price"] for t in toppers)
        inscription = str(args.get("inscription") or "").strip()
        summary = f"Custom {tiers}-Tier ({sponge['name']} / {frost['name']})"
        note_parts = []
        if drip["id"] != "none":
            note_parts.append(f"Drip: {drip['name']}")
        if toppers:
            note_parts.append("Toppers: " + ", ".join(t["name"] for t in toppers))
        if inscription:
            note_parts.append(f'Inscription: "{inscription}"')
        order = _append_order(
            data,
            customer_name=str(args["customer_name"]),
            items=[{"cakeId": "custom", "name": summary, "qty": 1, "price": price}],
            due_date=str(args.get("due_date") or "2026-12-26"),
            due_time="14:00",
            note=" • ".join(note_parts) or "Bespoke studio cake",
            paid=bool(args.get("paid", False)),
            channel="Custom Studio",
        )
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Created custom order {order['id']} ({fmt_money(order['total'], settings)})", "order": order}, indent=2, ensure_ascii=False), False

    if name == "update_order_status":
        order = find_by_id_or_name(data["orders"], args.get("order_id", ""))
        if not order:
            return f"Order not found: {args.get('order_id')}", True
        target = args.get("status")
        if not target:
            cur_idx = STATUS_FLOW.index(order["status"]) if order["status"] in STATUS_FLOW else 0
            target = STATUS_FLOW[min(len(STATUS_FLOW) - 1, cur_idx + 1)]
        if target not in STATUS_FLOW:
            return f"Invalid status: {target}", True
        old = order["status"]
        order["status"] = target
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Moved {order['id']} from {old} to {target}", "order": order}, indent=2, ensure_ascii=False), False

    if name == "toggle_order_paid":
        order = find_by_id_or_name(data["orders"], args.get("order_id", ""))
        if not order:
            return f"Order not found: {args.get('order_id')}", True
        order["paid"] = bool(args["paid"]) if "paid" in args and args["paid"] is not None else not bool(order.get("paid"))
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"{order['id']} marked {'PAID' if order['paid'] else 'UNPAID'}", "order": order}, indent=2, ensure_ascii=False), False

    if name == "cancel_order":
        order = find_by_id_or_name(data["orders"], args.get("order_id", ""))
        if not order:
            return f"Order not found: {args.get('order_id')}", True
        data["orders"] = [o for o in data["orders"] if o["id"] != order["id"]]
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Cancelled order {order['id']}"}, indent=2), False

    if name == "list_ingredients":
        ings = data["ingredients"]
        if args.get("low_only"):
            ings = [i for i in ings if float(i["quantity"]) <= float(i["minAlert"])]
        return json.dumps({"count": len(ings), "ingredients": ings}, indent=2, ensure_ascii=False), False

    if name == "add_ingredient":
        ing = {
            "id": uid("ing"),
            "name": str(args["name"]).strip(),
            "category": str(args.get("category") or "Pantry"),
            "supplier": str(args.get("supplier") or "Local"),
            "quantity": float(args["quantity"]),
            "max": max(1.0, float(args["max"])),
            "unit": str(args["unit"]).strip(),
            "minAlert": float(args.get("min_alert", max(1.0, float(args["max"]) * 0.25))),
            "cost": 0,
        }
        data["ingredients"].insert(0, ing)
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Added ingredient '{ing['name']}'", "ingredient": ing}, indent=2, ensure_ascii=False), False

    if name == "update_ingredient_stock":
        ing = find_by_id_or_name(data["ingredients"], args.get("ingredient", ""))
        if not ing:
            return f"Ingredient not found: {args.get('ingredient')}", True
        if args.get("restock_full"):
            ing["quantity"] = ing["max"]
        elif "quantity" in args and args["quantity"] is not None:
            ing["quantity"] = max(0.0, round(float(args["quantity"]), 2))
        elif "delta" in args and args["delta"] is not None:
            ing["quantity"] = max(0.0, round(float(ing["quantity"]) + float(args["delta"]), 2))
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"{ing['name']} is now {ing['quantity']} / {ing['max']} {ing['unit']}", "ingredient": ing}, indent=2, ensure_ascii=False), False

    if name == "list_customers":
        custs = data["customers"]
        if args.get("tier"):
            custs = [c for c in custs if c.get("tier") == args["tier"]]
        q = (args.get("query") or "").strip().lower()
        if q:
            custs = [c for c in custs if q in f"{c.get('name','')} {c.get('email','')} {c.get('fav','')}".lower()]
        return json.dumps({"count": len(custs), "customers": custs}, indent=2, ensure_ascii=False), False

    if name == "add_customer":
        cust = {
            "id": uid("cu"),
            "name": str(args["name"]).strip(),
            "email": str(args["email"]).strip(),
            "phone": str(args.get("phone") or "—"),
            "birthday": str(args.get("birthday") or "—"),
            "fav": str(args.get("fav") or "Signature Cake"),
            "ordersCount": 0,
            "totalSpent": 0,
            "points": 50,
            "tier": "Bronze",
        }
        data["customers"].insert(0, cust)
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Added customer '{cust['name']}' with 50 welcome points", "customer": cust}, indent=2, ensure_ascii=False), False

    if name == "gift_loyalty_points":
        cust = find_by_id_or_name(data["customers"], args.get("customer", ""))
        if not cust:
            return f"Customer not found: {args.get('customer')}", True
        pts = int(args.get("points", 50))
        cust["points"] = max(0, int(cust.get("points", 0)) + pts)
        save_db(DATA_FILE, data)
        return json.dumps({"message": f"Gifted {pts} points to {cust['name']} (total: {cust['points']})", "customer": cust}, indent=2, ensure_ascii=False), False

    if name == "update_settings":
        mapping = {
            "shop_name": "shopName",
            "owner_name": "ownerName",
            "phone": "phone",
            "address": "address",
            "tax_rate": "taxRate",
            "oven_capacity": "ovenCapacity",
            "sound_enabled": "soundEnabled",
        }
        for k_in, k_out in mapping.items():
            if k_in in args and args[k_in] is not None:
                settings[k_out] = args[k_in]
        if "currency" in args and args["currency"] in CURRENCY_RATES:
            settings["currency"] = args["currency"]
            settings["currencyRate"] = CURRENCY_RATES[args["currency"]]
        save_db(DATA_FILE, data)
        return json.dumps({"message": "Settings updated", "settings": settings}, indent=2, ensure_ascii=False), False

    if name == "reset_demo_data":
        save_db(DATA_FILE, copy.deepcopy(SEED_DATA))
        return json.dumps({"message": "Crème & Bloom database reset to fresh demo data."}, indent=2), False

    return f"Unknown tool: {name}", True


def send_message(payload: dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(payload, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def handle_request(req: dict[str, Any]) -> None:
    method = req.get("method")
    req_id = req.get("id")
    params = req.get("params") or {}

    # Notifications have no id
    if req_id is None:
        return

    if method == "initialize":
        proto = params.get("protocolVersion") or "2024-11-05"
        send_message(
            {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "protocolVersion": proto,
                    "capabilities": {"tools": {"listChanged": False}},
                    "serverInfo": {"name": "creme-bloom-bakery-mcp", "version": "1.0.0"},
                },
            }
        )
        return

    if method == "ping":
        send_message({"jsonrpc": "2.0", "id": req_id, "result": {}})
        return

    if method == "tools/list":
        send_message({"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOLS}})
        return

    if method == "tools/call":
        t_name = params.get("name", "")
        t_args = params.get("arguments") or {}
        try:
            text, is_error = execute_tool(t_name, t_args)
            send_message(
                {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "content": [{"type": "text", "text": text}],
                        "isError": is_error,
                    },
                }
            )
        except Exception as exc:
            send_message(
                {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {
                        "content": [{"type": "text", "text": f"Error executing {t_name}: {exc}"}],
                        "isError": True,
                    },
                }
            )
        return

    send_message(
        {
            "jsonrpc": "2.0",
            "id": req_id,
            "error": {"code": -32601, "message": f"Method not found: {method}"},
        }
    )


def main() -> None:
    global DATA_FILE
    parser = argparse.ArgumentParser(description="Crème & Bloom Cake Shop MCP Server")
    parser.add_argument("--data-file", type=Path, default=DEFAULT_DATA_FILE)
    args = parser.parse_args()
    DATA_FILE = args.data_file
    ensure_db(DATA_FILE)

    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8", newline="\n")

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except json.JSONDecodeError as exc:
            send_message(
                {
                    "jsonrpc": "2.0",
                    "id": None,
                    "error": {"code": -32700, "message": f"Parse error: {exc}"},
                }
            )
            continue
        if isinstance(req, dict):
            handle_request(req)


if __name__ == "__main__":
    main()
