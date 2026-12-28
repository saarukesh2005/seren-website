/* SEREN menu content: the final menu of 26 Dec 2026 ("MAKE IT REFINED" PDF) plus the four trifles. Nothing else belongs here.
   Prices are not in the book: fill PRICE values (in rupees) when ready, or leave null to hide them. */
window.SEREN_CONFIG = {
  instagram: "seren",          // shown as @seren
  whatsapp: "",                // e.g. "919876543210" (country code, no +). Empty hides the WhatsApp button.
  fssai: "",                   // 14-digit FSSAI licence number, shown in the footer (the dashboard's number wins once ordering is on)
  phone: "",                   // shown as text in the Visit section
  address: "",                 // store address
  hours: "",                   // e.g. "Tue–Sun · 11am–11pm"
  currency: "₹",
  api: "",                     // the order system's web address (Cloudflare Worker). Empty = orders go by WhatsApp / copy.
  websiteOrders: "today",      // how the website's own box (index.html) orders once api is set: "today" = today's items, dine in or takeaway, like the phone menu;
                               // true = the longer checkout with delivery and later days; false = only the phone menu takes orders
  hideUnpriced: true,          // true = cards for products missing from the price list (src/daily.js) stay off the page. Ignored once ordering is on: the dashboard decides then.
  palette: "SEREN Elevated",    // the site's colours: any name from palettes.js
  showPalettePicker: false,    // preview tool; set true to try colours, false for customers
};

window.SEREN_MENU = {
  bomboloni: [
    { id: "bomb-tiramisu", name: "Bombolone al Tiramisù", en: "Tiramisu", desc: "Mascarpone & coffee cream, espresso-Kahlúa soak, ladyfinger crumb.", img: "bomb-tiramisu", notes: ["Mascarpone cream", "Coffee soak"] },
    { id: "bomb-cheesecake", name: "Bombolone alla Cheesecake ai Mirtilli", en: "Blueberry cheesecake", desc: "Cream cheese filling with a bright blueberry compote.", img: "bomb-cheesecake", notes: ["Cream cheese", "Blueberry compote"] },
    { id: "bomb-vanilla", name: "Bombolone alla Vaniglia", en: "Vanilla", desc: "Silky vanilla pastry cream that runs when you bite.", img: "bomb-vanilla", notes: ["Vanilla pastry cream"] },
    { id: "bomb-hazelnut", name: "Bombolone alla Nocciola", en: "Hazelnut", desc: "Roasted hazelnut ganache, rich and nutty.", img: "bomb-hazelnut", notes: ["Hazelnut ganache"] },
    { id: "bomb-strawberry", name: "Bombolone alla Fragola", en: "Strawberry", desc: "Strawberry cream with a ribbon of strawberry compote.", img: "bomb-strawberry", notes: ["Strawberry cream", "Compote"] },
    { id: "bomb-chocolate", name: "Bombolone al Cioccolato", en: "Chocolate", desc: "Glossy dark chocolate ganache, finished with butter.", img: "bomb-chocolate", notes: ["Chocolate ganache"] },
  ],

  cookies: [
    { id: "cookie-biscoff", name: "Biscoff", desc: "Brown-butter dough, Biscoff spread centre, cinnamon.", img: "cookie-biscoff" },
    { id: "cookie-seasalt", name: "Sea Salt Chocochip", desc: "Chopped and whole dark chocolate, flaky salt on top.", img: "cookie-seasalt" },
    { id: "cookie-brownie", name: "Brownie", desc: "70% dark chocolate, crackled top, fudgy middle.", img: "cookie-brownie" },
    { id: "cookie-hazelnut", name: "Hazelnut", desc: "Chocolate dough with a hazelnut spread core.", img: "cookie-hazelnut" },
    { id: "cookie-matcha", name: "Matcha", desc: "Matcha dough, white chocolate chunks and ganache.", img: "cookie-matcha" },
    { id: "cookie-triple", name: "Triple Chocolate", desc: "Charcoal-dark dough with dark, milk and white chocolate.", img: "cookie-triple" },
  ],

  fruit: [
    { id: "fruit-cocoa", name: "Cocoa Pod", desc: "Dark chocolate mousse, hazelnut praline, cocoa sponge.", img: "fruit-cocoa", layers: ["Cocoa shell", "Dark chocolate mousse", "Hazelnut praline"] },
    { id: "fruit-pear", name: "Pear", desc: "Pear mousse, pear filling and pear gel, shaped like a real pear.", img: "fruit-pear", layers: ["Pear shell", "Pear mousse", "Pear filling", "Pear gel"] },
    { id: "fruit-banana", name: "Banana", desc: "Banana mousse with a luscious caramel centre.", img: "fruit-banana", layers: ["Banana shell", "Banana mousse", "Caramel centre"] },
    { id: "fruit-coconut", name: "Tender Coconut", desc: "A tender coconut entremet inspired by Elaneer Payasam.", img: "fruit-coconut", layers: ["White shell", "Coconut mousse", "Tender coconut centre"] },
    { id: "fruit-coffee", name: "Coffee", desc: "Coffee mousse and toasted white chocolate caramel, shaped like a coffee bean.", img: "fruit-coffee", layers: ["Dark chocolate shell", "Coffee mousse", "Toasted white chocolate caramel"] },
    { id: "fruit-mango", name: "Mango", desc: "Mango mousse, mango compote and mango gel.", img: "fruit-mango", layers: ["Mango shell", "Mango mousse", "Mango compote", "Mango gel"] },
    { id: "fruit-blueberry", name: "Blueberry", desc: "Silky blueberry mousse with blueberry compote and blueberry gel.", img: "fruit-blueberry", layers: ["Blue shell", "Blueberry mousse", "Blueberry compote", "Blueberry gel"] },
    { id: "fruit-almond", name: "Almond", desc: "Almond mousse and almond praline.", img: "fruit-almond", layers: ["Almond shell", "Almond mousse", "Almond praline"] },
    { id: "fruit-raspberry", name: "Raspberry Noir", desc: "Dark chocolate and cream cheese mousse with a hidden raspberry gel, coated in red velvet.", img: "fruit-raspberry", layers: ["Red velvet coat", "Chocolate & cream cheese mousse", "Raspberry gel"] },
    { id: "fruit-peanut", name: "Peanut", desc: "Silky peanut praline mousse with a rich, nutty centre.", img: "fruit-peanut", layers: ["Peanut shell", "Peanut praline mousse", "Nutty centre"] },
  ],

  entremets: [
    { id: "ent-hazelnut", name: "Hazelnut Symphony", kicker: "Hazelnut chocolate entremet", img: "ent-hazelnut",
      layers: [["Chocolate mirror glaze", "#3a1c16"], ["Hazelnut mousse", "#b88a5e"], ["Milk chocolate crémeux", "#7a4a2c"], ["Hazelnut praline crunch", "#c69c62"], ["Vanilla sponge", "#e9cf98"]] },
    { id: "ent-whitebiscoff", name: "Toasted White Chocolate", kicker: "White chocolate and spiced Biscoff", img: "ent-whitebiscoff",
      layers: [["White chocolate glaze", "#efe2c8"], ["White chocolate mousse", "#f8eed9"], ["Biscoff ganache", "#bd7634"], ["Biscoff crunch", "#a5652e"], ["Vanilla sponge", "#e9cf98"]] },
    { id: "ent-honore", name: "Honoré", kicker: "Handcrafted over 48 hours", img: "ent-honore",
      layers: [["Hand-piped petals", "#f1e9d8"], ["Silky mousse", "#b58672"], ["Soft centre", "#d3a05c"], ["Nutty crunch", "#7d5430"]] },
  ],

  pastry: [
    { id: "choux-almond", name: "Almond Praline Choux", desc: "Charcoal craquelin, almond praline heart, vanilla cream.", img: "choux-almond" },
    { id: "choux-matcha", name: "Matcha Choux", desc: "Matcha craquelin, matcha cream, white chocolate ganache.", img: "choux-matcha" },
    { id: "croissant-butter", name: "Butter Croissant", desc: "Flaky, buttery layers, baked golden.", img: "croissant-butter" },
    { id: "croissant-almond", name: "Almond Croissant", desc: "Topped with flaked almonds and a dusting of sugar.", img: "croissant-almond" },
    { id: "croissant-chocolat", name: "Pain au Chocolat", desc: "Crisp laminated dough wrapped around dark chocolate.", img: "croissant-chocolat" },
    { id: "croissant-suisse", name: "Chocolate Pain Suisse", desc: "Dark chocolate laminated pastry, filled and folded.", img: "croissant-suisse" },
    { id: "fleurs-vanilla", name: "Vanilla Les Fleurs", desc: "A signature tart, piped petal by petal in vanilla.", img: "fleurs-vanilla" },
    { id: "fleurs-pistachio", name: "Pistachio Les Fleurs", desc: "A signature tart, piped petal by petal in pistachio.", img: "fleurs-pistachio" },
    { id: "fleurs-chocolate", name: "Chocolate Hazelnut Les Fleurs", desc: "A signature tart, piped petal by petal in chocolate hazelnut.", img: "fleurs-chocolate" },
    { id: "ent-tiramisu", name: "Tiramisu Petit Gâteau", desc: "Coffee-soaked layers and silky mascarpone cream under a leopard-print cocoa finish.", img: "ent-tiramisu" },
    { id: "ent-blossom", name: "Strawberry Blossom", desc: "Strawberries layered with velvety cream and subtle fruity notes.", img: "ent-blossom" },
    { id: "log-kaapi", name: "Kaapi Noisette", desc: "A petit gâteau log of coffee and hazelnut.", img: "log-kaapi" },
    { id: "log-chocolat", name: "Le Chocolat Profond", desc: "A deep chocolate petit gâteau log, finished with gold leaf.", img: "log-chocolat" },
    { id: "cake-marble", name: "Vanilla & Chocolate Marble Cake", desc: "Tender swirled sponge soaked in Madagascan vanilla syrup.", img: "cake-marble" },
    { id: "cake-hazelnut", name: "Hazelnut Cake", desc: "Moist hazelnut cake with milk chocolate frosting and hazelnut pieces.", img: "cake-hazelnut" },
    { id: "cake-butter", name: "Butter Cake", desc: "Golden, buttery and soft, with a melt-in-the-mouth finish.", img: "cake-butter" },
    { id: "trifle-hazelnut", name: "Dark Chocolate & Hazelnut Praline Trifle", desc: "Chocolate sponge, hazelnut praline cream and crisp feuilletine under a dark chocolate cream.", img: "trifle-hazelnut" },
    { id: "trifle-caramel", name: "Salted Caramel Trifle", desc: "Brown butter sponge, dark salted caramel and mascarpone cream over a crunchy cashew praline.", img: "trifle-caramel" },
    { id: "trifle-white", name: "Toasted White Chocolate & Sea Salt Trifle", desc: "Brown butter sponge and toasted white chocolate cream with salted caramel and a buttery crumble.", img: "trifle-white" },
    { id: "trifle-cookies", name: "Cookies & Cream Trifle", desc: "Dark chocolate brownie, vanilla mascarpone cream and chocolate cookie crumble.", img: "trifle-cookies" },
    { id: "madeleine-doree", name: "Madeleine Dorée", desc: "A golden shell-shaped cake with a soft centre.", img: "madeleine-doree" },
    { id: "madeleine-pistachio", name: "Pistachio Madeleine", desc: "A shell-shaped cake with a pistachio centre.", img: "madeleine-pistachio" },
    { id: "madeleine-chocolate", name: "Dark Chocolate Madeleine", desc: "A dark chocolate shell cake with a chocolate centre.", img: "madeleine-chocolate" },
    { id: "toast-classic", name: "Classic French Toast", desc: "Brioche soaked in crème anglaise, caramelised, with warm strawberry compote and strawberry gelato.", img: "toast-classic" },
    { id: "toast-hazelnut", name: "Hazelnut French Toast", desc: "Deeply caramelised brioche with silky hazelnut praline and roasted hazelnut gelato.", img: "toast-hazelnut" },
    { id: "toast-strawberry", name: "Strawberry & Mascarpone French Toast", desc: "Caramelised brioche with warm strawberry compote, strawberry gelato and mascarpone.", img: "toast-strawberry" },
  ],

  gelato: {
    signature: [
      ["Salted Caramel & Charcoal", "#2a2422", "#c98a3e", "gelato-salted-caramel"], ["Mango & Cream Cheese", "#f2b33d", "#fff2d6", "gelato-mango-cream-cheese"],
      ["Filter Coffee", "#7b5236", "#e8d2b6", "gelato-filter-coffee"], ["Caramelised Pineapple", "#f0c24b", "#c97b2a", "gelato-pineapple"],
      ["Lotus Biscoff", "#c88a4e", "#f3e1c6", "gelato-lotus-biscoff"],
      ["Honey Caramelised Peach", "#f4a675", "#e8b24a", "gelato-peach"],
      ["Banoffee Pecan", "#d9b26f", "#8a5a2c", "gelato-banoffee-pecan"], ["Toasted White Chocolate", "#e3bf95", "#fff2dc", "gelato-toasted-white"],
      ["Strawberry Cheesecake", "#f0a9a8", "#c43a4a", "gelato-strawberry-cheesecake"], ["Malai Saffron Pista", "#ecdc9a", "#7f9a4a", "gelato-malai-saffron"],
      ["Amarena", "#b03a5a", "#4a1226", "gelato-amarena"], ["Almond Praline", "#c08a55", "#7a4a26", "gelato-almond-praline"],
      ["Jackfruit", "#f2c94c", "#e59a2c", "gelato-jackfruit"], ["Lychee Raspberry", "#f3dfe2", "#a3203f", "gelato-lychee-raspberry"], ["Fig & Candied Almond", "#d9b79c", "#5a3226", "gelato-fig-almond"],
    ],
    classic: [
      ["Coconut", "#f6f1e7", "#d9cbb3", "gelato-coconut"], ["Pistachio", "#a9c46c", "#e9efd0", "gelato-pistachio"], ["Fior di Latte", "#fbf7ee", "#eae0cc", "gelato-fior-di-latte"],
      ["Hazelnut", "#b88a5e", "#e9d3b7", "gelato-hazelnut"], ["Vanilla Bean", "#f5e7c4", "#3b2a1e", "gelato-vanilla-bean"],
      ["Sapota (Chikoo)", "#a8774f", "#e2c4a1", "gelato-chikoo"], ["Strawberry", "#f08aa0", "#c4264a", "gelato-strawberry"],
      ["Dark Chocolate", "#33201b", "#5d3a2c", "gelato-dark-chocolate"],
    ],
    sorbet: [
      ["Mango", "#f7a928", "#ffd36b", "gelato-sorbet-mango"], ["Peach", "#f7b089", "#f4885c", "gelato-sorbet-peach"], ["Strawberry Mint", "#e8475f", "#7cc48a", "gelato-sorbet-strawberry-mint"],
      ["Pineapple", "#f5d547", "#a7c957", "gelato-sorbet-pineapple"],
      ["Sorbetto al Cioccolato", "#33201b", "#5d3a2c", "gelato-sorbet-cioccolato"],
    ],
    bar: [
      ["Hazelnut Praliné", "#7a4630", "#d9a566", "bar-hazelnut"], ["Malai Saffron Pista", "#ecdfae", "#7f9a4a", "bar-malai"], ["Vanilla", "#8a5038", "#f5e7c4", "bar-vanilla"],
      ["Dark Chocolate × Caramel", "#3b211a", "#c98a3e", "bar-dark-caramel"], ["Toasted White Chocolate × Raspberry", "#d9a566", "#a3203f", "bar-white-raspberry"],
    ],
  },

  chocolates: {
    truffles: [
      { id: "truffle-classic", name: "Traditional Chocolate Truffle", desc: "Silky ganache, cocoa-dusted, flaky salt.", img: "truffle-classic" },
      { id: "truffle-praline", name: "Praline Feuilletine Truffle", desc: "Nut praline with crisp feuilletine.", img: "truffle-praline" },
    ],
    bonbons: [
      { id: "bonbon-caramel", name: "Sea Salt Caramel", desc: "Fleur de sel caramel in a dark shell.", img: "bonbon-caramel" },
      { id: "bonbon-almond", name: "Roasted Almond Praline", desc: "Roasted almond praline, amber shell.", img: "bonbon-almond" },
      { id: "bonbon-coconut", name: "Coconut", desc: "Toasted coconut ganache, white shell.", img: "bonbon-coconut" },
      { id: "bonbon-hazelnut", name: "Hazelnut Praline", desc: "Hazelnut praline over 811 ganache.", img: "bonbon-hazelnut" },
      { id: "bonbon-coffee", name: "Coffee Espresso", desc: "A liquid espresso centre. Bite carefully.", img: "bonbon-coffee" },
    ],
  },

  focaccia: [
    { id: "sando-chicken", name: "Mangalorean Chicken Focaccia Sando", desc: "Mangalorean-spiced chicken, creamy sauce and fresh greens in soft golden focaccia.", img: "sando-chicken", veg: false, sando: true },
    { id: "sando-mushroom", name: "Truffle-Mushroom Philly Focaccia Sando", desc: "Shaved mushrooms, capsicum and onions with our cheese dip and pickled jalapeños.", img: "sando-mushroom", sando: true },
    { id: "slab-garlic", name: "Roasted Garlic Chicken & Jalapeño", desc: "Garlic-butter chicken, triple cheese, jalapeños, Tabasco honey.", img: "slab-garlic", veg: false },
    { id: "slab-pepper", name: "Black Pepper Chicken & Charred Onion", desc: "Cracked pepper chicken, charred onion, garlic cream, curry leaf oil.", img: "slab-pepper", veg: false },
    { id: "slab-paneer", name: "Charred Peri Peri Paneer & Onion Jam", desc: "Charred paneer, onion jam, mint labneh, smoked paprika oil.", img: "slab-paneer", veg: true },
    { id: "slab-veg", name: "Seasonal Vegetable Supreme", desc: "Seasonal vegetables, mozzarella, herb-infused olive oil.", img: "slab-veg", veg: true },
  ],

  // Everything without a product card, listed by name. Names, prices and days come from src/daily.js, so they must match it.
  kitchen: [
    { group: "Starters", items: [
      { name: "Mushroom Arancini, Aioli", veg: false, img: "arancini" },
      { name: "French Onion Mousse & Potato Chips", img: "onion-mousse", thumb: "onion-dip" },
    ]},
    { group: "Whole focaccia slabs", items: [
      { name: "Margherita", veg: true, thumb: "pizza-margherita" },
      { name: "Peri Peri Paneer & Onion Jam", veg: true, thumb: "pizza-paneer" },
      { name: "Seasonal Vegetable Supreme", veg: true, thumb: "pizza-veg" },
      { name: "Roasted Garlic Chicken & Jalapeño", veg: false, thumb: "pizza-garlic" },
      { name: "Black Pepper Chicken & Charred Onion", veg: false, thumb: "pizza-pepper" },
      { name: "Lamb Keema & Cool Mint Labneh", veg: false, thumb: "pizza-lamb" },
    ]},
    { group: "Milks & refreshers", items: [
      { name: "Chocolate Milk", thumb: "choc-milk" },
      { name: "Banana Milk", thumb: "banana-milk" },
      { name: "Strawberry Milk", thumb: "strawberry-milk" },
      { name: "Peach Milk", thumb: "peach-milk" },
      { name: "Pistachio Milk", thumb: "pistachio-milk" },
      { name: "Salted Caramel Milk", thumb: "caramel-milk" },
      { name: "Raspberry Lemonade", thumb: "raspberry-lemonade" },
      { name: "Peach Iced Tea", thumb: "peach-tea" },
      { name: "Soft Drink", thumb: "soft-drink" },
    ]},
    { group: "Hot chocolate", items: [
      { name: "Chocolat Chaud", thumb: "chocolat-chaud" },
      { name: "Toasted Blonde Hot Chocolate", thumb: "blonde-choc" },
      { name: "Hazelnut Praline Hot Chocolate", thumb: "hazelnut-choc" },
    ]},
  ],
};

/* Nuts, egg and fish that a dish's name and description don't mention, from SEREN's own recipe cards (28 Dec 2026).
   Shown as "Contains …" on the cards, in the menu lists and when choosing a size. If a recipe changes, change it here too.
   "nuts" = which nut is still to be settled (the truffle and the chocolate madeleine: almond or hazelnut), or several kinds. */
window.SEREN_CONTAINS = {
  "gelato-signature-lychee-raspberry": "pistachio", "gelato-classic-sapota-chikoo": "cashew", "gelato-signature-jackfruit": "cashew",
  "gelato-signature-salted-caramel-charcoal": "peanut",
  "fruit-mango": "cashew", "fruit-pear": "almond", "fruit-blueberry": "almond", "fruit-banana": "hazelnut", "fruit-coffee": "hazelnut", "fruit-raspberry": "hazelnut",
  "ent-tiramisu": "almond", "madeleine-doree": "almond", "madeleine-chocolate": "nuts",
  "fleurs-vanilla": "almond", "fleurs-pistachio": "pistachio and almond", "fleurs-chocolate": "hazelnut and almond",
  "trifle-white": "almond", "truffle-praline": "nuts", "day-bonbon-box": "nuts",
  "sando-chicken": "cashew", "day-arancini": "egg, milk and wheat", "day-pizza-lamb": "egg and fish",
};

/* The desserts that can be looked into: picture -> its cut-open picture (img/<name>.webp), used by inside.js.
   Only cross-sections from SEREN's own PDFs belong here: the owner does not want drawn ones (27 Dec). */
window.SEREN_CUTS = { "ent-honore": "ent-honore-cut", "choux-almond": "choux-almond-x", "choux-matcha": "choux-matcha-x" };
