/* =========================================================
   Crème & Bloom — Cake Shop Management Application Engine
   ========================================================= */
(() => {
  "use strict";

  const STORAGE_KEY = "creme_bloom_state_v1";
  const STATUS_FLOW = ["pending", "baking", "decorating", "ready", "delivered"];
  const STATUS_META = {
    pending: { label: "Pending", color: "#8B746C", progress: 12 },
    baking: { label: "Baking", color: "#C98E4B", progress: 42 },
    decorating: { label: "Decorating", color: "#7B5B87", progress: 70 },
    ready: { label: "Ready", color: "#4F7A5B", progress: 92 },
    delivered: { label: "Delivered", color: "#2B1B17", progress: 100 }
  };
  const CURRENCY_RATES = { "$": 1, "₹": 84, "€": 0.92, "£": 0.79 };

  const VIEW_HEADERS = {
    dashboard: { title: "Dashboard", sub: "Daily bake overview, revenue pulse & urgent queue" },
    catalog: { title: "Cake Catalog", sub: "Curate signature creations, pricing & display stock" },
    orders: { title: "Orders & Kitchen", sub: "Drag orders across stations or update status in one click" },
    studio: { title: "Custom Cake Studio", sub: "Live interactive layered cake designer & bespoke ordering" },
    inventory: { title: "Ingredients & Stock", sub: "Monitor pantry freshness, low-stock alerts & restocks" },
    customers: { title: "Customers & Loyalty", sub: "VIP tiers, birthday reminders & sweet rewards" },
    settings: { title: "Shop Settings", sub: "Brand profile, currency, tax rate & data backup" }
  };

  /* ---------- State ---------- */
  let state = loadState();
  let ui = {
    view: "dashboard",
    search: "",
    revRange: "7d",
    catalogCat: "All",
    catalogLayout: "grid",
    ordersMode: "kanban",
    orderFilter: "all",
    cart: [],
    studio: {
      tiers: 2,
      sponge: "redvelvet",
      frosting: "ivory",
      drip: "berry",
      toppers: ["berries", "goldleaf"],
      inscription: "Happy Birthday!",
      customerName: "",
      dueDate: "2026-12-26",
      note: ""
    }
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.cakes && parsed.orders && parsed.settings) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Storage load failed, using seed:", e);
    }
    return deepClone(window.SEED_DATA);
  }

  let liveSync = {
    enabled: false,
    lastUpdatedAt: null,
    saving: false
  };

  function setSyncUi(connected) {
    const pill = document.getElementById("sync-pill");
    const lbl = document.getElementById("sync-label");
    if (!pill || !lbl) return;
    pill.classList.toggle("live", connected);
    lbl.textContent = connected ? "MCP Live" : "Local Mode";
    pill.title = connected
      ? "Synced live with Crème & Bloom MCP server database"
      : "Using browser localStorage (start mcp-server/server.py for live MCP sync)";
  }

  async function pushStateToServer() {
    if (!liveSync.enabled) return;
    liveSync.saving = true;
    try {
      const res = await fetch("/api/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(state)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.updatedAt) liveSync.lastUpdatedAt = json.updatedAt;
      }
    } catch (_) {
      liveSync.enabled = false;
      setSyncUi(false);
    } finally {
      liveSync.saving = false;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Storage save failed:", e);
    }
    refreshSidebarStats();
    pushStateToServer();
  }

  async function initLiveSync() {
    if (window.location.protocol === "file:") {
      setSyncUi(false);
      return;
    }
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      if (!res.ok) {
        setSyncUi(false);
        return;
      }
      const remote = await res.json();
      if (remote && remote.cakes && remote.orders && remote.settings) {
        state = remote;
        liveSync.enabled = true;
        liveSync.lastUpdatedAt = remote._updatedAt || null;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
        setSyncUi(true);
        refreshSidebarStats();
        renderCurrentView();
      }
    } catch (_) {
      setSyncUi(false);
      return;
    }

    // Poll health for live updates made by MCP tools
    setInterval(async () => {
      if (liveSync.saving) return;
      try {
        const hRes = await fetch("/api/health", { cache: "no-store" });
        if (!hRes.ok) {
          if (liveSync.enabled) { liveSync.enabled = false; setSyncUi(false); }
          return;
        }
        const h = await hRes.json();
        if (!liveSync.enabled) { liveSync.enabled = true; setSyncUi(true); }
        if (h.updatedAt && h.updatedAt !== liveSync.lastUpdatedAt) {
          const sRes = await fetch("/api/state", { cache: "no-store" });
          if (sRes.ok) {
            const remote = await sRes.json();
            if (remote && remote.cakes && remote.orders) {
              state = remote;
              liveSync.lastUpdatedAt = remote._updatedAt || h.updatedAt;
              try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
              refreshSidebarStats();
              if (!modalBackdrop.classList.contains("open") && ui.view !== "studio") {
                renderCurrentView();
              }
              playChime("soft");
              toast("Synced live update from MCP server", "success");
            }
          }
        }
      } catch (_) {
        if (liveSync.enabled) { liveSync.enabled = false; setSyncUi(false); }
      }
    }, 1800);
  }

  /* ---------- Formatting & Helpers ---------- */
  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function fmtMoney(amount) {
    const rate = Number(state.settings.currencyRate) || 1;
    const val = Number(amount || 0) * rate;
    const sym = state.settings.currency || "$";
    if (sym === "₹") {
      return `${sym}${Math.round(val).toLocaleString("en-IN")}`;
    }
    return `${sym}${val.toLocaleString("en-US", { minimumFractionDigits: val % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;
  }

  function uid(prefix) {
    return `${prefix}-${Math.random().toString(36).slice(2, 7)}-${Date.now().toString(36).slice(-3)}`;
  }

  function initials(name) {
    return (name || "CB")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
  }

  function tierForSpend(spent) {
    if (spent >= 550) return "Platinum";
    if (spent >= 350) return "Gold";
    if (spent >= 200) return "Silver";
    return "Bronze";
  }

  /* ---------- Subtle Web Audio Chime ---------- */
  function playChime(type = "soft") {
    if (!state.settings.soundEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;
      const notes = type === "success" ? [523.25, 659.25, 783.99] : type === "step" ? [440, 554.37] : [587.33];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.0001, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.06, now + i * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.08 + 0.32);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.35);
      });
    } catch (_) {
      /* AudioContext blocked before gesture */
    }
  }

  /* ---------- Confetti / Sprinkle Celebration Canvas ---------- */
  const confettiCanvas = document.getElementById("confetti-canvas");
  const confettiCtx = confettiCanvas.getContext("2d");
  let particles = [];
  let confettiRaf = null;

  function resizeCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function burstSprinkles(originX, originY, count = 48) {
    const colors = ["#C85A6C", "#E8B67A", "#F2C6CE", "#4F7A5B", "#C98E4B", "#FFFDF9", "#8E6F9B"];
    const x0 = originX ?? window.innerWidth * 0.5;
    const y0 = originY ?? window.innerHeight * 0.36;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 8.5;
      particles.push({
        x: x0,
        y: y0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4.2,
        w: 6 + Math.random() * 6,
        h: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.25,
        life: 1,
        decay: 0.012 + Math.random() * 0.012,
        color: colors[i % colors.length]
      });
    }
    if (!confettiRaf) tickConfetti();
  }

  function tickConfetti() {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    particles = particles.filter((p) => p.life > 0.02);
    for (const p of particles) {
      p.vy += 0.22;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.985;
      p.rot += p.vRot;
      p.life -= p.decay;
      confettiCtx.save();
      confettiCtx.translate(p.x, p.y);
      confettiCtx.rotate(p.rot);
      confettiCtx.globalAlpha = Math.max(0, p.life);
      confettiCtx.fillStyle = p.color;
      confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      confettiCtx.restore();
    }
    if (particles.length) {
      confettiRaf = requestAnimationFrame(tickConfetti);
    } else {
      confettiRaf = null;
      confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  /* ---------- Toast Notifications ---------- */
  function toast(message, type = "info") {
    const stack = document.getElementById("toast-stack");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.innerHTML = `<span class="toast-dot"></span><span>${esc(message)}</span><span class="toast-bar"></span>`;
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 320);
    }, 3200);
  }

  /* ---------- Button Ripple ---------- */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".btn");
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const r = document.createElement("span");
    const size = Math.max(rect.width, rect.height);
    r.className = "ripple";
    r.style.width = r.style.height = `${size}px`;
    r.style.left = `${e.clientX - rect.left - size / 2}px`;
    r.style.top = `${e.clientY - rect.top - size / 2}px`;
    btn.appendChild(r);
    setTimeout(() => r.remove(), 580);
  });

  /* ---------- Animated Counters ---------- */
  function animateCounters(root) {
    root.querySelectorAll("[data-count]").forEach((el) => {
      const target = parseFloat(el.dataset.count) || 0;
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      const decimals = Number(el.dataset.decimals || 0);
      const isMoney = el.dataset.money === "1";
      const start = performance.now();
      const dur = 820;

      function frame(now) {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        const cur = target * eased;
        if (isMoney) {
          el.textContent = fmtMoney(cur);
        } else {
          el.textContent = `${prefix}${decimals ? cur.toFixed(decimals) : Math.round(cur).toLocaleString()}${suffix}`;
        }
        if (t < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  /* ---------- 3D Card Tilt Physics ---------- */
  function bindTiltCards(root) {
    root.querySelectorAll(".cake-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }

  /* ---------- Modal & Drawer ---------- */
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");

  function openModal(title, html, onMount) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.add("open");
    modalBackdrop.setAttribute("aria-hidden", "false");
    if (typeof onMount === "function") onMount(modalBody);
  }

  function closeModal() {
    modalBackdrop.classList.remove("open");
    modalBackdrop.setAttribute("aria-hidden", "true");
  }

  document.getElementById("modal-close").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  const posDrawer = document.getElementById("pos-drawer");
  const drawerBackdrop = document.getElementById("drawer-backdrop");

  function openDrawer() {
    renderPosDrawer();
    posDrawer.classList.add("open");
    drawerBackdrop.classList.add("open");
  }

  function closeDrawer() {
    posDrawer.classList.remove("open");
    drawerBackdrop.classList.remove("open");
  }

  document.getElementById("pos-drawer-btn").addEventListener("click", openDrawer);
  document.getElementById("drawer-close").addEventListener("click", closeDrawer);
  drawerBackdrop.addEventListener("click", closeDrawer);

  /* ---------- Sidebar & Navigation ---------- */
  const sidebar = document.getElementById("sidebar");
  const sidebarBackdrop = document.getElementById("sidebar-backdrop");

  function closeSidebarMobile() {
    sidebar.classList.remove("open");
    sidebarBackdrop.classList.remove("open");
  }

  document.getElementById("menu-toggle").addEventListener("click", () => {
    sidebar.classList.add("open");
    sidebarBackdrop.classList.add("open");
  });
  document.getElementById("sidebar-close").addEventListener("click", closeSidebarMobile);
  sidebarBackdrop.addEventListener("click", closeSidebarMobile);

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      switchView(btn.dataset.view);
      closeSidebarMobile();
    });
  });

  function switchView(view) {
    if (!VIEW_HEADERS[view]) view = "dashboard";
    ui.view = view;
    document.querySelectorAll(".nav-item").forEach((b) => {
      b.classList.toggle("active", b.dataset.view === view);
    });
    document.getElementById("page-title").textContent = VIEW_HEADERS[view].title;
    document.getElementById("page-subtitle").textContent = VIEW_HEADERS[view].sub;
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function refreshSidebarStats() {
    document.getElementById("nav-cake-count").textContent = state.cakes.length;
    const activeOrders = state.orders.filter((o) => o.status !== "delivered").length;
    document.getElementById("nav-active-orders").textContent = activeOrders;
    const lowStock = state.ingredients.filter((i) => i.quantity <= i.minAlert).length;
    const lowBadge = document.getElementById("nav-low-stock");
    lowBadge.textContent = lowStock;
    lowBadge.classList.toggle("hidden", lowStock === 0);

    const cap = Math.max(1, Number(state.settings.ovenCapacity) || 12);
    const inOven = state.orders.filter((o) => ["pending", "baking", "decorating"].includes(o.status)).length;
    const pct = Math.min(100, Math.round((inOven / cap) * 100));
    document.getElementById("oven-pct").textContent = `${pct}%`;
    document.getElementById("oven-fill").style.width = `${pct}%`;
    document.getElementById("oven-meta").textContent = `${inOven} / ${cap} active bakes`;

    const owner = state.settings.ownerName || "Maya Sharma";
    document.getElementById("sidebar-owner").textContent = owner;
    document.querySelector(".baker-avatar").textContent = initials(owner);
    document.querySelector(".brand-name").textContent = state.settings.shopName || "Crème & Bloom";

    const totalCart = ui.cart.reduce((s, c) => s + c.qty, 0);
    const pill = document.getElementById("cart-count-pill");
    pill.textContent = totalCart;
    pill.classList.toggle("hidden", totalCart === 0);

    const sOn = document.getElementById("sound-icon-on");
    const sOff = document.getElementById("sound-icon-off");
    sOn.classList.toggle("hidden", !state.settings.soundEnabled);
    sOff.classList.toggle("hidden", !!state.settings.soundEnabled);
  }

  document.getElementById("sound-toggle-btn").addEventListener("click", () => {
    state.settings.soundEnabled = !state.settings.soundEnabled;
    saveState();
    playChime("soft");
    toast(state.settings.soundEnabled ? "Bakery chime turned on" : "Bakery chime muted");
  });

  document.getElementById("global-search-input").addEventListener("input", (e) => {
    ui.search = e.target.value.trim().toLowerCase();
    if (ui.view === "dashboard" && ui.search.length > 0) {
      switchView("catalog");
      return;
    }
    renderCurrentView();
  });

  /* ---------- Cart Helpers ---------- */
  function addToCart(cakeId) {
    const cake = state.cakes.find((c) => c.id === cakeId);
    if (!cake) return;
    const existing = ui.cart.find((item) => item.cakeId === cakeId);
    if (existing) {
      existing.qty += 1;
    } else {
      ui.cart.push({ cakeId: cake.id, name: cake.name, price: cake.price, image: cake.image, qty: 1 });
    }
    refreshSidebarStats();
    const pill = document.getElementById("cart-count-pill");
    pill.classList.remove("pop");
    void pill.offsetWidth;
    pill.classList.add("pop");
    playChime("soft");
    toast(`Added ${cake.name} to Quick Order`, "success");
    if (posDrawer.classList.contains("open")) renderPosDrawer();
  }

  function renderPosDrawer() {
    const root = document.getElementById("pos-drawer-body");
    const subtotal = ui.cart.reduce((s, c) => s + c.price * c.qty, 0);
    const taxRate = Number(state.settings.taxRate) || 0;
    const tax = subtotal * (taxRate / 100);
    const total = subtotal + tax;

    if (ui.cart.length === 0) {
      root.innerHTML = `
        <div class="empty-state">
          <h3>Your order tray is empty</h3>
          <p class="muted-sm">Add cakes from the catalog or pick a quick favorite below.</p>
          <div style="margin-top:18px; display:flex; flex-direction:column; gap:8px;">
            ${state.cakes.slice(0, 4).map((c) => `
              <button class="btn btn-ghost btn-sm" data-quick-add="${c.id}" style="justify-content:space-between;">
                <span>${esc(c.name)}</span>
                <strong>${fmtMoney(c.price)}</strong>
              </button>
            `).join("")}
          </div>
        </div>
      `;
      root.querySelectorAll("[data-quick-add]").forEach((b) => {
        b.addEventListener("click", () => addToCart(b.dataset.quickAdd));
      });
      return;
    }

    root.innerHTML = `
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${ui.cart.map((item) => `
          <div class="cart-item">
            <img src="${esc(item.image)}" alt="${esc(item.name)}" />
            <div class="cart-item-info">
              <div class="cart-item-title">${esc(item.name)}</div>
              <div class="muted-sm">${fmtMoney(item.price)} each</div>
            </div>
            <div class="qty-stepper">
              <button data-cart-dec="${item.cakeId}">−</button>
              <span>${item.qty}</span>
              <button data-cart-inc="${item.cakeId}">+</button>
            </div>
          </div>
        `).join("")}
      </div>

      <div class="form-field">
        <label for="pos-customer">Customer Name</label>
        <input id="pos-customer" class="input" list="customer-list-dl" placeholder="Walk-in Guest or choose customer" />
        <datalist id="customer-list-dl">
          ${state.customers.map((c) => `<option value="${esc(c.name)}"></option>`).join("")}
        </datalist>
      </div>

      <div class="form-grid">
        <div class="form-field">
          <label for="pos-date">Pickup / Due Date</label>
          <input id="pos-date" type="date" class="input" value="2026-12-24" />
        </div>
        <div class="form-field">
          <label for="pos-time">Time</label>
          <input id="pos-time" type="time" class="input" value="17:00" />
        </div>
      </div>

      <div class="form-field">
        <label for="pos-note">Cake Inscription / Note</label>
        <textarea id="pos-note" class="textarea" placeholder="e.g. Happy Anniversary! Gold script..."></textarea>
      </div>

      <label style="display:flex; align-items:center; gap:9px; font-size:13px; font-weight:600; cursor:pointer;">
        <input type="checkbox" id="pos-paid" checked /> Mark order as Paid
      </label>

      <div class="summary-box">
        <div class="summary-row"><span>Subtotal</span><strong>${fmtMoney(subtotal)}</strong></div>
        <div class="summary-row"><span>Tax (${taxRate}%)</span><strong>${fmtMoney(tax)}</strong></div>
        <div class="summary-row total"><span>Total</span><span>${fmtMoney(total)}</span></div>
      </div>

      <div style="display:flex; gap:10px; margin-top:auto;">
        <button class="btn btn-ghost" id="pos-clear-btn">Clear</button>
        <button class="btn btn-primary" id="pos-submit-btn" style="flex:1;">Place Bakery Order</button>
      </div>
    `;

    root.querySelectorAll("[data-cart-inc]").forEach((b) => {
      b.addEventListener("click", () => {
        const it = ui.cart.find((x) => x.cakeId === b.dataset.cartInc);
        if (it) it.qty += 1;
        refreshSidebarStats();
        renderPosDrawer();
      });
    });
    root.querySelectorAll("[data-cart-dec]").forEach((b) => {
      b.addEventListener("click", () => {
        const idx = ui.cart.findIndex((x) => x.cakeId === b.dataset.cartDec);
        if (idx >= 0) {
          ui.cart[idx].qty -= 1;
          if (ui.cart[idx].qty <= 0) ui.cart.splice(idx, 1);
        }
        refreshSidebarStats();
        renderPosDrawer();
      });
    });
    root.querySelector("#pos-clear-btn").addEventListener("click", () => {
      ui.cart = [];
      refreshSidebarStats();
      renderPosDrawer();
    });
    root.querySelector("#pos-submit-btn").addEventListener("click", (e) => {
      const cname = root.querySelector("#pos-customer").value.trim() || "Walk-in Guest";
      const dueDate = root.querySelector("#pos-date").value || "2026-12-24";
      const dueTime = root.querySelector("#pos-time").value || "17:00";
      const note = root.querySelector("#pos-note").value.trim();
      const paid = root.querySelector("#pos-paid").checked;

      createOrder({
        customerName: cname,
        items: ui.cart.map((x) => ({ cakeId: x.cakeId, name: x.name, qty: x.qty, price: x.price })),
        dueDate, dueTime, note, paid, channel: "POS Counter"
      });

      // Decrement cake stock gently
      ui.cart.forEach((ci) => {
        const cake = state.cakes.find((k) => k.id === ci.cakeId);
        if (cake) {
          cake.stock = Math.max(0, cake.stock - ci.qty);
          cake.sold += ci.qty;
        }
      });

      ui.cart = [];
      saveState();
      closeDrawer();
      const rect = e.target.getBoundingClientRect();
      burstSprinkles(rect.left + rect.width / 2, rect.top, 60);
      playChime("success");
      toast(`Order created for ${cname}!`, "success");
      renderCurrentView();
    });
  }

  function createOrder({ customerName, items, dueDate, dueTime, note, paid, channel }) {
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const tax = subtotal * ((Number(state.settings.taxRate) || 0) / 100);
    const total = Number((subtotal + tax).toFixed(2));
    const nextNum = 1056 + state.orders.length;

    let cust = state.customers.find((c) => c.name.toLowerCase() === customerName.toLowerCase());
    if (cust) {
      cust.ordersCount += 1;
      cust.totalSpent = Number((cust.totalSpent + total).toFixed(2));
      cust.points += Math.round(total * 0.7);
      cust.tier = tierForSpend(cust.totalSpent);
    } else if (customerName !== "Walk-in Guest") {
      cust = {
        id: uid("cu"),
        name: customerName,
        email: `${customerName.toLowerCase().replace(/\s+/g, ".")}@guest.com`,
        phone: "—",
        ordersCount: 1,
        totalSpent: total,
        points: Math.round(total * 0.7),
        birthday: "—",
        tier: tierForSpend(total),
        fav: items[0]?.name || "Custom Cake"
      };
      state.customers.unshift(cust);
    }

    const order = {
      id: `ORD-${nextNum}`,
      customerId: cust?.id || "walk-in",
      customerName,
      items,
      subtotal,
      tax,
      total,
      status: "pending",
      paid: !!paid,
      dueDate: dueDate || "2026-12-25",
      dueTime: dueTime || "15:00",
      channel: channel || "Online",
      note: note || ""
    };
    state.orders.unshift(order);

    // Update last revenue bar smoothly
    const d7 = state.revenue["7d"];
    if (d7 && d7.length) {
      d7[d7.length - 1].revenue += Math.round(total);
      d7[d7.length - 1].orders += 1;
    }
    return order;
  }

  /* ---------- Render Dispatcher ---------- */
  function renderCurrentView() {
    const root = document.getElementById("view-root");
    switch (ui.view) {
      case "dashboard": renderDashboard(root); break;
      case "catalog": renderCatalog(root); break;
      case "orders": renderOrders(root); break;
      case "studio": renderStudio(root); break;
      case "inventory": renderInventory(root); break;
      case "customers": renderCustomers(root); break;
      case "settings": renderSettings(root); break;
      default: renderDashboard(root);
    }
    animateCounters(root);
    bindTiltCards(root);
    refreshSidebarStats();
  }

  /* =========================================================
     VIEW 1: DASHBOARD
     ========================================================= */
  function renderDashboard(root) {
    const totalRevenue = state.orders.reduce((s, o) => s + o.total, 0);
    const activeOrders = state.orders.filter((o) => o.status !== "delivered");
    const totalStock = state.cakes.reduce((s, c) => s + c.stock, 0);
    const lowIngs = state.ingredients.filter((i) => i.quantity <= i.minAlert);

    const revSeries = state.revenue[ui.revRange] || state.revenue["7d"];
    const catTotals = {};
    state.cakes.forEach((c) => { catTotals[c.category] = (catTotals[c.category] || 0) + c.sold; });
    const catEntries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
    const totalSold = catEntries.reduce((s, [, v]) => s + v, 0) || 1;
    const catColors = ["#C85A6C", "#5A382C", "#C98E4B", "#4F7A5B", "#7B5B87", "#D88E9B"];

    root.innerHTML = `
      <section class="hero-banner reveal" style="--i:0">
        <div>
          <div class="hero-eyebrow">Fresh From The Oven • Live Studio</div>
          <h2 class="hero-title">Craft every cake with <em>grace</em> &amp; rhythm.</h2>
          <p class="hero-desc">Track today's bake queue, manage signature creations, monitor pantry levels, and design custom tiered cakes with real-time pricing.</p>
          <div class="hero-actions">
            <button class="btn btn-primary" id="hero-new-order">
              <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
              New Quick Order
            </button>
            <button class="btn btn-dark" id="hero-studio-btn">
              <svg viewBox="0 0 24 24"><path d="m12 3-1.9 5.8-5.8 1.9 5.8 1.9L12 18.4l1.9-5.8 5.8-1.9-5.8-1.9L12 3Z"/></svg>
              Custom Cake Studio
            </button>
            <button class="btn btn-ghost" id="hero-add-cake">+ Add Cake</button>
          </div>
        </div>
        <div class="hero-collage" aria-hidden="true">
          <div class="hero-photo p1"><img src="assets/cake-chocolate.jpg" alt="" /></div>
          <div class="hero-photo p2"><img src="assets/cake-strawberry.jpg" alt="" /></div>
          <div class="hero-photo p3"><img src="assets/cake-cupcakes.jpg" alt="" /></div>
        </div>
      </section>

      <section class="kpi-grid">
        <div class="kpi-card reveal" style="--i:1; --kpi-tint: rgba(200,90,108,0.13); --kpi-color: #A64253;">
          <div class="kpi-top">
            <div class="kpi-icon"><svg viewBox="0 0 24 24"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></div>
            <span class="kpi-trend">+18.4%</span>
          </div>
          <div class="kpi-value" data-count="${totalRevenue}" data-money="1">${fmtMoney(0)}</div>
          <div class="kpi-label">Active Order Revenue</div>
        </div>
        <div class="kpi-card reveal" style="--i:2; --kpi-tint: rgba(201,142,75,0.16); --kpi-color: #8E5E24;">
          <div class="kpi-top">
            <div class="kpi-icon"><svg viewBox="0 0 24 24"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg></div>
            <span class="kpi-trend">Live</span>
          </div>
          <div class="kpi-value" data-count="${activeOrders.length}">0</div>
          <div class="kpi-label">Orders in Kitchen Queue</div>
        </div>
        <div class="kpi-card reveal" style="--i:3; --kpi-tint: rgba(79,122,91,0.14); --kpi-color: #4F7A5B;">
          <div class="kpi-top">
            <div class="kpi-icon"><svg viewBox="0 0 24 24"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M2 21h20"/><path d="M12 7v4"/></svg></div>
            <span class="kpi-trend">${state.cakes.length} SKUs</span>
          </div>
          <div class="kpi-value" data-count="${totalStock}">0</div>
          <div class="kpi-label">Display Cakes Ready</div>
        </div>
        <div class="kpi-card reveal" style="--i:4; --kpi-tint: rgba(184,59,74,0.13); --kpi-color: #B83B4A;">
          <div class="kpi-top">
            <div class="kpi-icon"><svg viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>
            <span class="kpi-trend ${lowIngs.length ? "warn" : ""}">${lowIngs.length ? "Restock" : "Healthy"}</span>
          </div>
          <div class="kpi-value" data-count="${lowIngs.length}">0</div>
          <div class="kpi-label">Low Pantry Ingredients</div>
        </div>
      </section>

      <section class="dash-grid-2">
        <div class="card reveal" style="--i:5">
          <div class="card-header">
            <div>
              <h3 class="card-title">Sales &amp; Order Momentum</h3>
              <p class="card-sub">Hover any point to inspect daily bakery earnings</p>
            </div>
            <div class="seg-toggle">
              <button class="seg-btn ${ui.revRange === "7d" ? "active" : ""}" data-range="7d">7 Days</button>
              <button class="seg-btn ${ui.revRange === "30d" ? "active" : ""}" data-range="30d">30 Days</button>
            </div>
          </div>
          <div class="chart-wrap" id="rev-chart-wrap">
            ${buildRevenueSvg(revSeries)}
            <div class="chart-tooltip" id="rev-tooltip"></div>
          </div>
        </div>

        <div class="card reveal" style="--i:6">
          <div class="card-header">
            <div>
              <h3 class="card-title">Category Share</h3>
              <p class="card-sub">Lifetime cakes crafted by style</p>
            </div>
          </div>
          <div class="donut-layout">
            <div class="donut-box">
              ${buildDonutSvg(catEntries, totalSold, catColors)}
              <div class="donut-center">
                <strong id="donut-main-val">${totalSold}</strong>
                <span id="donut-main-lbl">cakes sold</span>
              </div>
            </div>
            <div class="donut-legend">
              ${catEntries.slice(0, 5).map(([name, val], i) => `
                <div class="legend-row">
                  <span class="legend-dot" style="background:${catColors[i % catColors.length]}"></span>
                  <span class="legend-name">${esc(name)}</span>
                  <span class="legend-val">${Math.round((val / totalSold) * 100)}%</span>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      </section>

      <section class="dash-grid-bottom">
        <div class="card reveal" style="--i:7">
          <div class="card-header">
            <div>
              <h3 class="card-title">Live Bake Queue</h3>
              <p class="card-sub">Click advance to move cakes through the kitchen</p>
            </div>
            <button class="btn btn-ghost btn-sm" id="dash-view-orders">View Board →</button>
          </div>
          <div class="queue-list">
            ${activeOrders.slice(0, 4).map((o) => {
              const meta = STATUS_META[o.status] || STATUS_META.pending;
              const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];
              return `
                <div class="queue-item">
                  <div class="queue-main">
                    <div class="queue-title">${esc(o.id)} • ${esc(o.customerName)}</div>
                    <div class="queue-meta">${esc(o.items.map((x) => `${x.qty}× ${x.name}`).join(", "))} • Due ${esc(o.dueDate)} ${esc(o.dueTime)}</div>
                    <div class="mini-progress"><span style="width:${meta.progress}%"></span></div>
                  </div>
                  <div style="display:flex; flex-direction:column; align-items:flex-end; gap:6px;">
                    <span class="status-pill status-${o.status}">${meta.label}</span>
                    ${next ? `<button class="advance-btn" data-dash-advance="${o.id}">→ ${STATUS_META[next].label}</button>` : ""}
                  </div>
                </div>
              `;
            }).join("") || `<div class="empty-state">All caught up! Every order is delivered.</div>`}
          </div>
        </div>

        <div class="card reveal" style="--i:8">
          <div class="card-header">
            <div>
              <h3 class="card-title">Pantry Alerts</h3>
              <p class="card-sub">Restock quickly before the weekend rush</p>
            </div>
            <button class="btn btn-ghost btn-sm" id="dash-view-inv">All Stock →</button>
          </div>
          <div class="queue-list">
            ${(lowIngs.length ? lowIngs : state.ingredients.slice(0, 3)).slice(0, 4).map((ing) => {
              const pct = Math.min(100, Math.round((ing.quantity / ing.max) * 100));
              const isLow = ing.quantity <= ing.minAlert;
              return `
                <div class="queue-item">
                  <div class="queue-main">
                    <div class="queue-title">${esc(ing.name)}</div>
                    <div class="queue-meta">${ing.quantity} / ${ing.max} ${esc(ing.unit)} • ${esc(ing.supplier)}</div>
                    <div class="inv-bar" style="height:6px; margin:7px 0 0;"><div class="inv-fill ${isLow ? "low" : "mid"}" style="width:${pct}%"></div></div>
                  </div>
                  <button class="btn btn-ghost btn-sm" data-quick-restock="${ing.id}">+ Restock</button>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      </section>
    `;

    root.querySelector("#hero-new-order").addEventListener("click", openDrawer);
    root.querySelector("#hero-studio-btn").addEventListener("click", () => switchView("studio"));
    root.querySelector("#hero-add-cake").addEventListener("click", () => openCakeModal());
    root.querySelector("#dash-view-orders").addEventListener("click", () => switchView("orders"));
    root.querySelector("#dash-view-inv").addEventListener("click", () => switchView("inventory"));

    root.querySelectorAll("[data-range]").forEach((b) => {
      b.addEventListener("click", () => {
        ui.revRange = b.dataset.range;
        renderDashboard(root);
        animateCounters(root);
      });
    });

    root.querySelectorAll("[data-dash-advance]").forEach((b) => {
      b.addEventListener("click", (e) => advanceOrder(b.dataset.dashAdvance, e));
    });

    root.querySelectorAll("[data-quick-restock]").forEach((b) => {
      b.addEventListener("click", () => {
        const ing = state.ingredients.find((i) => i.id === b.dataset.quickRestock);
        if (ing) {
          ing.quantity = ing.max;
          saveState();
          playChime("soft");
          toast(`Restocked ${ing.name} to full (${ing.max} ${ing.unit})`, "success");
          renderDashboard(root);
          animateCounters(root);
        }
      });
    });

    // Interactive line chart hover tooltips
    const wrap = root.querySelector("#rev-chart-wrap");
    const tip = root.querySelector("#rev-tooltip");
    wrap.querySelectorAll(".chart-dot").forEach((dot) => {
      dot.addEventListener("mouseenter", () => {
        const rect = dot.getBoundingClientRect();
        const wRect = wrap.getBoundingClientRect();
        tip.innerHTML = `${esc(dot.dataset.label)}: <strong>${fmtMoney(dot.dataset.val)}</strong> (${dot.dataset.orders} orders)`;
        tip.style.left = `${rect.left - wRect.left + rect.width / 2}px`;
        tip.style.top = `${rect.top - wRect.top}px`;
        tip.classList.add("visible");
      });
      dot.addEventListener("mouseleave", () => tip.classList.remove("visible"));
    });

    // Interactive donut arc hover
    const mainVal = root.querySelector("#donut-main-val");
    const mainLbl = root.querySelector("#donut-main-lbl");
    root.querySelectorAll(".donut-arc").forEach((arc) => {
      arc.addEventListener("mouseenter", () => {
        mainVal.textContent = arc.dataset.val;
        mainLbl.textContent = arc.dataset.name;
      });
      arc.addEventListener("mouseleave", () => {
        mainVal.textContent = totalSold;
        mainLbl.textContent = "cakes sold";
      });
    });
  }

  function buildRevenueSvg(series) {
    const w = 620, h = 230, px = 46, py = 28;
    const maxV = Math.max(...series.map((d) => d.revenue), 100) * 1.15;
    const stepX = (w - px * 2) / Math.max(1, series.length - 1);
    const pts = series.map((d, i) => ({
      x: px + i * stepX,
      y: h - py - (d.revenue / maxV) * (h - py * 2),
      ...d
    }));

    const linePath = pts.map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = pts[i - 1];
      const cx = (prev.x + p.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`;
    }).join(" ");

    const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${h - py} L ${pts[0].x} ${h - py} Z`;
    const gridLines = [0, 0.33, 0.66, 1].map((t) => {
      const y = h - py - t * (h - py * 2);
      const val = Math.round(maxV * t);
      return `
        <line x1="${px}" y1="${y}" x2="${w - px}" y2="${y}" stroke="rgba(43,27,23,0.08)" stroke-dasharray="4 4"/>
        <text x="${px - 10}" y="${y + 4}" text-anchor="end" font-size="11" fill="#7C635B" stroke="none">${state.settings.currency}${Math.round(val * (state.settings.currencyRate || 1))}</text>
      `;
    }).join("");

    return `
      <svg class="chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <defs>
          <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#C85A6C" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="#C85A6C" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        ${gridLines}
        <path class="chart-area-path" d="${areaPath}" fill="url(#revGrad)" stroke="none"/>
        <path class="chart-line-path" d="${linePath}"/>
        ${pts.map((p) => `
          <circle class="chart-dot" cx="${p.x}" cy="${p.y}" r="5.5" data-label="${esc(p.label)}" data-val="${p.revenue}" data-orders="${p.orders}"/>
          <text x="${p.x}" y="${h - 6}" text-anchor="middle" font-size="11.5" font-weight="600" fill="#7C635B" stroke="none">${esc(p.label)}</text>
        `).join("")}
      </svg>
    `;
  }

  function buildDonutSvg(entries, total, colors) {
    const r = 64, c = 2 * Math.PI * r;
    let offset = 0;
    const arcs = entries.map(([name, val], i) => {
      const len = (val / total) * c;
      const svg = `<circle class="donut-arc" cx="88" cy="88" r="${r}" stroke="${colors[i % colors.length]}"
        stroke-dasharray="${Math.max(2, len - 3)} ${c}" stroke-dashoffset="${-offset}"
        data-name="${esc(name)}" data-val="${val}"/>`;
      offset += len;
      return svg;
    }).join("");
    return `<svg class="donut-svg" viewBox="0 0 176 176">${arcs}</svg>`;
  }

  /* =========================================================
     VIEW 2: CAKE CATALOG
     ========================================================= */
  function renderCatalog(root) {
    const cats = ["All", ...new Set(state.cakes.map((c) => c.category))];
    const filtered = state.cakes.filter((c) => {
      const matchCat = ui.catalogCat === "All" || c.category === ui.catalogCat;
      const matchSearch = !ui.search || `${c.name} ${c.category} ${c.description}`.toLowerCase().includes(ui.search);
      return matchCat && matchSearch;
    });

    root.innerHTML = `
      <div class="toolbar reveal" style="--i:0">
        <div class="chip-row">
          ${cats.map((cat) => `<button class="chip ${ui.catalogCat === cat ? "active" : ""}" data-cat="${esc(cat)}">${esc(cat)}</button>`).join("")}
        </div>
        <div style="display:flex; gap:10px; align-items:center;">
          <div class="seg-toggle">
            <button class="seg-btn ${ui.catalogLayout === "grid" ? "active" : ""}" data-layout="grid">Grid</button>
            <button class="seg-btn ${ui.catalogLayout === "table" ? "active" : ""}" data-layout="table">Table</button>
          </div>
          <button class="btn btn-primary btn-sm" id="add-cake-btn">+ Add New Cake</button>
        </div>
      </div>

      ${filtered.length === 0 ? `
        <div class="card empty-state">
          <h3>No matching cakes</h3>
          <p class="muted-sm">Try another category or clear your search query.</p>
        </div>
      ` : ui.catalogLayout === "grid" ? `
        <section class="cake-grid">
          ${filtered.map((cake, idx) => {
            const stockCls = cake.stock === 0 ? "out" : cake.stock <= 3 ? "low" : "";
            const stockTxt = cake.stock === 0 ? "Sold out" : cake.stock <= 3 ? `Low • ${cake.stock}` : `${cake.stock} left`;
            return `
              <article class="cake-card reveal" style="--i:${idx % 6}">
                <div class="cake-media">
                  <img src="${esc(cake.image)}" alt="${esc(cake.name)}" />
                  <span class="cake-cat-tag">${esc(cake.category)}</span>
                  <span class="cake-stock-tag ${stockCls}">${stockTxt}</span>
                </div>
                <div class="cake-body">
                  <div class="cake-title-row">
                    <h3 class="cake-name">${esc(cake.name)}</h3>
                    <span class="cake-price">${fmtMoney(cake.price)}</span>
                  </div>
                  <p class="cake-desc">${esc(cake.description)}</p>
                  <div class="cake-meta-row">
                    <span>★ ${cake.rating}</span>
                    <span>• ${esc(cake.weight)}</span>
                    <span>• ${cake.sold} sold</span>
                  </div>
                  <div class="cake-actions">
                    <div class="qty-stepper" title="Adjust stock">
                      <button data-stock-dec="${cake.id}">−</button>
                      <span>${cake.stock}</span>
                      <button data-stock-inc="${cake.id}">+</button>
                    </div>
                    <button class="btn btn-primary btn-sm" style="flex:1;" data-order-cake="${cake.id}">Add to Order</button>
                    <button class="icon-btn" style="width:32px;height:32px;" title="Edit cake" data-edit-cake="${cake.id}">
                      <svg viewBox="0 0 24 24" style="width:14px;height:14px;"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                    </button>
                  </div>
                </div>
              </article>
            `;
          }).join("")}
        </section>
      ` : `
        <div class="card reveal" style="--i:1">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Cake</th><th>Category</th><th>Weight</th><th>Price</th><th>Stock</th><th>Sold</th><th>Actions</th></tr></thead>
              <tbody>
                ${filtered.map((cake) => `
                  <tr>
                    <td>
                      <div class="tbl-flex">
                        <img class="tbl-thumb" src="${esc(cake.image)}" alt="" />
                        <div><strong>${esc(cake.name)}</strong><div class="muted-sm">★ ${cake.rating}</div></div>
                      </div>
                    </td>
                    <td>${esc(cake.category)}</td>
                    <td>${esc(cake.weight)}</td>
                    <td><strong>${fmtMoney(cake.price)}</strong></td>
                    <td>
                      <div class="qty-stepper">
                        <button data-stock-dec="${cake.id}">−</button>
                        <span>${cake.stock}</span>
                        <button data-stock-inc="${cake.id}">+</button>
                      </div>
                    </td>
                    <td>${cake.sold}</td>
                    <td>
                      <div style="display:flex; gap:6px;">
                        <button class="btn btn-primary btn-sm" data-order-cake="${cake.id}">Order</button>
                        <button class="btn btn-ghost btn-sm" data-edit-cake="${cake.id}">Edit</button>
                      </div>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;

    root.querySelector("#add-cake-btn").addEventListener("click", () => openCakeModal());
    root.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => {
      ui.catalogCat = b.dataset.cat;
      renderCatalog(root);
      bindTiltCards(root);
    }));
    root.querySelectorAll("[data-layout]").forEach((b) => b.addEventListener("click", () => {
      ui.catalogLayout = b.dataset.layout;
      renderCatalog(root);
      bindTiltCards(root);
    }));
    root.querySelectorAll("[data-order-cake]").forEach((b) => b.addEventListener("click", () => addToCart(b.dataset.orderCake)));
    root.querySelectorAll("[data-edit-cake]").forEach((b) => b.addEventListener("click", () => openCakeModal(b.dataset.editCake)));
    root.querySelectorAll("[data-stock-inc]").forEach((b) => b.addEventListener("click", () => {
      const k = state.cakes.find((x) => x.id === b.dataset.stockInc);
      if (k) { k.stock += 1; saveState(); renderCatalog(root); bindTiltCards(root); }
    }));
    root.querySelectorAll("[data-stock-dec]").forEach((b) => b.addEventListener("click", () => {
      const k = state.cakes.find((x) => x.id === b.dataset.stockDec);
      if (k && k.stock > 0) { k.stock -= 1; saveState(); renderCatalog(root); bindTiltCards(root); }
    }));
  }

  function openCakeModal(editId) {
    const existing = editId ? state.cakes.find((c) => c.id === editId) : null;
    const imgChoices = [
      { label: "Strawberry Velvet", path: "assets/cake-strawberry.jpg" },
      { label: "Dark Chocolate Truffle", path: "assets/cake-chocolate.jpg" },
      { label: "Ivory Wedding Tier", path: "assets/cake-wedding.jpg" },
      { label: "Pistachio Raspberry", path: "assets/cake-pistachio.jpg" },
      { label: "Basque Cheesecake", path: "assets/cake-cheesecake.jpg" },
      { label: "Patisserie Cupcakes", path: "assets/cake-cupcakes.jpg" }
    ];

    openModal(existing ? "Edit Cake" : "Add Signature Cake", `
      <form id="cake-form" class="form-grid">
        <div class="form-field full">
          <label>Cake Name</label>
          <input class="input" name="name" required value="${esc(existing?.name || "")}" placeholder="e.g. Lemon Elderflower Chiffon" />
        </div>
        <div class="form-field">
          <label>Category</label>
          <select class="select" name="category">
            ${["Birthday", "Chocolate", "Wedding", "Fruit", "Cheesecake", "Cupcakes"].map((c) => `<option ${existing?.category === c ? "selected" : ""}>${c}</option>`).join("")}
          </select>
        </div>
        <div class="form-field">
          <label>Base Price (USD)</label>
          <input class="input" type="number" step="0.01" name="price" required value="${existing?.price ?? 55}" />
        </div>
        <div class="form-field">
          <label>Weight / Size</label>
          <input class="input" name="weight" value="${esc(existing?.weight || "1.0 kg")}" />
        </div>
        <div class="form-field">
          <label>Display Stock</label>
          <input class="input" type="number" min="0" name="stock" required value="${existing?.stock ?? 6}" />
        </div>
        <div class="form-field full">
          <label>Studio Photo Preset</label>
          <select class="select" name="image">
            ${imgChoices.map((ch) => `<option value="${ch.path}" ${existing?.image === ch.path ? "selected" : ""}>${ch.label}</option>`).join("")}
          </select>
        </div>
        <div class="form-field full">
          <label>Tasting Notes / Description</label>
          <textarea class="textarea" name="description" placeholder="Describe sponge, filling & garnish...">${esc(existing?.description || "")}</textarea>
        </div>
        <div class="form-field full modal-actions" style="flex-direction:row; justify-content:space-between; border-top:1px solid var(--line); padding-top:14px; margin-top:6px;">
          ${existing ? `<button type="button" class="btn btn-danger btn-sm" id="del-cake-btn">Delete Cake</button>` : `<span></span>`}
          <div style="display:flex; gap:10px;">
            <button type="button" class="btn btn-ghost btn-sm" id="cancel-cake-btn">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${existing ? "Save Changes" : "Add to Menu"}</button>
          </div>
        </div>
      </form>
    `, (body) => {
      body.querySelector("#cancel-cake-btn").addEventListener("click", closeModal);
      const delBtn = body.querySelector("#del-cake-btn");
      if (delBtn) {
        delBtn.addEventListener("click", () => {
          state.cakes = state.cakes.filter((c) => c.id !== existing.id);
          saveState();
          closeModal();
          toast(`Removed ${existing.name} from catalog`);
          renderCurrentView();
        });
      }
      body.querySelector("#cake-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = {
          name: fd.get("name").trim(),
          category: fd.get("category"),
          price: Number(fd.get("price")) || 0,
          weight: fd.get("weight").trim() || "1.0 kg",
          stock: Number(fd.get("stock")) || 0,
          image: fd.get("image"),
          description: fd.get("description").trim() || "Crafted fresh daily in our studio kitchen."
        };
        if (existing) {
          Object.assign(existing, payload);
          toast(`Updated ${payload.name}`, "success");
        } else {
          state.cakes.unshift({ id: uid("ck"), ...payload, sold: 0, rating: 5.0, prepHours: 3 });
          toast(`Added ${payload.name} to catalog!`, "success");
        }
        saveState();
        closeModal();
        playChime("soft");
        renderCurrentView();
      });
    });
  }

  /* =========================================================
     VIEW 3: ORDERS & KITCHEN BOARD (KANBAN + DRAG & DROP)
     ========================================================= */
  function renderOrders(root) {
    const filtered = state.orders.filter((o) => {
      const matchStatus = ui.orderFilter === "all" || o.status === ui.orderFilter;
      const matchSearch = !ui.search || `${o.id} ${o.customerName} ${o.note} ${o.items.map((x) => x.name).join(" ")}`.toLowerCase().includes(ui.search);
      return matchStatus && matchSearch;
    });

    root.innerHTML = `
      <div class="toolbar reveal" style="--i:0">
        <div class="chip-row">
          <button class="chip ${ui.orderFilter === "all" ? "active" : ""}" data-ofilter="all">All (${state.orders.length})</button>
          ${STATUS_FLOW.map((st) => {
            const cnt = state.orders.filter((o) => o.status === st).length;
            return `<button class="chip ${ui.orderFilter === st ? "active" : ""}" data-ofilter="${st}">${STATUS_META[st].label} (${cnt})</button>`;
          }).join("")}
        </div>
        <div style="display:flex; gap:10px; align-items:center;">
          <div class="seg-toggle">
            <button class="seg-btn ${ui.ordersMode === "kanban" ? "active" : ""}" data-omode="kanban">Kitchen Board</button>
            <button class="seg-btn ${ui.ordersMode === "table" ? "active" : ""}" data-omode="table">Table</button>
          </div>
          <button class="btn btn-primary btn-sm" id="orders-new-btn">+ Quick Order</button>
        </div>
      </div>

      ${ui.ordersMode === "kanban" ? `
        <section class="kanban-board reveal" style="--i:1">
          ${STATUS_FLOW.map((st) => {
            const list = filtered.filter((o) => o.status === st);
            const meta = STATUS_META[st];
            const next = STATUS_FLOW[STATUS_FLOW.indexOf(st) + 1];
            return `
              <div class="kanban-col" data-drop-status="${st}">
                <div class="kanban-head">
                  <div class="kanban-title">
                    <span class="kanban-dot" style="background:${meta.color}"></span>
                    ${meta.label}
                  </div>
                  <span class="kanban-count">${list.length}</span>
                </div>
                <div class="kanban-cards">
                  ${list.map((o) => `
                    <div class="order-card" draggable="true" data-drag-id="${o.id}">
                      <div class="order-card-top">
                        <span>${esc(o.id)}</span>
                        <span style="color:${o.paid ? "var(--sage)" : "var(--berry)"}">${o.paid ? "Paid" : "Unpaid"}</span>
                      </div>
                      <div class="order-card-name">${esc(o.customerName)}</div>
                      <div class="order-card-items">${esc(o.items.map((x) => `${x.qty}× ${x.name}`).join(", "))}</div>
                      <div class="muted-sm" style="margin-top:4px;">Due ${esc(o.dueDate)} • ${esc(o.dueTime)}</div>
                      ${o.note ? `<div class="order-card-note">“${esc(o.note)}”</div>` : ""}
                      <div class="order-card-foot">
                        <span class="order-price">${fmtMoney(o.total)}</span>
                        <div style="display:flex; gap:5px; align-items:center;">
                          <button class="btn btn-ghost btn-sm" style="height:26px; padding:0 8px; font-size:11px;" data-receipt="${o.id}">Receipt</button>
                          ${next ? `<button class="advance-btn" data-advance="${o.id}">→</button>` : ""}
                        </div>
                      </div>
                    </div>
                  `).join("") || `<div class="muted-sm" style="text-align:center; padding:18px 6px;">Drop orders here</div>`}
                </div>
              </div>
            `;
          }).join("")}
        </section>
      ` : `
        <div class="card reveal" style="--i:1">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Due</th><th>Payment</th><th>Status</th><th>Total</th><th>Actions</th></tr></thead>
              <tbody>
                ${filtered.map((o) => {
                  const next = STATUS_FLOW[STATUS_FLOW.indexOf(o.status) + 1];
                  return `
                    <tr>
                      <td><strong>${esc(o.id)}</strong><div class="muted-sm">${esc(o.channel)}</div></td>
                      <td>${esc(o.customerName)}</td>
                      <td>${esc(o.items.map((x) => `${x.qty}× ${x.name}`).join(", "))}</td>
                      <td>${esc(o.dueDate)}<div class="muted-sm">${esc(o.dueTime)}</div></td>
                      <td>
                        <button class="chip ${o.paid ? "active" : ""}" style="padding:3px 10px; font-size:11.5px;" data-toggle-paid="${o.id}">${o.paid ? "Paid" : "Unpaid"}</button>
                      </td>
                      <td><span class="status-pill status-${o.status}">${STATUS_META[o.status].label}</span></td>
                      <td><strong>${fmtMoney(o.total)}</strong></td>
                      <td>
                        <div style="display:flex; gap:6px;">
                          ${next ? `<button class="advance-btn" data-advance="${o.id}">→ ${STATUS_META[next].label}</button>` : ""}
                          <button class="btn btn-ghost btn-sm" data-receipt="${o.id}">Receipt</button>
                          <button class="btn btn-danger btn-sm" data-del-order="${o.id}">×</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `}
    `;

    root.querySelector("#orders-new-btn").addEventListener("click", openDrawer);
    root.querySelectorAll("[data-ofilter]").forEach((b) => b.addEventListener("click", () => {
      ui.orderFilter = b.dataset.ofilter;
      renderOrders(root);
    }));
    root.querySelectorAll("[data-omode]").forEach((b) => b.addEventListener("click", () => {
      ui.ordersMode = b.dataset.omode;
      renderOrders(root);
    }));
    root.querySelectorAll("[data-advance]").forEach((b) => b.addEventListener("click", (e) => advanceOrder(b.dataset.advance, e)));
    root.querySelectorAll("[data-receipt]").forEach((b) => b.addEventListener("click", () => openReceiptModal(b.dataset.receipt)));
    root.querySelectorAll("[data-toggle-paid]").forEach((b) => b.addEventListener("click", () => {
      const o = state.orders.find((x) => x.id === b.dataset.togglePaid);
      if (o) { o.paid = !o.paid; saveState(); renderOrders(root); toast(`${o.id} marked ${o.paid ? "Paid" : "Unpaid"}`); }
    }));
    root.querySelectorAll("[data-del-order]").forEach((b) => b.addEventListener("click", () => {
      const id = b.dataset.delOrder;
      state.orders = state.orders.filter((x) => x.id !== id);
      saveState();
      renderOrders(root);
      toast(`Cancelled order ${id}`);
    }));

    // Kanban Drag and Drop
    let draggedId = null;
    root.querySelectorAll(".order-card").forEach((card) => {
      card.addEventListener("dragstart", () => {
        draggedId = card.dataset.dragId;
        card.classList.add("dragging");
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
        root.querySelectorAll(".kanban-col").forEach((col) => col.classList.remove("drag-over"));
      });
    });

    root.querySelectorAll(".kanban-col").forEach((col) => {
      col.addEventListener("dragover", (e) => {
        e.preventDefault();
        col.classList.add("drag-over");
      });
      col.addEventListener("dragleave", () => col.classList.remove("drag-over"));
      col.addEventListener("drop", (e) => {
        e.preventDefault();
        col.classList.remove("drag-over");
        if (!draggedId) return;
        const nextStatus = col.dataset.dropStatus;
        const order = state.orders.find((o) => o.id === draggedId);
        if (order && order.status !== nextStatus) {
          order.status = nextStatus;
          saveState();
          playChime(nextStatus === "delivered" ? "success" : "step");
          if (nextStatus === "delivered") {
            burstSprinkles(e.clientX, e.clientY, 52);
            toast(`${order.id} delivered — sweet success!`, "success");
          } else {
            toast(`Moved ${order.id} to ${STATUS_META[nextStatus].label}`);
          }
          renderOrders(root);
        }
      });
    });
  }

  function advanceOrder(orderId, evt) {
    const o = state.orders.find((x) => x.id === orderId);
    if (!o) return;
    const idx = STATUS_FLOW.indexOf(o.status);
    if (idx < STATUS_FLOW.length - 1) {
      o.status = STATUS_FLOW[idx + 1];
      saveState();
      if (o.status === "delivered") {
        const r = evt?.target?.getBoundingClientRect();
        burstSprinkles(r ? r.left + r.width / 2 : undefined, r ? r.top : undefined, 55);
        playChime("success");
        toast(`${o.id} delivered! Confetti time`, "success");
      } else {
        playChime("step");
        toast(`${o.id} moved to ${STATUS_META[o.status].label}`);
      }
      renderCurrentView();
    }
  }

  function openReceiptModal(orderId) {
    const o = state.orders.find((x) => x.id === orderId);
    if (!o) return;
    openModal(`Receipt • ${o.id}`, `
      <div class="receipt">
        <div class="receipt-head">
          <h3>${esc(state.settings.shopName)}</h3>
          <div class="muted-sm">${esc(state.settings.address)}</div>
          <div class="muted-sm">${esc(state.settings.phone)}</div>
        </div>
        <div class="summary-row"><span>Order</span><strong>${esc(o.id)}</strong></div>
        <div class="summary-row"><span>Customer</span><strong>${esc(o.customerName)}</strong></div>
        <div class="summary-row"><span>Due</span><strong>${esc(o.dueDate)} ${esc(o.dueTime)}</strong></div>
        <div class="summary-row"><span>Status</span><strong>${STATUS_META[o.status].label}</strong></div>
        <hr style="border:none; border-top:1px dashed var(--line-strong); margin:12px 0;" />
        ${o.items.map((it) => `
          <div class="summary-row" style="margin-bottom:5px;">
            <span>${it.qty}× ${esc(it.name)}</span>
            <strong>${fmtMoney(it.price * it.qty)}</strong>
          </div>
        `).join("")}
        ${o.note ? `<div class="order-card-note" style="margin:10px 0;">Note: ${esc(o.note)}</div>` : ""}
        <hr style="border:none; border-top:1px dashed var(--line-strong); margin:12px 0;" />
        <div class="summary-row"><span>Subtotal</span><span>${fmtMoney(o.subtotal ?? o.total)}</span></div>
        <div class="summary-row"><span>Tax</span><span>${fmtMoney(o.tax ?? 0)}</span></div>
        <div class="summary-row total"><span>Total (${o.paid ? "PAID" : "DUE"})</span><span>${fmtMoney(o.total)}</span></div>
        <p class="muted-sm" style="text-align:center; margin-top:14px;">Baked with love • Thank you for celebrating with us!</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-ghost btn-sm" id="rc-close">Close</button>
        <button class="btn btn-dark btn-sm" id="rc-print">Print Receipt</button>
      </div>
    `, (body) => {
      body.querySelector("#rc-close").addEventListener("click", closeModal);
      body.querySelector("#rc-print").addEventListener("click", () => window.print());
    });
  }

  /* =========================================================
     VIEW 4: CUSTOM CAKE STUDIO (LIVE ANIMATED SVG BUILDER)
     ========================================================= */
  function calcStudioPrice() {
    const opts = window.SEED_DATA.customOptions;
    const base = { 1: 48, 2: 96, 3: 158 }[ui.studio.tiers] || 96;
    const sp = opts.sponges.find((x) => x.id === ui.studio.sponge)?.price || 0;
    const fr = opts.frostings.find((x) => x.id === ui.studio.frosting)?.price || 0;
    const dr = opts.drips.find((x) => x.id === ui.studio.drip)?.price || 0;
    const top = ui.studio.toppers.reduce((s, tid) => s + (opts.toppers.find((x) => x.id === tid)?.price || 0), 0);
    return base + sp + fr + dr + top;
  }

  function buildCustomCakeSvg() {
    const opts = window.SEED_DATA.customOptions;
    const sponge = opts.sponges.find((x) => x.id === ui.studio.sponge) || opts.sponges[0];
    const frost = opts.frostings.find((x) => x.id === ui.studio.frosting) || opts.frostings[0];
    const drip = opts.drips.find((x) => x.id === ui.studio.drip) || opts.drips[0];
    const tiers = ui.studio.tiers;

    // Pedestal stand
    let svg = `
      <ellipse cx="180" cy="272" rx="126" ry="12" fill="rgba(43,27,23,0.12)" stroke="none"/>
      <rect x="166" y="242" width="28" height="30" rx="6" fill="#D4B082" stroke="#B68B59" stroke-width="1.5"/>
      <ellipse cx="180" cy="272" rx="54" ry="8" fill="#E3C398" stroke="#B68B59" stroke-width="1.5"/>
      <ellipse cx="180" cy="242" rx="116" ry="13" fill="#FFFDF9" stroke="#DECAB4" stroke-width="2"/>
    `;

    const tierConfigs = [
      { w: 184, h: 66, y: 176 },
      { w: 134, h: 56, y: 120 },
      { w: 88, h: 46, y: 74 }
    ].slice(0, tiers);

    tierConfigs.forEach((tc, idx) => {
      const x = 180 - tc.w / 2;
      const key = `t${idx}`;
      // Outer frosted tier
      svg += `
        <g class="studio-tier-anim" data-tier="${key}">
          <rect x="${x}" y="${tc.y}" width="${tc.w}" height="${tc.h}" rx="12" fill="${frost.color}" stroke="${frost.stroke}" stroke-width="2"/>
          <!-- Inner sponge peeking band -->
          <rect x="${x + 2}" y="${tc.y + tc.h * 0.44}" width="${tc.w - 4}" height="8" rx="3" fill="${sponge.color}" opacity="0.65" stroke="none"/>
          <!-- Piped base pearl border -->
          ${Array.from({ length: Math.floor(tc.w / 14) }).map((_, p) => {
            const cx = x + 9 + p * 14;
            return `<circle cx="${cx}" cy="${tc.y + tc.h - 2}" r="4.5" fill="${frost.color}" stroke="${frost.stroke}" stroke-width="1.2"/>`;
          }).join("")}
      `;

      // Animated glaze drip
      if (drip.id !== "none") {
        const drops = Math.floor(tc.w / 22);
        let dPath = `M ${x + 1} ${tc.y + 8} Q ${x + 1} ${tc.y} ${x + 12} ${tc.y} L ${x + tc.w - 12} ${tc.y} Q ${x + tc.w - 1} ${tc.y} ${x + tc.w - 1} ${tc.y + 8} L ${x + tc.w - 1} ${tc.y + 18}`;
        for (let i = drops - 1; i >= 0; i--) {
          const dx = x + 12 + i * ((tc.w - 24) / Math.max(1, drops - 1));
          const len = i % 2 === 0 ? 30 : 20;
          dPath += ` Q ${dx + 4} ${tc.y + len} ${dx} ${tc.y + len + 4} Q ${dx - 5} ${tc.y + len} ${dx - 9} ${tc.y + 16}`;
        }
        dPath += ` Z`;
        svg += `<path class="studio-drip-anim" d="${dPath}" fill="${drip.color}" stroke="none" opacity="0.95"/>`;
      }

      // Gold leaf accent flakes
      if (ui.studio.toppers.includes("goldleaf")) {
        svg += `
          <polygon points="${x + 24},${tc.y + 26} ${x + 31},${tc.y + 22} ${x + 34},${tc.y + 30}" fill="#DFB262" stroke="none" opacity="0.9"/>
          <polygon points="${x + tc.w - 30},${tc.y + 38} ${x + tc.w - 22},${tc.y + 34} ${x + tc.w - 24},${tc.y + 44}" fill="#EBC57A" stroke="none" opacity="0.9"/>
        `;
      }
      svg += `</g>`;
    });

    // Top decorations sit on top tier
    const topTier = tierConfigs[tierConfigs.length - 1];
    const topY = topTier.y;
    const topW = topTier.w;

    if (ui.studio.toppers.includes("berries")) {
      const positions = [-0.28, -0.1, 0.12, 0.28];
      positions.forEach((p, idx) => {
        const bx = 180 + p * topW;
        const fill = idx % 2 === 0 ? "#C83B52" : "#4A315B";
        svg += `
          <g class="studio-tier-anim">
            <circle cx="${bx}" cy="${topY - 6}" r="${idx % 2 === 0 ? 8 : 6.5}" fill="${fill}" stroke="none"/>
            <circle cx="${bx - 2}" cy="${topY - 9}" r="2" fill="#FFF" opacity="0.45" stroke="none"/>
          </g>
        `;
      });
    }

    if (ui.studio.toppers.includes("roses")) {
      [-20, 0, 20].forEach((dx, i) => {
        svg += `
          <g class="studio-tier-anim">
            <circle cx="${180 + dx}" cy="${topY - (i === 1 ? 12 : 7)}" r="${i === 1 ? 11 : 9}" fill="${i === 1 ? "#E08D9B" : "#F3BCC5"}" stroke="#C85A6C" stroke-width="1.2"/>
            <path d="M ${176 + dx} ${topY - (i === 1 ? 12 : 7)} a 4 4 0 1 1 8 0" stroke="#A64253" stroke-width="1.2"/>
          </g>
        `;
      });
    }

    if (ui.studio.toppers.includes("macarons")) {
      [-26, 26].forEach((dx, i) => {
        const col = i === 0 ? "#F2C6CE" : "#BFD0B5";
        svg += `
          <g class="studio-tier-anim">
            <rect x="${180 + dx - 12}" y="${topY - 14}" width="24" height="12" rx="6" fill="${col}" stroke="rgba(43,27,23,0.22)" stroke-width="1"/>
            <line x1="${180 + dx - 11}" y1="${topY - 8}" x2="${180 + dx + 11}" y2="${topY - 8}" stroke="#FFFDF9" stroke-width="2"/>
          </g>
        `;
      });
    }

    if (ui.studio.toppers.includes("candles")) {
      [-14, 0, 14].forEach((dx, i) => {
        const ch = i === 1 ? 34 : 26;
        svg += `
          <g class="studio-tier-anim">
            <rect x="${180 + dx - 2.5}" y="${topY - ch}" width="5" height="${ch}" rx="2" fill="#FFF4E6" stroke="#D9A066" stroke-width="1"/>
            <path class="flame-flicker" d="M ${180 + dx} ${topY - ch - 13} Q ${180 + dx + 5} ${topY - ch - 5} ${180 + dx} ${topY - ch - 1} Q ${180 + dx - 5} ${topY - ch - 5} ${180 + dx} ${topY - ch - 13} Z" fill="#F5A623" stroke="none"/>
          </g>
        `;
      });
    }

    return `<svg class="cake-svg-stage" viewBox="0 0 360 296" aria-label="Custom layered cake preview">${svg}</svg>`;
  }

  function renderStudio(root) {
    const opts = window.SEED_DATA.customOptions;
    const price = calcStudioPrice();
    const sponge = opts.sponges.find((x) => x.id === ui.studio.sponge);
    const frost = opts.frostings.find((x) => x.id === ui.studio.frosting);

    root.innerHTML = `
      <div class="studio-layout">
        <div class="studio-stage reveal" style="--i:0">
          <div class="stage-badge">Live Interactive Preview • ${ui.studio.tiers} Tier${ui.studio.tiers > 1 ? "s" : ""}</div>
          <div id="studio-svg-wrap">${buildCustomCakeSvg()}</div>
          <div class="studio-inscription" id="studio-ins-preview">${esc(ui.studio.inscription || "Your message here")}</div>
          <div class="muted-sm" id="studio-combo-label" style="margin-top:10px;">
            ${esc(sponge.name)} Sponge • ${esc(frost.name)} Frosting
          </div>
          <div class="studio-price-bar">
            <div class="studio-total">
              <span>Estimated Custom Price</span>
              <strong id="studio-price-val">${fmtMoney(price)}</strong>
            </div>
            <button class="btn btn-primary" id="studio-send-btn">Create Custom Order →</button>
          </div>
        </div>

        <div class="card reveal" style="--i:1">
          <div class="option-group">
            <span class="option-label">1. Tiers &amp; Servings</span>
            <div class="swatch-grid">
              ${[
                { n: 1, lbl: "1 Tier (8–10)" },
                { n: 2, lbl: "2 Tiers (18–24)" },
                { n: 3, lbl: "3 Tiers (35–45)" }
              ].map((t) => `<button class="swatch-btn ${ui.studio.tiers === t.n ? "active" : ""}" data-st-tier="${t.n}">${t.lbl}</button>`).join("")}
            </div>
          </div>

          <div class="option-group">
            <span class="option-label">2. Sponge Flavor</span>
            <div class="swatch-grid">
              ${opts.sponges.map((s) => `
                <button class="swatch-btn ${ui.studio.sponge === s.id ? "active" : ""}" data-st-sponge="${s.id}">
                  <span class="swatch-dot" style="background:${s.color}"></span>
                  ${esc(s.name)} ${s.price ? `(+${fmtMoney(s.price)})` : ""}
                </button>
              `).join("")}
            </div>
          </div>

          <div class="option-group">
            <span class="option-label">3. Frosting Finish</span>
            <div class="swatch-grid">
              ${opts.frostings.map((f) => `
                <button class="swatch-btn ${ui.studio.frosting === f.id ? "active" : ""}" data-st-frost="${f.id}">
                  <span class="swatch-dot" style="background:${f.color}"></span>
                  ${esc(f.name)} ${f.price ? `(+${fmtMoney(f.price)})` : ""}
                </button>
              `).join("")}
            </div>
          </div>

          <div class="option-group">
            <span class="option-label">4. Signature Drip Glaze</span>
            <div class="swatch-grid">
              ${opts.drips.map((d) => `
                <button class="swatch-btn ${ui.studio.drip === d.id ? "active" : ""}" data-st-drip="${d.id}">
                  <span class="swatch-dot" style="background:${d.color === "transparent" ? "repeating-linear-gradient(45deg,#eee,#eee 3px,#fff 3px,#fff 6px)" : d.color}"></span>
                  ${esc(d.name)} ${d.price ? `(+${fmtMoney(d.price)})` : ""}
                </button>
              `).join("")}
            </div>
          </div>

          <div class="option-group">
            <span class="option-label">5. Toppers &amp; Accents (Multi-select)</span>
            <div class="swatch-grid">
              ${opts.toppers.map((tp) => `
                <button class="swatch-btn ${ui.studio.toppers.includes(tp.id) ? "active" : ""}" data-st-top="${tp.id}">
                  ${esc(tp.name)} (+${fmtMoney(tp.price)})
                </button>
              `).join("")}
            </div>
          </div>

          <div class="form-grid" style="margin-top:8px;">
            <div class="form-field full">
              <label>Plaque Inscription</label>
              <input class="input" id="st-inscription" maxlength="32" value="${esc(ui.studio.inscription)}" placeholder="Happy Birthday!" />
            </div>
            <div class="form-field">
              <label>Customer Name</label>
              <input class="input" id="st-customer" value="${esc(ui.studio.customerName)}" placeholder="e.g. Maya & Liam" />
            </div>
            <div class="form-field">
              <label>Delivery Date</label>
              <input type="date" class="input" id="st-date" value="${esc(ui.studio.dueDate)}" />
            </div>
          </div>
        </div>
      </div>
    `;

    const rerenderStageOnly = () => {
      const curSp = opts.sponges.find((x) => x.id === ui.studio.sponge) || opts.sponges[0];
      const curFr = opts.frostings.find((x) => x.id === ui.studio.frosting) || opts.frostings[0];
      root.querySelector("#studio-svg-wrap").innerHTML = buildCustomCakeSvg();
      root.querySelector("#studio-price-val").textContent = fmtMoney(calcStudioPrice());
      const comboEl = root.querySelector("#studio-combo-label");
      if (comboEl) comboEl.textContent = `${curSp.name} Sponge • ${curFr.name} Frosting`;
      playChime("soft");
    };

    root.querySelectorAll("[data-st-tier]").forEach((b) => b.addEventListener("click", () => {
      ui.studio.tiers = Number(b.dataset.stTier);
      renderStudio(root);
      playChime("soft");
    }));
    root.querySelectorAll("[data-st-sponge]").forEach((b) => b.addEventListener("click", () => {
      ui.studio.sponge = b.dataset.stSponge;
      root.querySelectorAll("[data-st-sponge]").forEach((x) => x.classList.toggle("active", x === b));
      rerenderStageOnly();
    }));
    root.querySelectorAll("[data-st-frost]").forEach((b) => b.addEventListener("click", () => {
      ui.studio.frosting = b.dataset.stFrost;
      root.querySelectorAll("[data-st-frost]").forEach((x) => x.classList.toggle("active", x === b));
      rerenderStageOnly();
    }));
    root.querySelectorAll("[data-st-drip]").forEach((b) => b.addEventListener("click", () => {
      ui.studio.drip = b.dataset.stDrip;
      root.querySelectorAll("[data-st-drip]").forEach((x) => x.classList.toggle("active", x === b));
      rerenderStageOnly();
    }));
    root.querySelectorAll("[data-st-top]").forEach((b) => b.addEventListener("click", () => {
      const tid = b.dataset.stTop;
      if (ui.studio.toppers.includes(tid)) {
        ui.studio.toppers = ui.studio.toppers.filter((t) => t !== tid);
      } else {
        ui.studio.toppers.push(tid);
      }
      b.classList.toggle("active");
      rerenderStageOnly();
    }));

    root.querySelector("#st-inscription").addEventListener("input", (e) => {
      ui.studio.inscription = e.target.value;
      root.querySelector("#studio-ins-preview").textContent = e.target.value || "Your message here";
    });
    root.querySelector("#st-customer").addEventListener("input", (e) => ui.studio.customerName = e.target.value);
    root.querySelector("#st-date").addEventListener("change", (e) => ui.studio.dueDate = e.target.value);

    root.querySelector("#studio-send-btn").addEventListener("click", (e) => {
      const customerName = (ui.studio.customerName || "Custom Studio Guest").trim();
      const totalPrice = calcStudioPrice();
      const summary = `Custom ${ui.studio.tiers}-Tier (${sponge.name} / ${frost.name})`;
      createOrder({
        customerName,
        items: [{ cakeId: "custom", name: summary, qty: 1, price: totalPrice }],
        dueDate: ui.studio.dueDate,
        dueTime: "14:00",
        note: ui.studio.inscription ? `Inscription: "${ui.studio.inscription}"` : "Bespoke studio cake",
        paid: false,
        channel: "Custom Studio"
      });
      saveState();
      const rect = e.target.getBoundingClientRect();
      burstSprinkles(rect.left + rect.width / 2, rect.top, 64);
      playChime("success");
      toast(`Custom cake order sent to Kitchen Board!`, "success");
      switchView("orders");
    });
  }

  /* =========================================================
     VIEW 5: INVENTORY & INGREDIENTS
     ========================================================= */
  function renderInventory(root) {
    const filtered = state.ingredients.filter((i) =>
      !ui.search || `${i.name} ${i.category} ${i.supplier}`.toLowerCase().includes(ui.search)
    );
    const lowCount = state.ingredients.filter((i) => i.quantity <= i.minAlert).length;

    root.innerHTML = `
      <div class="toolbar reveal" style="--i:0">
        <div class="chip-row">
          <span class="status-pill status-ok">${state.ingredients.length - lowCount} Healthy Items</span>
          <span class="status-pill ${lowCount ? "status-low" : "status-ok"}">${lowCount} Low Stock Alerts</span>
        </div>
        <button class="btn btn-primary btn-sm" id="add-ing-btn">+ Add Ingredient</button>
      </div>

      <section class="inv-grid">
        ${filtered.map((ing, i) => {
          const pct = Math.min(100, Math.round((ing.quantity / ing.max) * 100));
          const cls = ing.quantity <= ing.minAlert ? "low" : pct < 55 ? "mid" : "";
          return `
            <article class="inv-card reveal" style="--i:${i % 6}">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                <div>
                  <h3 style="font-size:15.5px; font-weight:700;">${esc(ing.name)}</h3>
                  <div class="muted-sm">${esc(ing.category)} • ${esc(ing.supplier)}</div>
                </div>
                <span class="status-pill ${ing.quantity <= ing.minAlert ? "status-low" : "status-ok"}">${ing.quantity <= ing.minAlert ? "Low" : "In Stock"}</span>
              </div>
              <div class="inv-bar"><div class="inv-fill ${cls}" style="width:${pct}%"></div></div>
              <div style="display:flex; justify-content:space-between; font-size:12.5px; font-weight:600;">
                <span>${ing.quantity} / ${ing.max} ${esc(ing.unit)}</span>
                <span class="muted-sm">${pct}% full</span>
              </div>
              <div style="display:flex; gap:8px; margin-top:14px; padding-top:12px; border-top:1px solid var(--line);">
                <button class="btn btn-ghost btn-sm" data-use-ing="${ing.id}">− Use</button>
                <button class="btn btn-primary btn-sm" style="flex:1;" data-restock-ing="${ing.id}">+ Restock Full</button>
                <button class="btn btn-danger btn-sm" data-del-ing="${ing.id}">×</button>
              </div>
            </article>
          `;
        }).join("")}
      </section>
    `;

    root.querySelector("#add-ing-btn").addEventListener("click", () => {
      openModal("Add Pantry Ingredient", `
        <form id="ing-form" class="form-grid">
          <div class="form-field full"><label>Ingredient Name</label><input class="input" name="name" required placeholder="e.g. Organic Matcha Powder" /></div>
          <div class="form-field"><label>Category</label><input class="input" name="category" value="Flavoring" /></div>
          <div class="form-field"><label>Supplier</label><input class="input" name="supplier" value="Local Mill" /></div>
          <div class="form-field"><label>Current Qty</label><input class="input" type="number" step="0.1" name="quantity" value="5" required /></div>
          <div class="form-field"><label>Max Capacity</label><input class="input" type="number" step="0.1" name="max" value="10" required /></div>
          <div class="form-field"><label>Unit</label><input class="input" name="unit" value="kg" /></div>
          <div class="form-field"><label>Low Alert At</label><input class="input" type="number" step="0.1" name="minAlert" value="2" /></div>
          <div class="form-field full modal-actions" style="flex-direction:row;">
            <button type="button" class="btn btn-ghost btn-sm" id="ing-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Add Ingredient</button>
          </div>
        </form>
      `, (body) => {
        body.querySelector("#ing-cancel").addEventListener("click", closeModal);
        body.querySelector("#ing-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          state.ingredients.unshift({
            id: uid("ing"),
            name: fd.get("name").trim(),
            category: fd.get("category").trim() || "Pantry",
            supplier: fd.get("supplier").trim() || "Local",
            quantity: Number(fd.get("quantity")) || 0,
            max: Math.max(1, Number(fd.get("max")) || 10),
            unit: fd.get("unit").trim() || "kg",
            minAlert: Number(fd.get("minAlert")) || 2
          });
          saveState();
          closeModal();
          toast("Ingredient added to pantry", "success");
          renderInventory(root);
        });
      });
    });

    root.querySelectorAll("[data-use-ing]").forEach((b) => b.addEventListener("click", () => {
      const ing = state.ingredients.find((x) => x.id === b.dataset.useIng);
      if (ing) {
        const step = ing.max <= 5 ? 0.2 : ing.max >= 50 ? 5 : 1;
        ing.quantity = Math.max(0, Number((ing.quantity - step).toFixed(1)));
        saveState();
        renderInventory(root);
      }
    }));
    root.querySelectorAll("[data-restock-ing]").forEach((b) => b.addEventListener("click", () => {
      const ing = state.ingredients.find((x) => x.id === b.dataset.restockIng);
      if (ing) {
        ing.quantity = ing.max;
        saveState();
        playChime("soft");
        toast(`Restocked ${ing.name} to ${ing.max} ${ing.unit}`, "success");
        renderInventory(root);
      }
    }));
    root.querySelectorAll("[data-del-ing]").forEach((b) => b.addEventListener("click", () => {
      state.ingredients = state.ingredients.filter((x) => x.id !== b.dataset.delIng);
      saveState();
      renderInventory(root);
      toast("Removed ingredient");
    }));
  }

  /* =========================================================
     VIEW 6: CUSTOMERS & LOYALTY
     ========================================================= */
  function renderCustomers(root) {
    const filtered = state.customers.filter((c) =>
      !ui.search || `${c.name} ${c.email} ${c.tier} ${c.fav}`.toLowerCase().includes(ui.search)
    );

    root.innerHTML = `
      <div class="toolbar reveal" style="--i:0">
        <div class="chip-row">
          <span class="status-pill status-ok">${state.customers.length} Total Guests</span>
          <span class="status-pill status-baking">${state.customers.filter((c) => c.tier === "Platinum" || c.tier === "Gold").length} VIP Members</span>
        </div>
        <button class="btn btn-primary btn-sm" id="add-cust-btn">+ Add Customer</button>
      </div>

      <section class="cust-grid">
        ${filtered.map((c, i) => `
          <article class="cust-card reveal" style="--i:${i % 6}">
            <div style="display:flex; align-items:center; gap:13px;">
              <div class="cust-avatar">${initials(c.name)}</div>
              <div style="flex:1; min-width:0;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                  <h3 style="font-size:16px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(c.name)}</h3>
                  <span class="tier-badge tier-${c.tier}">${c.tier}</span>
                </div>
                <div class="muted-sm">${esc(c.email)}</div>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-top:16px; padding:12px; background:var(--surface-soft); border-radius:13px; text-align:center;">
              <div><strong style="display:block; font-size:15px;">${c.ordersCount}</strong><span class="muted-sm">Orders</span></div>
              <div><strong style="display:block; font-size:15px;">${fmtMoney(c.totalSpent)}</strong><span class="muted-sm">Spent</span></div>
              <div><strong style="display:block; font-size:15px; color:var(--rose-dark);">${c.points}</strong><span class="muted-sm">Points</span></div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:12px; font-size:12.5px;">
              <span class="muted-sm">Fav: <strong>${esc(c.fav)}</strong></span>
              <span class="muted-sm">B-day: <strong>${esc(c.birthday)}</strong></span>
            </div>
            <div style="display:flex; gap:8px; margin-top:12px;">
              <button class="btn btn-ghost btn-sm" style="flex:1;" data-reward-cust="${c.id}">+50 Bonus Pts</button>
              <button class="btn btn-danger btn-sm" data-del-cust="${c.id}">×</button>
            </div>
          </article>
        `).join("")}
      </section>
    `;

    root.querySelector("#add-cust-btn").addEventListener("click", () => {
      openModal("Add Loyalty Customer", `
        <form id="cust-form" class="form-grid">
          <div class="form-field full"><label>Full Name</label><input class="input" name="name" required placeholder="e.g. Isabella Cruz" /></div>
          <div class="form-field"><label>Email</label><input class="input" type="email" name="email" required placeholder="guest@example.com" /></div>
          <div class="form-field"><label>Phone</label><input class="input" name="phone" placeholder="555-0190" /></div>
          <div class="form-field"><label>Birthday</label><input class="input" name="birthday" placeholder="Jan 20" /></div>
          <div class="form-field"><label>Favorite Cake</label><input class="input" name="fav" placeholder="Strawberry Velvet" /></div>
          <div class="form-field full modal-actions" style="flex-direction:row;">
            <button type="button" class="btn btn-ghost btn-sm" id="cu-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save Customer</button>
          </div>
        </form>
      `, (body) => {
        body.querySelector("#cu-cancel").addEventListener("click", closeModal);
        body.querySelector("#cust-form").addEventListener("submit", (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          state.customers.unshift({
            id: uid("cu"),
            name: fd.get("name").trim(),
            email: fd.get("email").trim(),
            phone: fd.get("phone").trim() || "—",
            birthday: fd.get("birthday").trim() || "—",
            fav: fd.get("fav").trim() || "Signature Cake",
            ordersCount: 0,
            totalSpent: 0,
            points: 50,
            tier: "Bronze"
          });
          saveState();
          closeModal();
          toast("Welcome gift: 50 points credited!", "success");
          renderCustomers(root);
        });
      });
    });

    root.querySelectorAll("[data-reward-cust]").forEach((b) => b.addEventListener("click", (e) => {
      const c = state.customers.find((x) => x.id === b.dataset.rewardCust);
      if (c) {
        c.points += 50;
        saveState();
        const r = e.target.getBoundingClientRect();
        burstSprinkles(r.left + r.width / 2, r.top, 24);
        playChime("soft");
        toast(`Gifted 50 sweet points to ${c.name}!`, "success");
        renderCustomers(root);
      }
    }));

    root.querySelectorAll("[data-del-cust]").forEach((b) => b.addEventListener("click", () => {
      state.customers = state.customers.filter((x) => x.id !== b.dataset.delCust);
      saveState();
      renderCustomers(root);
      toast("Removed customer record");
    }));
  }

  /* =========================================================
     VIEW 7: SETTINGS
     ========================================================= */
  function renderSettings(root) {
    const s = state.settings;
    root.innerHTML = `
      <div class="settings-grid">
        <div class="card reveal" style="--i:0">
          <div class="card-header">
            <div>
              <h3 class="card-title">Patisserie Profile</h3>
              <p class="card-sub">Personalize receipts, sidebar branding &amp; pricing</p>
            </div>
          </div>
          <form id="settings-form" class="form-grid">
            <div class="form-field full"><label>Bakery Name</label><input class="input" name="shopName" value="${esc(s.shopName)}" /></div>
            <div class="form-field"><label>Head Chef / Owner</label><input class="input" name="ownerName" value="${esc(s.ownerName)}" /></div>
            <div class="form-field"><label>Phone</label><input class="input" name="phone" value="${esc(s.phone)}" /></div>
            <div class="form-field full"><label>Shop Address</label><input class="input" name="address" value="${esc(s.address)}" /></div>
            <div class="form-field">
              <label>Display Currency</label>
              <select class="select" name="currency">
                ${["$", "₹", "€", "£"].map((cur) => `<option value="${cur}" ${s.currency === cur ? "selected" : ""}>${cur} (${cur === "$" ? "USD" : cur === "₹" ? "INR" : cur === "€" ? "EUR" : "GBP"})</option>`).join("")}
              </select>
            </div>
            <div class="form-field"><label>Tax Rate (%)</label><input class="input" type="number" step="0.5" name="taxRate" value="${s.taxRate}" /></div>
            <div class="form-field"><label>Daily Oven Capacity</label><input class="input" type="number" min="1" max="100" name="ovenCapacity" value="${s.ovenCapacity}" /></div>
            <div class="form-field" style="justify-content:flex-end;">
              <label style="display:flex; align-items:center; gap:8px; cursor:pointer; padding-bottom:8px;">
                <input type="checkbox" name="soundEnabled" ${s.soundEnabled ? "checked" : ""} /> Bakery chime sounds
              </label>
            </div>
            <div class="form-field full" style="margin-top:6px;">
              <button type="submit" class="btn btn-primary">Save Settings</button>
            </div>
          </form>
        </div>

        <div class="card reveal" style="--i:1; display:flex; flex-direction:column; gap:16px;">
          <div class="card-header" style="margin-bottom:0;">
            <div>
              <h3 class="card-title">Backup &amp; Celebration Lab</h3>
              <p class="card-sub">Export shop data, test animations or reset demo</p>
            </div>
          </div>
          <div class="summary-box">
            <div class="summary-row"><span>Signature Cakes</span><strong>${state.cakes.length}</strong></div>
            <div class="summary-row"><span>Orders Tracked</span><strong>${state.orders.length}</strong></div>
            <div class="summary-row"><span>Pantry Ingredients</span><strong>${state.ingredients.length}</strong></div>
            <div class="summary-row"><span>Loyalty Customers</span><strong>${state.customers.length}</strong></div>
          </div>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <button class="btn btn-dark btn-sm" id="export-json-btn">Export JSON Backup</button>
            <button class="btn btn-ghost btn-sm" id="test-confetti-btn">Celebrate Confetti</button>
            <button class="btn btn-danger btn-sm" id="reset-demo-btn">Reset Demo Data</button>
          </div>
        </div>
      </div>
    `;

    root.querySelector("#settings-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const cur = fd.get("currency");
      state.settings.shopName = fd.get("shopName").trim() || "Crème & Bloom";
      state.settings.ownerName = fd.get("ownerName").trim() || "Maya Sharma";
      state.settings.phone = fd.get("phone").trim();
      state.settings.address = fd.get("address").trim();
      state.settings.currency = cur;
      state.settings.currencyRate = CURRENCY_RATES[cur] || 1;
      state.settings.taxRate = Number(fd.get("taxRate")) || 0;
      state.settings.ovenCapacity = Math.max(1, Number(fd.get("ovenCapacity")) || 12);
      state.settings.soundEnabled = fd.get("soundEnabled") === "on";
      saveState();
      playChime("success");
      toast("Shop settings saved & applied!", "success");
    });

    root.querySelector("#export-json-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "creme-and-bloom-backup.json";
      a.click();
      URL.revokeObjectURL(url);
      toast("Downloaded JSON backup!", "success");
    });

    root.querySelector("#test-confetti-btn").addEventListener("click", (e) => {
      const r = e.target.getBoundingClientRect();
      burstSprinkles(r.left + r.width / 2, r.top, 75);
      playChime("success");
    });

    root.querySelector("#reset-demo-btn").addEventListener("click", () => {
      state = deepClone(window.SEED_DATA);
      ui.cart = [];
      saveState();
      toast("Restored fresh demo dataset", "warn");
      renderSettings(root);
    });
  }

  /* ---------- Boot Sequence ---------- */
  refreshSidebarStats();
  renderCurrentView();
  initLiveSync();

  // Elegant curtain reveal after cake tiers stack (safe fallback if images take long)
  const dismissPreloader = () => {
    const pl = document.getElementById("preloader");
    if (pl && !pl.classList.contains("done")) pl.classList.add("done");
  };
  window.addEventListener("load", () => setTimeout(dismissPreloader, 860));
  setTimeout(dismissPreloader, 2000);
})();
