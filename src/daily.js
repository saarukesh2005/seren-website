/* The menu that changes every day, and the menu prices.
   Source: SEREN_Rotating_Menu_and_Forecast.xlsx (sheet "2 Menu plan") and SEREN_New_Menu_Prices.xlsx, 23 Dec 2026,
   cut down to the final menu of 26 Dec 2026.

   To change what is on: edit an item's days below ("daily", or the days in a row, e.g. "Thu Fri Sat Sun"),
   run `node tools/dailytest.mjs`, then rebuild (`python3 -I tools/build.py`) and push.
   The page picks the day by itself from India's date. No page code runs in this file, so it can be tested alone. */
(function (root) {
  "use strict";
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  // name, price in rupees (GST included; gelato and sorbet have theirs in SIZES below), days; then, when they apply:
  // choose = a choice the guest must make when ordering (its name, then the choices),
  // id = the same product's card further down the page, note = size, pic = its picture (src/img/t-<pic>.webp) when it has no card, veg = true / false (only where it is confirmed)
  const GROUPS = [
    { group: "Showpiece desserts", items: [
      { name: "Mango Trompe-l'oeil", price: 430, days: "daily", id: "fruit-mango" },
      { name: "Coffee Trompe-l'oeil", price: 400, days: "Sat Sun Mon Tue", id: "fruit-coffee" },
      { name: "Tender Coconut Trompe-l'oeil", price: 400, days: "Thu Fri Sat Sun", id: "fruit-coconut" },
      { name: "Hazelnut Symphony", price: 380, days: "Tue Wed Thu Fri", id: "ent-hazelnut" },
      { name: "Tiramisu", note: "Petit gâteau", price: 330, days: "Mon Tue Wed", id: "ent-tiramisu" },
      { name: "Almond Praline Choux au Craquelin", price: 250, days: "Wed Thu Fri", id: "choux-almond" },
      { name: "Matcha Choux au Craquelin", price: 250, days: "Fri Sat Sun", id: "choux-matcha" },
    ] },
    { group: "Bakery", items: [
      { name: "Butter Croissant", price: 160, days: "daily", id: "croissant-butter" },
      { name: "Pain au Chocolat", price: 190, days: "Thu Fri Sat Sun", id: "croissant-chocolat" },
      { name: "Almond Croissant", price: 240, days: "Sun Mon Tue Wed", id: "croissant-almond" },
      { name: "Bombolone alla Vaniglia", price: 150, days: "Mon Tue Wed", id: "bomb-vanilla" },
      { name: "Bombolone al Cioccolato", price: 180, days: "Wed Thu Fri", id: "bomb-chocolate" },
      { name: "Bombolone alla Nocciola", price: 210, days: "Sat Sun Mon", id: "bomb-hazelnut" },
      { name: "Biscoff Cookie", price: 170, days: "Tue Wed Thu Fri", id: "cookie-biscoff" },
      { name: "Sea Salt Choco-Chip Cookie", price: 150, days: "daily", id: "cookie-seasalt" },
      { name: "Brownie Cookie", price: 180, days: "Fri Sat Sun Mon", id: "cookie-brownie" },
      { name: "Madeleine Dorée", price: 110, days: "Sun Mon Tue", id: "madeleine-doree" },
      { name: "Pistachio Madeleine", price: 150, days: "Wed Thu Fri Sat", id: "madeleine-pistachio" },
    ] },
    { group: "Trifles & warm desserts", items: [
      { name: "Classic French Toast", price: 380, days: "Fri Sat Sun", id: "toast-classic" },
      { name: "Dark Chocolate & Hazelnut Praline Trifle", price: 440, days: "Thu Fri Sat", id: "trifle-hazelnut" },
      { name: "Salted Caramel Trifle", price: 350, days: "Mon Tue Wed", id: "trifle-caramel" },
      { name: "Toasted White Chocolate & Sea Salt Trifle", price: 350, days: "Wed Thu Fri", id: "trifle-white" },
      { name: "Cookies & Cream Trifle", price: 380, days: "Sat Sun Mon", id: "trifle-cookies" },
    ] },
    { group: "Gelato & sorbet", items: [
      { name: "Fior di Latte", days: "Mon Tue Wed Thu", id: "gelato-classic-fior-di-latte" },
      { name: "Vanilla Bean", days: "Fri Sat Sun Mon", id: "gelato-classic-vanilla-bean" },
      { name: "Dark Chocolate (sugar-free)", days: "Thu Fri Sat Sun", id: "gelato-classic-dark-chocolate-sugar-free" },
      { name: "Filter Coffee", days: "Sun Mon Tue Wed", id: "gelato-signature-filter-coffee" },
      { name: "Sapota (Chikoo)", days: "Wed Thu Fri", id: "gelato-classic-sapota-chikoo" },
      { name: "Salted Caramel & Charcoal", days: "Tue Wed Thu Fri", id: "gelato-signature-salted-caramel-charcoal" },
      { name: "Pistachio", days: "Fri Sat Sun", id: "gelato-classic-pistachio" },
      { name: "Hazelnut", days: "Tue Wed Thu", id: "gelato-classic-hazelnut" },
      { name: "Mango Sorbet", days: "Sat Sun Mon", id: "gelato-sorbet-mango" },
    ] },
    { group: "Savoury", items: [
      { name: "Mangalorean Chicken Focaccia Sando", price: 550, days: "Wed Thu Fri Sat", veg: false, id: "sando-chicken" },
      { name: "Truffle-Mushroom Philly Focaccia Sando", price: 390, days: "Sun Mon Tue Wed", id: "sando-mushroom" },
      { name: "Mushroom Arancini, Aioli", note: "3 pieces", price: 430, days: "Thu Fri Sat Sun", veg: true, pic: "arancini" },
      { name: "French Onion Mousse & Potato Chips", price: 240, days: "daily", pic: "onion-dip" },
    ] },
    { group: "Pizza", items: [
      { name: "Margherita", note: "10-inch", price: 540, days: "daily", pic: "pizza-margherita", veg: true },
      { name: "Peri Peri Paneer & Onion Jam", note: "10-inch", price: 570, days: "Mon Tue Wed Thu", veg: true, pic: "pizza-paneer" },
      { name: "Black Pepper Chicken & Charred Onion", note: "10-inch", price: 600, days: "Thu Fri Sat Sun", veg: false, pic: "pizza-pepper" },
      { name: "Roasted Garlic Chicken & Jalapeño", note: "10-inch", price: 640, days: "Mon Tue Wed", veg: false, pic: "pizza-garlic" },
      { name: "Seasonal Vegetable Supreme", note: "10-inch", price: 500, days: "Fri Sat Sun", veg: true, pic: "pizza-veg" },
      { name: "Lamb Keema & Cool Mint Labneh", note: "10-inch", price: 710, days: "Fri Sat Sun", veg: false, pic: "pizza-lamb" },
    ] },
    { group: "Chocolates", items: [
      { name: "Bonbon Box", note: "6 pieces", price: 590, days: "daily", pic: "bonbon-box" },
    ] },
    { group: "Hot chocolate", items: [
      { name: "Chocolat Chaud", price: 310, days: "daily", pic: "chocolat-chaud" },
      { name: "Toasted Blonde Hot Chocolate", price: 290, days: "Mon Tue Wed", pic: "blonde-choc" },
      { name: "Hazelnut Praline Hot Chocolate", price: 340, days: "Thu Fri Sat Sun", pic: "hazelnut-choc" },
    ] },
    { group: "Cold drinks", items: [
      { name: "Chocolate Milk", price: 320, days: "Thu Fri Sat Sun", pic: "choc-milk" },
      { name: "Strawberry Milk", price: 300, days: "Sat Sun Mon", pic: "strawberry-milk" },
      { name: "Salted Caramel Milk", price: 220, days: "Mon Tue Wed Thu", pic: "caramel-milk" },
      { name: "Banana Milk", price: 270, days: "Tue Wed Thu", pic: "banana-milk" },
      { name: "Peach Milk", price: 320, days: "Fri Sat Sun Mon", pic: "peach-milk" },
      { name: "Pistachio Milk", price: 450, days: "Fri Sat Sun", pic: "pistachio-milk" },
      { name: "Raspberry Lemonade", price: 320, days: "Thu Fri Sat Sun", pic: "raspberry-lemonade" },
      { name: "Peach Iced Tea", price: 200, days: "Mon Tue Wed Thu", pic: "peach-tea" },
      { name: "Soft Drink", note: "Coke, Diet Coke or Sprite Zero", choose: ["Drink", "Coke", "Diet Coke", "Sprite Zero"], price: 110, days: "daily", pic: "soft-drink" },
    ] },
  ];

  // One theme a day (sheet "5 Day topics"). The pick must be on the menu that day.
  const THEMES = [
    { title: "Slow Monday", pick: "Tiramisu" },
    { title: "Nut Tuesday", pick: "Hazelnut Symphony" },
    { title: "Madras Wednesday", pick: "Mangalorean Chicken Focaccia Sando" },
    { title: "Chocolate Thursday", pick: "Dark Chocolate & Hazelnut Praline Trifle" },
    { title: "Friday Table", pick: "Black Pepper Chicken & Charred Onion" },
    { title: "Illusion Saturday", pick: "Mango Trompe-l'oeil" },
    { title: "Sunday Brunch", pick: "Classic French Toast" },
  ];

  // Menu prices in rupees (GST included) for the product cards. Used until the order system is on;
  // after that the dashboard's prices win. Cards without a line here have no price in the price list yet.
  const PRICES = {
    "fruit-raspberry": 470, "fruit-peanut": 390, "ent-blossom": 380,
    "croissant-suisse": 260, "madeleine-chocolate": 130,
    "fleurs-vanilla": 590, "fleurs-pistachio": 730, "fleurs-chocolate": 660,
    "toast-hazelnut": 490, "toast-strawberry": 450,
    "gelato-bar-hazelnut-pralin": 330, "gelato-bar-malai-saffron-pista": 280, "gelato-bar-vanilla": 230,
    "gelato-bar-dark-chocolate-caramel": 270, "gelato-bar-toasted-white-chocolate-raspberry": 250,
    "bomb-tiramisu": 180, "bomb-cheesecake": 190, "bomb-strawberry": 170,
    "cookie-hazelnut": 300, "cookie-matcha": 170, "cookie-triple": 150,
    "fruit-cocoa": 450, "fruit-pear": 400, "fruit-banana": 420, "fruit-blueberry": 480, "fruit-almond": 420,
    "ent-whitebiscoff": 350,
    "truffle-classic": 90, "truffle-praline": 110,
    "bonbon-caramel": 90, "bonbon-almond": 100, "bonbon-coconut": 90, "bonbon-hazelnut": 100, "bonbon-coffee": 100,
    "slab-garlic": 170, "slab-pepper": 170, "slab-paneer": 160, "slab-veg": 140,
  };
  // Gelato and sorbet come in sizes: Small, Medium, Large, and a Family tub where there is a fourth price.
  // From the "Gelato price list" sheet of SEREN_Final_Menu_Cost_per_Unit.xlsx, 28 Dec 2026. Gelato bars have one size (PRICES).
  const SIZE_NAMES = ["Small", "Medium", "Large", "Family tub"];
  const SIZES = {
    "gelato-classic-coconut": [220, 290, 380],
    "gelato-classic-pistachio": [270, 360, 470, 970],
    "gelato-classic-fior-di-latte": [150, 200, 260],
    "gelato-classic-hazelnut": [260, 340, 440],
    "gelato-classic-dark-chocolate-sugar-free": [190, 250, 330],
    "gelato-classic-vanilla-bean": [230, 310, 400],
    "gelato-classic-sapota-chikoo": [220, 290, 380],
    "gelato-classic-strawberry": [260, 350, 460],
    "gelato-signature-jackfruit": [230, 310, 400],
    "gelato-signature-lotus-biscoff": [260, 340, 440],
    "gelato-signature-banoffee-pecan": [250, 330, 430],
    "gelato-signature-honey-caramelised-peach": [220, 290, 380],
    "gelato-signature-salted-caramel-charcoal": [170, 230, 300],
    "gelato-signature-mango-cream-cheese": [260, 340, 440, 920],
    "gelato-signature-filter-coffee": [170, 230, 300, 620],
    "gelato-signature-caramelised-pineapple": [200, 270, 350],
    "gelato-signature-toasted-white-chocolate": [240, 320, 420],
    "gelato-signature-strawberry-cheesecake": [200, 270, 350],
    "gelato-signature-malai-saffron-pista": [290, 380, 490],
    "gelato-signature-amarena": [230, 310, 400],
    "gelato-signature-almond-praline": [240, 320, 420],
    "gelato-signature-lychee-raspberry": [230, 300, 390],
    "gelato-signature-fig-candied-almond": [200, 270, 350],
    "gelato-sorbet-mango": [140, 190, 250],
    "gelato-sorbet-peach": [170, 220, 290],
    "gelato-sorbet-strawberry-mint": [170, 230, 300],
    "gelato-sorbet-pineapple": [170, 230, 300],
    "gelato-sorbet-sorbetto-al-cioccolato": [140, 190, 250],
  };
  const LARGE_NOTE = "Large: one or two flavours. With two, the dearer flavour's price applies.";

  // On the menu, but SEREN hasn't set a price yet: shown with "Ask us for the price". Give each one a line in PRICES when it has one.
  const ASK = new Set(["ent-honore", "log-kaapi", "log-chocolat", "cake-marble", "cake-hazelnut", "cake-butter"]);

  const daysOf = (item) => {
    if (item.days === "daily") return DAYS.map(() => true);
    const list = item.days.split(" ");
    const bad = list.find((d) => !DAYS.includes(d));
    if (bad !== undefined) throw new Error(`${item.name}: "${bad}" is not a day (use ${DAYS.join(" ")})`);
    return DAYS.map((d) => list.includes(d));
  };
  const plan = GROUPS.map((g) => ({ group: g.group, items: g.items.map((it) => ({ ...it, price: SIZES[it.id] ? SIZES[it.id][0] : it.price, oid: it.id || `day-${it.pic}`, on: daysOf(it) })) }));
  const all = plan.flatMap((g) => g.items.map((it) => ({ ...it, group: g.group })));
  const byId = new Map(all.filter((it) => it.id).map((it) => [it.id, it]));

  // India has one time zone, 5:30 ahead of UTC, with no clock changes.
  const IST = 330 * 60000;
  const DAY = 86400000;
  /** 0 = Monday … 6 = Sunday, in India, whatever the phone's own time zone is. */
  const dayIndex = (now = Date.now()) => (new Date(Number(now) + IST).getUTCDay() + 6) % 7;
  const msToMidnight = (now = Date.now()) => DAY - ((Number(now) + IST) % DAY);

  // "new" = wasn't on yesterday, "last" = won't be on tomorrow, "" = in between or every day
  const stage = (it, day) => (!it.on[(day + 6) % 7] ? "new" : !it.on[(day + 1) % 7] ? "last" : "");
  const menuFor = (day) => plan
    .map((g) => ({ group: g.group, items: g.items.filter((it) => it.on[day]).map((it) => ({ ...it, stage: stage(it, day) })) }))
    .filter((g) => g.items.length);

  /** For a product card: { today } or { next: day index }, or null when the product isn't in this week's plan. */
  function when(id, day) {
    const it = byId.get(id);
    if (!it) return null;
    if (it.on[day]) return { today: true };
    for (let n = 1; n < 7; n++) if (it.on[(day + n) % 7]) return { today: false, next: (day + n) % 7 };
    return null;
  }
  const priceOf = (id) => (byId.has(id) ? byId.get(id).price : Object.hasOwn(SIZES, id) ? SIZES[id][0] : Object.hasOwn(PRICES, id) ? PRICES[id] : null);
  const onMenu = (id) => priceOf(id) !== null || ASK.has(id);
  const askPrice = (id) => ASK.has(id) && priceOf(id) === null;
  // the lists without cards (menu.js "kitchen") go by name
  const kitchenPrice = (name) => (all.find((it) => it.name === name) || { price: null }).price;

  /** The choice of size as the order system keeps it: the smallest size is the product's price, the others add to it (in paise). */
  function sizeGroup(id) {
    if (!Object.hasOwn(SIZES, id)) return null;
    const list = SIZES[id];
    return { id: "size", name: "Size", pick: "one", required: true, choices: list.map((r, n) => ({ id: slug(SIZE_NAMES[n]), name: SIZE_NAMES[n], price: (r - list[0]) * 100 })) };
  }
  /** Each size with its price in rupees, or null for things with one size. The dashboard's prices win once the order system is on. */
  function sizesOf(id, shop) {
    const own = sizeGroup(id);
    if (!own) return null;
    const sold = shop && shop.prices && shop.prices[id];
    const product = shop && (shop.products || []).find((p) => p.id === id);
    const group = (product && (product.options || []).find((g) => g.id === "size")) || own;
    const first = sold ? sold.price : SIZES[id][0] * 100;
    return group.choices.map((c) => ({ name: c.name, price: (first + c.price) / 100 }));
  }

  /* What the order system must know besides the product cards (src/catalog.js): the items that have no card, every
     price and the days. backend/tools/export-catalog.mjs reads it, so the phone menu, the counter and the server agree. */
  const SECTIONS = { "Savoury": "savoury", "Pizza": "pizza", "Chocolates": "chocolates", "Hot chocolate": "hot", "Cold drinks": "cold" };
  const slug = (v) => v.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function orderData() {
    const extra = all.filter((it) => !it.id).map((it) => ({ id: it.oid, name: it.name, category: SECTIONS[it.group], img: it.pic || null, veg: it.veg === undefined ? null : it.veg,
      ...(it.choose ? { options: [{ id: slug(it.choose[0]), name: it.choose[0], pick: "one", required: true, choices: it.choose.slice(1).map((n) => ({ id: slug(n), name: n, price: 0 })) }] } : {}) }));
    const prices = { ...PRICES };
    Object.keys(SIZES).forEach((id) => { prices[id] = SIZES[id][0]; });
    all.forEach((it) => { prices[it.oid] = it.price; });
    const units = Object.fromEntries(all.filter((it) => it.note && !it.choose).map((it) => [it.oid, it.note]));
    return { items: extra, options: Object.fromEntries(Object.keys(SIZES).map((id) => [id, [sizeGroup(id)]])), prices, units, names: Object.fromEntries(all.map((it) => [it.oid, it.name])), days: Object.fromEntries(all.map((it) => [it.oid, it.on])),
      categories: { savoury: "Savoury", pizza: "Pizza", hot: "Hot chocolate", cold: "Cold drinks" } };
  }

  root.SEREN_DAILY = { orderData, DAYS, DAY_NAMES, THEMES, PRICES, SIZES, LARGE_NOTE, sizeGroup, sizesOf, items: all, dayIndex, msToMidnight, menuFor, when, priceOf, onMenu, askPrice, kitchenPrice };
})(typeof window !== "undefined" ? window : globalThis);
