const window = {};
/* Initial demo dataset for Crème & Bloom Cake Shop Management */
window.SEED_DATA = {
  settings: {
    shopName: "Crème & Bloom",
    ownerName: "Maya Sharma",
    tagline: "Artisan Patisserie & Custom Cake Studio",
    currency: "$",
    currencyRate: 1,
    taxRate: 8,
    ovenCapacity: 12,
    soundEnabled: true,
    address: "42 Blossom Lane, Rosewood District",
    phone: "+1 (555) 234-8910"
  },

  cakes: [
    {
      id: "ck-1",
      name: "Strawberry Velvet Royale",
      category: "Birthday",
      price: 54,
      weight: "1.0 kg",
      stock: 9,
      sold: 142,
      rating: 4.9,
      prepHours: 3,
      featured: true,
      accent: "#C85A6C",
      image: "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20400%20340%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23FFFDF9%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F2E4D6%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22400%22%20height%3D%22340%22%20fill%3D%22url%28%23bg%29%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22175%22%20r%3D%22118%22%20fill%3D%22%23C85A6C%22%20opacity%3D%220.11%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22272%22%20rx%3D%22116%22%20ry%3D%2215%22%20fill%3D%22rgba%2843%2C27%2C23%2C0.12%29%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22252%22%20rx%3D%22108%22%20ry%3D%2213%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%23DECAB4%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22116%22%20y%3D%22182%22%20width%3D%22168%22%20height%3D%2268%22%20rx%3D%2214%22%20fill%3D%22%23EBA8B5%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22142%22%20y%3D%22128%22%20width%3D%22116%22%20height%3D%2256%22%20rx%3D%2212%22%20fill%3D%22%23F7CFD6%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M142%20140%20Q160%20158%20176%20140%20T212%20140%20T258%20140%20V128%20H142%20Z%22%20fill%3D%22%23FFFDF9%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22116%22%20r%3D%2213%22%20fill%3D%22%23C85A6C%22/%3E%3Ccircle%20cx%3D%22172%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C85A6C%22%20opacity%3D%220.85%22/%3E%3Ccircle%20cx%3D%22228%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C85A6C%22%20opacity%3D%220.85%22/%3E%3Ctext%20x%3D%22200%22%20y%3D%22308%22%20text-anchor%3D%22middle%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2216%22%20font-style%3D%22italic%22%20fill%3D%22%236E544C%22%3EStrawberry%20Velvet%3C/text%3E%3C/svg%3E",
      description: "Three plush vanilla-berry sponge layers finished with whipped mascarpone, fresh strawberries, and rose petals."
    },
    {
      id: "ck-2",
      name: "Belgian Dark Truffle Drip",
      category: "Chocolate",
      price: 62,
      weight: "1.0 kg",
      stock: 7,
      sold: 198,
      rating: 5.0,
      prepHours: 4,
      featured: true,
      accent: "#5A382C",
      image: "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20400%20340%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23FFFDF9%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F2E4D6%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22400%22%20height%3D%22340%22%20fill%3D%22url%28%23bg%29%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22175%22%20r%3D%22118%22%20fill%3D%22%23B83B4A%22%20opacity%3D%220.11%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22272%22%20rx%3D%22116%22%20ry%3D%2215%22%20fill%3D%22rgba%2843%2C27%2C23%2C0.12%29%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22252%22%20rx%3D%22108%22%20ry%3D%2213%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%23DECAB4%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22116%22%20y%3D%22182%22%20width%3D%22168%22%20height%3D%2268%22%20rx%3D%2214%22%20fill%3D%22%234D2F24%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22142%22%20y%3D%22128%22%20width%3D%22116%22%20height%3D%2256%22%20rx%3D%2212%22%20fill%3D%22%236A4335%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M142%20140%20Q160%20158%20176%20140%20T212%20140%20T258%20140%20V128%20H142%20Z%22%20fill%3D%22%233E221A%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22116%22%20r%3D%2213%22%20fill%3D%22%23B83B4A%22/%3E%3Ccircle%20cx%3D%22172%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23B83B4A%22%20opacity%3D%220.85%22/%3E%3Ccircle%20cx%3D%22228%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23B83B4A%22%20opacity%3D%220.85%22/%3E%3Ctext%20x%3D%22200%22%20y%3D%22308%22%20text-anchor%3D%22middle%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2216%22%20font-style%3D%22italic%22%20fill%3D%22%236E544C%22%3EDark%20Truffle%20Drip%3C/text%3E%3C/svg%3E",
      description: "70% dark Belgian ganache poured over espresso cocoa sponge, crowned with gold leaf and fresh raspberries."
    },
    {
      id: "ck-3",
      name: "Blush Garden Two-Tier",
      category: "Wedding",
      price: 210,
      weight: "3.5 kg",
      stock: 3,
      sold: 38,
      rating: 5.0,
      prepHours: 14,
      featured: true,
      accent: "#C98E4B",
      image: "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20400%20340%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23FFFDF9%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F2E4D6%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22400%22%20height%3D%22340%22%20fill%3D%22url%28%23bg%29%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22175%22%20r%3D%22118%22%20fill%3D%22%23C98E4B%22%20opacity%3D%220.11%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22272%22%20rx%3D%22116%22%20ry%3D%2215%22%20fill%3D%22rgba%2843%2C27%2C23%2C0.12%29%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22252%22%20rx%3D%22108%22%20ry%3D%2213%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%23DECAB4%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22116%22%20y%3D%22182%22%20width%3D%22168%22%20height%3D%2268%22%20rx%3D%2214%22%20fill%3D%22%23F5ECE0%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22142%22%20y%3D%22128%22%20width%3D%22116%22%20height%3D%2256%22%20rx%3D%2212%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M142%20140%20Q160%20158%20176%20140%20T212%20140%20T258%20140%20V128%20H142%20Z%22%20fill%3D%22%23F2C6CE%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22116%22%20r%3D%2213%22%20fill%3D%22%23C98E4B%22/%3E%3Ccircle%20cx%3D%22172%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C98E4B%22%20opacity%3D%220.85%22/%3E%3Ccircle%20cx%3D%22228%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C98E4B%22%20opacity%3D%220.85%22/%3E%3Ctext%20x%3D%22200%22%20y%3D%22308%22%20text-anchor%3D%22middle%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2216%22%20font-style%3D%22italic%22%20fill%3D%22%236E544C%22%3EBlush%20Two-Tier%3C/text%3E%3C/svg%3E",
      description: "Ivory Swiss meringue buttercream tiers styled with blush garden roses, dried eucalyptus, and gold leaf."
    },
    {
      id: "ck-4",
      name: "Pistachio Raspberry Mousse",
      category: "Fruit",
      price: 58,
      weight: "0.8 kg",
      stock: 5,
      sold: 84,
      rating: 4.8,
      prepHours: 5,
      featured: false,
      accent: "#5B8266",
      image: "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20400%20340%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23FFFDF9%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F2E4D6%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22400%22%20height%3D%22340%22%20fill%3D%22url%28%23bg%29%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22175%22%20r%3D%22118%22%20fill%3D%22%23C85A6C%22%20opacity%3D%220.11%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22272%22%20rx%3D%22116%22%20ry%3D%2215%22%20fill%3D%22rgba%2843%2C27%2C23%2C0.12%29%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22252%22%20rx%3D%22108%22%20ry%3D%2213%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%23DECAB4%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22116%22%20y%3D%22182%22%20width%3D%22168%22%20height%3D%2268%22%20rx%3D%2214%22%20fill%3D%22%2398B385%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22142%22%20y%3D%22128%22%20width%3D%22116%22%20height%3D%2256%22%20rx%3D%2212%22%20fill%3D%22%23B9CFA9%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M142%20140%20Q160%20158%20176%20140%20T212%20140%20T258%20140%20V128%20H142%20Z%22%20fill%3D%22%23FFFDF9%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22116%22%20r%3D%2213%22%20fill%3D%22%23C85A6C%22/%3E%3Ccircle%20cx%3D%22172%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C85A6C%22%20opacity%3D%220.85%22/%3E%3Ccircle%20cx%3D%22228%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C85A6C%22%20opacity%3D%220.85%22/%3E%3Ctext%20x%3D%22200%22%20y%3D%22308%22%20text-anchor%3D%22middle%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2216%22%20font-style%3D%22italic%22%20fill%3D%22%236E544C%22%3EPistachio%20Mousse%3C/text%3E%3C/svg%3E",
      description: "Silky roasted Sicilian pistachio mousse balanced with tart raspberry compote and white chocolate shards."
    },
    {
      id: "ck-5",
      name: "Honey Fig Basque Cheesecake",
      category: "Cheesecake",
      price: 48,
      weight: "0.9 kg",
      stock: 2,
      sold: 112,
      rating: 4.9,
      prepHours: 4,
      featured: false,
      accent: "#B87A40",
      image: "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20400%20340%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23FFFDF9%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F2E4D6%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22400%22%20height%3D%22340%22%20fill%3D%22url%28%23bg%29%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22175%22%20r%3D%22118%22%20fill%3D%22%23C98E4B%22%20opacity%3D%220.11%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22272%22%20rx%3D%22116%22%20ry%3D%2215%22%20fill%3D%22rgba%2843%2C27%2C23%2C0.12%29%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22252%22%20rx%3D%22108%22%20ry%3D%2213%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%23DECAB4%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22116%22%20y%3D%22182%22%20width%3D%22168%22%20height%3D%2268%22%20rx%3D%2214%22%20fill%3D%22%23C48D4D%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22142%22%20y%3D%22128%22%20width%3D%22116%22%20height%3D%2256%22%20rx%3D%2212%22%20fill%3D%22%23D9A86A%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M142%20140%20Q160%20158%20176%20140%20T212%20140%20T258%20140%20V128%20H142%20Z%22%20fill%3D%22%238E5A28%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22116%22%20r%3D%2213%22%20fill%3D%22%23C98E4B%22/%3E%3Ccircle%20cx%3D%22172%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C98E4B%22%20opacity%3D%220.85%22/%3E%3Ccircle%20cx%3D%22228%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C98E4B%22%20opacity%3D%220.85%22/%3E%3Ctext%20x%3D%22200%22%20y%3D%22308%22%20text-anchor%3D%22middle%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2216%22%20font-style%3D%22italic%22%20fill%3D%22%236E544C%22%3EBasque%20Cheesecake%3C/text%3E%3C/svg%3E",
      description: "Caramelized high-heat custard cheesecake drizzled with wildflower honey, fresh figs, and lemon thyme."
    },
    {
      id: "ck-6",
      name: "Patisserie Swirl Box (6 pcs)",
      category: "Cupcakes",
      price: 34,
      weight: "6 pcs",
      stock: 16,
      sold: 265,
      rating: 4.9,
      prepHours: 2,
      featured: false,
      accent: "#D27988",
      image: "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20400%20340%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23FFFDF9%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F2E4D6%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22400%22%20height%3D%22340%22%20fill%3D%22url%28%23bg%29%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22175%22%20r%3D%22118%22%20fill%3D%22%23C85A6C%22%20opacity%3D%220.11%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22272%22%20rx%3D%22116%22%20ry%3D%2215%22%20fill%3D%22rgba%2843%2C27%2C23%2C0.12%29%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22252%22%20rx%3D%22108%22%20ry%3D%2213%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%23DECAB4%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22116%22%20y%3D%22182%22%20width%3D%22168%22%20height%3D%2268%22%20rx%3D%2214%22%20fill%3D%22%23D8A6B0%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22142%22%20y%3D%22128%22%20width%3D%22116%22%20height%3D%2256%22%20rx%3D%2212%22%20fill%3D%22%23FFF5E8%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M142%20140%20Q160%20158%20176%20140%20T212%20140%20T258%20140%20V128%20H142%20Z%22%20fill%3D%22%23F2C6CE%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22116%22%20r%3D%2213%22%20fill%3D%22%23C85A6C%22/%3E%3Ccircle%20cx%3D%22172%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C85A6C%22%20opacity%3D%220.85%22/%3E%3Ccircle%20cx%3D%22228%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C85A6C%22%20opacity%3D%220.85%22/%3E%3Ctext%20x%3D%22200%22%20y%3D%22308%22%20text-anchor%3D%22middle%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2216%22%20font-style%3D%22italic%22%20fill%3D%22%236E544C%22%3EPatisserie%20Cupcakes%3C/text%3E%3C/svg%3E",
      description: "Curated box of six gourmet cupcakes: rose vanilla, salted caramel, dark cocoa fudge, and berry cream."
    },
    {
      id: "ck-7",
      name: "Salted Caramel Crunch",
      category: "Birthday",
      price: 52,
      weight: "1.0 kg",
      stock: 6,
      sold: 96,
      rating: 4.7,
      prepHours: 3,
      featured: false,
      accent: "#B97A3E",
      image: "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20400%20340%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23FFFDF9%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F2E4D6%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22400%22%20height%3D%22340%22%20fill%3D%22url%28%23bg%29%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22175%22%20r%3D%22118%22%20fill%3D%22%23B83B4A%22%20opacity%3D%220.11%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22272%22%20rx%3D%22116%22%20ry%3D%2215%22%20fill%3D%22rgba%2843%2C27%2C23%2C0.12%29%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22252%22%20rx%3D%22108%22%20ry%3D%2213%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%23DECAB4%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22116%22%20y%3D%22182%22%20width%3D%22168%22%20height%3D%2268%22%20rx%3D%2214%22%20fill%3D%22%234D2F24%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22142%22%20y%3D%22128%22%20width%3D%22116%22%20height%3D%2256%22%20rx%3D%2212%22%20fill%3D%22%236A4335%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M142%20140%20Q160%20158%20176%20140%20T212%20140%20T258%20140%20V128%20H142%20Z%22%20fill%3D%22%233E221A%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22116%22%20r%3D%2213%22%20fill%3D%22%23B83B4A%22/%3E%3Ccircle%20cx%3D%22172%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23B83B4A%22%20opacity%3D%220.85%22/%3E%3Ccircle%20cx%3D%22228%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23B83B4A%22%20opacity%3D%220.85%22/%3E%3Ctext%20x%3D%22200%22%20y%3D%22308%22%20text-anchor%3D%22middle%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2216%22%20font-style%3D%22italic%22%20fill%3D%22%236E544C%22%3EDark%20Truffle%20Drip%3C/text%3E%3C/svg%3E",
      description: "Toasted brown-butter sponge layered with sea-salt amber caramel, praline crunch, and silky cream."
    },
    {
      id: "ck-8",
      name: "Rose Lychee Celebration",
      category: "Wedding",
      price: 165,
      weight: "2.5 kg",
      stock: 1,
      sold: 29,
      rating: 4.8,
      prepHours: 10,
      featured: false,
      accent: "#C96A7A",
      image: "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20400%20340%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22bg%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23FFFDF9%22/%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23F2E4D6%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22400%22%20height%3D%22340%22%20fill%3D%22url%28%23bg%29%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22175%22%20r%3D%22118%22%20fill%3D%22%23C98E4B%22%20opacity%3D%220.11%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22272%22%20rx%3D%22116%22%20ry%3D%2215%22%20fill%3D%22rgba%2843%2C27%2C23%2C0.12%29%22/%3E%3Cellipse%20cx%3D%22200%22%20cy%3D%22252%22%20rx%3D%22108%22%20ry%3D%2213%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%23DECAB4%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22116%22%20y%3D%22182%22%20width%3D%22168%22%20height%3D%2268%22%20rx%3D%2214%22%20fill%3D%22%23F5ECE0%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Crect%20x%3D%22142%22%20y%3D%22128%22%20width%3D%22116%22%20height%3D%2256%22%20rx%3D%2212%22%20fill%3D%22%23FFFDF9%22%20stroke%3D%22%232B1B17%22%20stroke-opacity%3D%220.16%22%20stroke-width%3D%222%22/%3E%3Cpath%20d%3D%22M142%20140%20Q160%20158%20176%20140%20T212%20140%20T258%20140%20V128%20H142%20Z%22%20fill%3D%22%23F2C6CE%22/%3E%3Ccircle%20cx%3D%22200%22%20cy%3D%22116%22%20r%3D%2213%22%20fill%3D%22%23C98E4B%22/%3E%3Ccircle%20cx%3D%22172%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C98E4B%22%20opacity%3D%220.85%22/%3E%3Ccircle%20cx%3D%22228%22%20cy%3D%22122%22%20r%3D%228%22%20fill%3D%22%23C98E4B%22%20opacity%3D%220.85%22/%3E%3Ctext%20x%3D%22200%22%20y%3D%22308%22%20text-anchor%3D%22middle%22%20font-family%3D%22Georgia%2Cserif%22%20font-size%3D%2216%22%20font-style%3D%22italic%22%20fill%3D%22%236E544C%22%3EBlush%20Two-Tier%3C/text%3E%3C/svg%3E",
      description: "Delicate floral sponge infused with organic rose water, juicy lychee compote, and chantilly buttercream."
    }
  ],

  orders: [
    {
      id: "ORD-1048",
      customerId: "cu-1",
      customerName: "Elena Rostova",
      items: [{ cakeId: "ck-1", name: "Strawberry Velvet Royale", qty: 1, price: 54 }],
      total: 58.32,
      subtotal: 54,
      tax: 4.32,
      status: "baking",
      paid: true,
      dueDate: "2026-12-24",
      dueTime: "14:00",
      channel: "Walk-in",
      note: "Write 'Happy Birthday Aria!' in gold script"
    },
    {
      id: "ORD-1049",
      customerId: "cu-2",
      customerName: "Liam Patel",
      items: [{ cakeId: "ck-2", name: "Belgian Dark Truffle Drip", qty: 1, price: 62 }, { cakeId: "ck-6", name: "Patisserie Swirl Box (6 pcs)", qty: 1, price: 34 }],
      total: 103.68,
      subtotal: 96,
      tax: 7.68,
      status: "decorating",
      paid: true,
      dueDate: "2026-12-24",
      dueTime: "16:30",
      channel: "Online",
      note: "Extra raspberries on top, no nuts"
    },
    {
      id: "ORD-1050",
      customerId: "cu-3",
      customerName: "Sophia & Dev",
      items: [{ cakeId: "ck-3", name: "Blush Garden Two-Tier", qty: 1, price: 210 }],
      total: 226.80,
      subtotal: 210,
      tax: 16.80,
      status: "pending",
      paid: false,
      dueDate: "2026-12-26",
      dueTime: "11:00",
      channel: "Custom Studio",
      note: "Deliver to Grand Conservatory side entrance"
    },
    {
      id: "ORD-1051",
      customerId: "cu-4",
      customerName: "Marcus Vance",
      items: [{ cakeId: "ck-5", name: "Honey Fig Basque Cheesecake", qty: 2, price: 48 }],
      total: 103.68,
      subtotal: 96,
      tax: 7.68,
      status: "ready",
      paid: true,
      dueDate: "2026-12-24",
      dueTime: "12:15",
      channel: "Online",
      note: "Gift ribbon and handwritten card included"
    },
    {
      id: "ORD-1052",
      customerId: "cu-5",
      customerName: "Chloe Bennett",
      items: [{ cakeId: "ck-4", name: "Pistachio Raspberry Mousse", qty: 1, price: 58 }],
      total: 62.64,
      subtotal: 58,
      tax: 4.64,
      status: "delivered",
      paid: true,
      dueDate: "2026-12-24",
      dueTime: "09:45",
      channel: "Walk-in",
      note: "Morning brunch pickup"
    },
    {
      id: "ORD-1053",
      customerId: "cu-6",
      customerName: "Aarav Mehta",
      items: [{ cakeId: "ck-6", name: "Patisserie Swirl Box (6 pcs)", qty: 2, price: 34 }],
      total: 73.44,
      subtotal: 68,
      tax: 5.44,
      status: "pending",
      paid: true,
      dueDate: "2026-12-25",
      dueTime: "15:00",
      channel: "Phone",
      note: "Holiday office celebration"
    },
    {
      id: "ORD-1054",
      customerId: "cu-1",
      customerName: "Elena Rostova",
      items: [{ cakeId: "ck-2", name: "Belgian Dark Truffle Drip", qty: 1, price: 62 }],
      total: 66.96,
      subtotal: 62,
      tax: 4.96,
      status: "delivered",
      paid: true,
      dueDate: "2026-12-23",
      dueTime: "18:00",
      channel: "Online",
      note: "Thank you gift box"
    },
    {
      id: "ORD-1055",
      customerId: "cu-4",
      customerName: "Marcus Vance",
      items: [{ cakeId: "ck-7", name: "Salted Caramel Crunch", qty: 1, price: 52 }],
      total: 56.16,
      subtotal: 52,
      tax: 4.16,
      status: "baking",
      paid: false,
      dueDate: "2026-12-24",
      dueTime: "17:30",
      channel: "Online",
      note: "Extra caramel drizzle side cup"
    }
  ],

  ingredients: [
    { id: "ing-1", name: "Organic Pastry Flour", category: "Dry Goods", quantity: 18, max: 25, unit: "kg", minAlert: 6, cost: 3.2, supplier: "Millstone Co." },
    { id: "ing-2", name: "European Cultured Butter", category: "Dairy", quantity: 4.5, max: 16, unit: "kg", minAlert: 5, cost: 11.5, supplier: "Alpine Creamery" },
    { id: "ing-3", name: "Belgian 70% Dark Cocoa", category: "Chocolate", quantity: 9.2, max: 15, unit: "kg", minAlert: 4, cost: 19.0, supplier: "Callebaut Select" },
    { id: "ing-4", name: "Heavy Whipping Cream", category: "Dairy", quantity: 3, max: 20, unit: "L", minAlert: 5, cost: 6.4, supplier: "Alpine Creamery" },
    { id: "ing-5", name: "Fresh Strawberries", category: "Produce", quantity: 3.8, max: 10, unit: "kg", minAlert: 4, cost: 9.0, supplier: "Berry Fields" },
    { id: "ing-6", name: "Madagascar Vanilla Paste", category: "Flavoring", quantity: 0.9, max: 2, unit: "L", minAlert: 0.5, cost: 48.0, supplier: "Spice Guild" },
    { id: "ing-7", name: "Sicilian Pistachios", category: "Nuts", quantity: 2.1, max: 6, unit: "kg", minAlert: 1.5, cost: 28.0, supplier: "Green Grove" },
    { id: "ing-8", name: "Satin Cake Boxes (10\")", category: "Packaging", quantity: 28, max: 100, unit: "pcs", minAlert: 25, cost: 1.4, supplier: "Ribbon & Box" },
    { id: "ing-9", name: "Caster Baking Sugar", category: "Dry Goods", quantity: 21, max: 30, unit: "kg", minAlert: 8, cost: 2.1, supplier: "Millstone Co." }
  ],

  customers: [
    { id: "cu-1", name: "Elena Rostova", email: "elena.r@example.com", phone: "555-0142", ordersCount: 9, totalSpent: 642, points: 480, birthday: "Dec 28", tier: "Platinum", fav: "Strawberry Velvet" },
    { id: "cu-2", name: "Liam Patel", email: "liam.patel@example.com", phone: "555-0198", ordersCount: 6, totalSpent: 418, points: 310, birthday: "Jan 14", tier: "Gold", fav: "Belgian Dark Truffle" },
    { id: "cu-3", name: "Sophia & Dev", email: "sophia.dev@example.com", phone: "555-0271", ordersCount: 2, totalSpent: 390, points: 260, birthday: "Feb 02", tier: "Gold", fav: "Blush Garden Two-Tier" },
    { id: "cu-4", name: "Marcus Vance", email: "m.vance@example.com", phone: "555-0322", ordersCount: 5, totalSpent: 344, points: 195, birthday: "Dec 25", tier: "Silver", fav: "Basque Cheesecake" },
    { id: "cu-5", name: "Chloe Bennett", email: "chloe.b@example.com", phone: "555-0411", ordersCount: 4, totalSpent: 215, points: 140, birthday: "Mar 19", tier: "Silver", fav: "Pistachio Mousse" },
    { id: "cu-6", name: "Aarav Mehta", email: "aarav.m@example.com", phone: "555-0589", ordersCount: 3, totalSpent: 186, points: 120, birthday: "Jan 09", tier: "Bronze", fav: "Swirl Cupcakes" }
  ],

  revenue: {
    "7d": [
      { label: "Mon", revenue: 640, orders: 11 },
      { label: "Tue", revenue: 790, orders: 14 },
      { label: "Wed", revenue: 710, orders: 12 },
      { label: "Thu", revenue: 980, orders: 18 },
      { label: "Fri", revenue: 1320, orders: 24 },
      { label: "Sat", revenue: 1680, orders: 29 },
      { label: "Sun", revenue: 1440, orders: 25 }
    ],
    "30d": [
      { label: "Wk 1", revenue: 4250, orders: 72 },
      { label: "Wk 2", revenue: 4890, orders: 84 },
      { label: "Wk 3", revenue: 5410, orders: 93 },
      { label: "Wk 4", revenue: 6560, orders: 116 }
    ]
  },

  customOptions: {
    sponges: [
      { id: "vanilla", name: "Madagascar Vanilla", color: "#F2D9B3", price: 0 },
      { id: "chocolate", name: "Belgian Cocoa", color: "#5C3A2E", price: 6 },
      { id: "redvelvet", name: "Rose Velvet", color: "#A93F4E", price: 8 },
      { id: "pistachio", name: "Sicilian Pistachio", color: "#9CB48A", price: 10 },
      { id: "lemon", name: "Lemon Ricotta", color: "#F1DC7A", price: 5 }
    ],
    frostings: [
      { id: "ivory", name: "Ivory Chantilly", color: "#FBF3E8", stroke: "#E4D3BF", price: 0 },
      { id: "blush", name: "Blush Rose", color: "#F2C6CE", stroke: "#D89BA6", price: 4 },
      { id: "mocha", name: "Espresso Mocha", color: "#8A6353", stroke: "#69483B", price: 5 },
      { id: "sage", name: "Matcha Sage", color: "#BFD0B5", stroke: "#8FA883", price: 6 },
      { id: "gold", name: "Caramel Cream", color: "#E8C798", stroke: "#C99F64", price: 6 }
    ],
    drips: [
      { id: "none", name: "No Drip", color: "transparent", price: 0 },
      { id: "dark", name: "Dark Ganache", color: "#3E221A", price: 7 },
      { id: "berry", name: "Raspberry Glaze", color: "#C84B63", price: 8 },
      { id: "caramel", name: "Salted Caramel", color: "#C6833A", price: 8 },
      { id: "white", name: "White Velvet", color: "#FFFDF9", price: 6 }
    ],
    toppers: [
      { id: "berries", name: "Fresh Berries", price: 9 },
      { id: "roses", name: "Garden Roses", price: 14 },
      { id: "macarons", name: "French Macarons", price: 12 },
      { id: "goldleaf", name: "24K Gold Leaf", price: 18 },
      { id: "candles", name: "Pearl Candles", price: 4 }
    ]
  }
};


export default window.SEED_DATA;
