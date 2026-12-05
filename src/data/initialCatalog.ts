import { CODOrder, KarachiAreaOption, Product, ProductCategory } from '../types/store';

export const PRODUCT_CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Vacuum Flasks',
  'Wooden Kitchenware',
  'Stainless Steel Cutlery',
  'Glassware & Tools',
];

export const KARACHI_AREA_OPTIONS: KarachiAreaOption[] = [
  { label: 'North Karachi (Sector 7D / 11A / 11B)', distanceKm: 2.5 },
  { label: 'North Nazimabad (Blocks A–N)', distanceKm: 6 },
  { label: 'Nazimabad & Federal B Area', distanceKm: 9 },
  { label: 'Scheme 33 & Super Highway', distanceKm: 13 },
  { label: 'Gulshan-e-Iqbal & Gulistan-e-Johar', distanceKm: 14 },
  { label: 'PECHS & Bahadurabad', distanceKm: 17 },
  { label: 'Tariq Road & Saddar', distanceKm: 19 },
  { label: 'Malir & Shah Faisal', distanceKm: 23 },
  { label: 'Clifton & DHA (Phases 1–8)', distanceKm: 26 },
  { label: 'Korangi & Landhi', distanceKm: 29 },
  { label: 'All-Pakistan & International Delivery', distanceKm: 45, outsideKarachi: true },
];

export const KARACHI_AREAS = KARACHI_AREA_OPTIONS.map((a) => a.label);

export const OZAAS_WHATSAPP_NUMBER = '923376188887';
export const OZAAS_WHATSAPP_DISPLAY = '+92 337 6188887';

export const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'vf2857-black-gold',
    title: 'Vacuum Thermal Flask – 1.0L Golden Daisy (Obsidian Black)',
    category: 'Vacuum Flasks',
    pricePkr: 3450,
    comparePricePkr: 4100,
    stockStatus: 'In Stock',
    capacityOrSpec: '1.0L · Glass Refill · 24h Hot/Cold',
    featured: true,
    description:
      'Model VF-2857 1.0L vacuum thermal jug with high-grade white glass refill liner and gold-trimmed obsidian body. Keeps chai, kahwa, and hot water piping hot for up to 24 hours.',
    image:
      '/assets/aistudio/VF_2857_1.0_LT_MS_WHITE_REFILL_GOLDEN_FLOWER_BLACK_COLOR_0826bd49.jpeg',
    createdAt: '2026-10-01T09:00:00Z',
  },
  {
    id: 'vf2857-gray-wheat',
    title: 'Vacuum Thermal Flask – 1.0L Golden Wheat (Pearl Gray)',
    category: 'Vacuum Flasks',
    pricePkr: 3450,
    comparePricePkr: 4100,
    stockStatus: 'In Stock',
    capacityOrSpec: '1.0L · Glass Refill · Gold Collar',
    featured: true,
    description:
      'Refined pearl-gray thermal carafe featuring delicate golden wheat artwork, precision pour spout, and double-insulated white glass inner refill.',
    image:
      '/assets/aistudio/VF_2857_1.0_LT_MS_WHITE_REFILL_GOLDEN_FLOWER_GRAY_COLOR_bc3f0344.jpeg',
    createdAt: '2026-10-02T09:00:00Z',
  },
  {
    id: 'vf2857-sage-leaf',
    title: 'Vacuum Thermal Flask – 1.0L Autumn Leaf (Warm Sage)',
    category: 'Vacuum Flasks',
    pricePkr: 3450,
    comparePricePkr: 4100,
    stockStatus: 'In Stock',
    capacityOrSpec: '1.0L · Glass Refill · Leak-Proof Lid',
    featured: true,
    description:
      'Warm sage-beige vacuum flask with botanical maple leaf detail and ergonomic cool-touch handle. Engineered for daily family tea service.',
    image:
      '/assets/aistudio/VF_2857_1.0_LT_MS_WHITE_REFILL_GOLDEN_FLOWER_LIGHT_GREEN_COLOR_dcad3f0a.jpeg',
    createdAt: '2026-10-03T09:00:00Z',
  },
  {
    id: 'vf2857-brown-floral',
    title: 'Vacuum Thermal Flask – 1.0L Royal Rose (Espresso Brown)',
    category: 'Vacuum Flasks',
    pricePkr: 3550,
    comparePricePkr: 4200,
    stockStatus: 'In Stock',
    capacityOrSpec: '1.0L · Glass Refill · Gold Trim',
    description:
      'Deep espresso-brown vacuum carafe accented with golden floral filigree. Designed for living rooms, guest hospitality, and dining tables.',
    image:
      '/assets/aistudio/VF_2857_1.0_LT_MS_WHITE_REFILL_MIX_FLOWER_DARK_BROWN_COLOR_c0e85dd4.jpeg',
    createdAt: '2026-10-04T09:00:00Z',
  },
  {
    id: 'vf2857-gray-lace',
    title: 'Vacuum Thermal Flask – 1.0L Gold Lace (Slate Gray)',
    category: 'Vacuum Flasks',
    pricePkr: 3550,
    comparePricePkr: 4200,
    stockStatus: 'In Stock',
    capacityOrSpec: '1.0L · Glass Refill · 24h Retention',
    description:
      'Contemporary slate-gray vacuum flask finished with intricate gold lace floral motifs and a smooth thumb-press pouring stopper.',
    image:
      '/assets/aistudio/VF_2857_1.0_LT_MS_WHITE_REFILL_MIX_FLOWER_GRAY_COLOR_961e09ed.jpeg',
    createdAt: '2026-10-05T09:00:00Z',
  },
  {
    id: 'vf2857-black-vine',
    title: 'Vacuum Thermal Flask – 1.0L Botanical Vine (Jet Black)',
    category: 'Vacuum Flasks',
    pricePkr: 3550,
    comparePricePkr: 4200,
    stockStatus: 'In Stock',
    capacityOrSpec: '1.0L · Glass Refill · Gloss Black',
    description:
      'Sleek gloss-black thermal carafe adorned with fine metallic botanical vines. Retains heat cleanly without metallic aftertaste.',
    image:
      '/assets/aistudio/VF_2857_1.0_LT_MS_WHITE_REFILL_WHITE_FLOWER_BLACK_COLOR_ee3c9eee.jpeg',
    createdAt: '2026-10-06T09:00:00Z',
  },
  {
    id: 'wood-4pc-palta-tongs',
    title: '4-Piece Natural Wooden Cooking Spoon, Spatula & Tongs Set',
    category: 'Wooden Kitchenware',
    pricePkr: 1450,
    comparePricePkr: 1850,
    stockStatus: 'In Stock',
    capacityOrSpec: '4 Pieces · 14" Seasoned Hardwood',
    featured: true,
    description:
      'Complete 4-piece natural wooden utensil set including deep curry spoon, flat frying palta, slotted turner, and wooden kitchen tongs. Safe for all non-stick cookware.',
    image:
      '/assets/aistudio/PLANE_PALTA__C-PALTA_GHOLI_14__CHAMTA_CARI_PLANE_PALTA_2_14__516c8d8a.jpeg',
    createdAt: '2026-10-07T09:00:00Z',
  },
  {
    id: 'wood-3pc-serving-set',
    title: '3-Piece Handcrafted Wooden Serving & Slotted Spatula Set',
    category: 'Wooden Kitchenware',
    pricePkr: 1150,
    comparePricePkr: 1450,
    stockStatus: 'In Stock',
    capacityOrSpec: '3 Pieces · 14" Natural Wood',
    description:
      'Essential trio of round wooden stirring spoon, solid turner palta, and oil-draining slotted spatula crafted from smooth seasoned wood.',
    image: '/assets/aistudio/PALTA_CARI_PLANE___CUT_PALTA_B_14__e73a144e.jpeg',
    createdAt: '2026-10-08T09:00:00Z',
  },
  {
    id: 'wood-doi-ladle',
    title: 'Heavy-Duty Wooden Deep Curry Ladle (Doi – 16 Inch)',
    category: 'Wooden Kitchenware',
    pricePkr: 550,
    comparePricePkr: 720,
    stockStatus: 'In Stock',
    capacityOrSpec: '16 Inch · Deep Bowl Doi',
    description:
      'Traditional extra-long 16-inch wooden Doi crafted for karahi, nihari, and daily curries. Keeps hands cool away from steam.',
    image: '/assets/aistudio/CARI_SPOON_A_16__6188d459.jpeg',
    createdAt: '2026-10-09T09:00:00Z',
  },
  {
    id: 'wood-slotted-spatula',
    title: 'Non-Stick Safe Wooden Slotted Frying Spatula (16 Inch)',
    category: 'Wooden Kitchenware',
    pricePkr: 490,
    comparePricePkr: 650,
    stockStatus: 'In Stock',
    capacityOrSpec: '16 Inch · Oil Drain Slots',
    description:
      'Precision-slotted wooden frying turner that drains oil effortlessly while flipping parathas, kebabs, and cutlets without scratching non-stick surfaces.',
    image: '/assets/aistudio/CUT_PALTA_SPOON_A_16__1bc7ca02.jpeg',
    createdAt: '2026-10-10T09:00:00Z',
  },
  {
    id: 'wood-belan-rosewood',
    title: 'Polished Rosewood Traditional Rolling Pin (Belan – 16 Inch)',
    category: 'Wooden Kitchenware',
    pricePkr: 780,
    comparePricePkr: 980,
    stockStatus: 'In Stock',
    capacityOrSpec: '16 Inch · Balanced Handles',
    description:
      'Smoothly lathe-turned solid rosewood Belan with contoured grip handles for effortless everyday roti and paratha rolling.',
    image: '/assets/aistudio/BELNA_BROWN_B_16__8a558f66.jpeg',
    createdAt: '2026-10-11T09:00:00Z',
  },
  {
    id: 'wood-daal-ghota',
    title: 'Traditional Wooden Daal Masher / Ghota (16 Inch)',
    category: 'Wooden Kitchenware',
    pricePkr: 520,
    comparePricePkr: 690,
    stockStatus: 'In Stock',
    capacityOrSpec: '16 Inch · Heavy Head',
    description:
      'Classic Pakistani kitchen wooden Daal Ghota with ribbed stirring head and long turned handle for smooth blending of lentils, saag, and lassi.',
    image: '/assets/aistudio/DAAL_GHOTA-A_16__7e1110a3.jpeg',
    createdAt: '2026-10-12T09:00:00Z',
  },
  {
    id: 'wood-6pc-small-spoons',
    title: '6-Piece Handcrafted Wooden Tea & Spice Spoon Set',
    category: 'Wooden Kitchenware',
    pricePkr: 850,
    comparePricePkr: 1100,
    stockStatus: 'In Stock',
    capacityOrSpec: '6 Pieces · Natural Finish',
    description:
      'Smooth hand-sanded miniature wooden spoons ideal for honey, tea leaves, masala jars, and dessert bowls.',
    image: '/assets/aistudio/SMALL_SPOONS_07ab2e74.jpeg',
    createdAt: '2026-10-13T09:00:00Z',
  },
  {
    id: 'cutlery-5pc-luxury-set',
    title: '5-Piece Mirror-Finish Stainless Steel Cutlery & Serving Set',
    category: 'Stainless Steel Cutlery',
    pricePkr: 1950,
    comparePricePkr: 2450,
    stockStatus: 'In Stock',
    capacityOrSpec: '5 Pieces · Heavy-Gauge 18/10',
    featured: true,
    description:
      'Complete dining table selection featuring mirror-polished rice server, deep ladle, table fork, dessert spoon, and teaspoon forged in heavy-gauge stainless steel.',
    image: '/assets/aistudio/Table_Spoon_Set_983724c8.jpg',
    createdAt: '2026-10-14T09:00:00Z',
  },
  {
    id: 'cutlery-table-spoon-6pc',
    title: '6-Piece Mirror-Finish Stainless Steel Table Spoon Set',
    category: 'Stainless Steel Cutlery',
    pricePkr: 1350,
    comparePricePkr: 1700,
    stockStatus: 'In Stock',
    capacityOrSpec: '6 Pieces · Pure Stainless Steel',
    featured: true,
    description:
      'Heavy-gauge mirror-polished stainless steel tablespoons crafted for everyday family meals and formal dining. Rust-proof and dishwasher safe.',
    image: '/assets/aistudio/SERVING_SPOON_PLANE_FISH_6_PCS_37ab4d8a.jpeg',
    createdAt: '2026-10-15T09:00:00Z',
  },
  {
    id: 'cutlery-tea-spoon-6pc',
    title: '6-Piece Stainless Steel Tea & Dessert Spoon Set',
    category: 'Stainless Steel Cutlery',
    pricePkr: 950,
    comparePricePkr: 1200,
    stockStatus: 'In Stock',
    capacityOrSpec: '6 Pieces · Non-Magnetic Steel',
    description:
      'Refined 6-piece tea and dessert spoon set forged from non-magnetic stainless steel with smooth rounded edges and lasting mirror lustre.',
    image: '/assets/aistudio/TEA_SPOON_PLANE_FISH_6_PCS_f2c04a84.jpeg',
    createdAt: '2026-10-16T09:00:00Z',
  },
  {
    id: 'cutlery-dinner-fork-12pc',
    title: '12-Piece Heavy-Gauge Stainless Steel Dinner Fork Set',
    category: 'Stainless Steel Cutlery',
    pricePkr: 1850,
    comparePricePkr: 2300,
    stockStatus: 'In Stock',
    capacityOrSpec: '12 Pieces (1 Dozen) · Mirror Polish',
    description:
      'Full 1-dozen set of solid weighted stainless steel dinner forks with clean tapered tines and lasting commercial-grade shine.',
    image: '/assets/aistudio/TABLE_FORK_PLANE_FISH_1_DZN_24fd62a4.jpeg',
    createdAt: '2026-10-17T09:00:00Z',
  },
  {
    id: 'cutlery-rice-servers',
    title: 'Stainless Steel Wide Rice & Biryani Serving Spoon Set',
    category: 'Stainless Steel Cutlery',
    pricePkr: 1450,
    comparePricePkr: 1800,
    stockStatus: 'In Stock',
    capacityOrSpec: '3 Pieces · Wide Serving Paddle',
    description:
      'Broad flat-bowl stainless steel serving spoons balanced for biryani, pulao, and main-course platters.',
    image: '/assets/aistudio/SERVING_SPOON_PLANE_FISH_RICE_2_eceaffab.jpeg',
    createdAt: '2026-10-18T09:00:00Z',
  },
  {
    id: 'mug-gift-pack-burgundy',
    title: '2-Piece Glazed Ceramic Tea & Coffee Mug Gift Set (Burgundy)',
    category: 'Glassware & Tools',
    pricePkr: 1650,
    comparePricePkr: 2100,
    stockStatus: 'In Stock',
    capacityOrSpec: '2 × 300 ml · Gift Pack',
    featured: true,
    description:
      'Deep burgundy glazed stoneware tea and coffee mugs with comfortable curved handles and matte charcoal base. Packaged ready for gifting.',
    image: '/assets/aistudio/TEA_MUG___GIFT_PACK_604de1cc.png',
    createdAt: '2026-10-19T09:00:00Z',
  },
  {
    id: 'cookware-tawa-12inch',
    title: 'Non-Stick Heavy-Base Roti Tawa / Frying Pan (12 Inch)',
    category: 'Glassware & Tools',
    pricePkr: 2250,
    comparePricePkr: 2750,
    stockStatus: 'In Stock',
    capacityOrSpec: '12 Inch · Heat-Resistant Handle',
    description:
      'Heavy-gauge non-stick 12-inch tawa pan with ergonomic cool-grip Bakelite handle for even heat distribution across parathas, rotis, and searing.',
    image: '/assets/aistudio/SAUCE_PAN_HP_12_INCH_fe123353.jpeg',
    createdAt: '2026-10-20T09:00:00Z',
  },
  {
    id: 'wood-lemon-juicer',
    title: 'Handcrafted Wooden Lemon & Citrus Press Juicer',
    category: 'Wooden Kitchenware',
    pricePkr: 620,
    comparePricePkr: 790,
    stockStatus: 'In Stock',
    capacityOrSpec: 'Solid Hardwood · Manual Press',
    description:
      'Compact solid-wood manual citrus squeezer built to extract maximum fresh lemon or lime juice directly over salads and grills.',
    image: '/assets/aistudio/LEMON_JUICER_A_173fb18a.jpeg',
    createdAt: '2026-10-21T09:00:00Z',
  },
];

export const INITIAL_ORDERS: CODOrder[] = [
  {
    id: 'OZ-2041',
    customerName: 'Ayesha Siddiqui',
    mobileNumber: '0321-2489102',
    karachiArea: 'Lahore, Punjab (All-Pakistan COD)',
    distanceKm: 1200,
    streetAddress: 'House 42-B, Street 11, Gulberg III, Lahore',
    items: [
      {
        productId: 'vf2857-black-gold',
        title: 'Vacuum Thermal Flask – 1.0L Golden Daisy (Obsidian Black)',
        pricePkr: 3450,
        quantity: 1,
        image:
          '/assets/aistudio/VF_2857_1.0_LT_MS_WHITE_REFILL_GOLDEN_FLOWER_BLACK_COLOR_0826bd49.jpeg',
      },
      {
        productId: 'wood-4pc-palta-tongs',
        title: '4-Piece Natural Wooden Cooking Spoon, Spatula & Tongs Set',
        pricePkr: 1450,
        quantity: 1,
        image:
          '/assets/aistudio/PLANE_PALTA__C-PALTA_GHOLI_14__CHAMTA_CARI_PLANE_PALTA_2_14__516c8d8a.jpeg',
      },
    ],
    subtotalPkr: 4900,
    deliveryFeePkr: 550,
    totalPkr: 5450,
    status: 'Pending',
    createdAt: '2026-12-02T14:20:00Z',
  },
  {
    id: 'OZ-2040',
    customerName: 'Bilal Ahmed Khan',
    mobileNumber: '0300-8291044',
    karachiArea: 'North Nazimabad (Blocks A–N)',
    distanceKm: 6,
    streetAddress: 'Flat 304, Emerald Residency, Shahrah-e-Sher Shah Suri',
    items: [
      {
        productId: 'cutlery-table-spoon-6pc',
        title: '6-Piece Mirror-Finish Stainless Steel Table Spoon Set',
        pricePkr: 1350,
        quantity: 2,
        image: '/assets/aistudio/SERVING_SPOON_PLANE_FISH_6_PCS_37ab4d8a.jpeg',
      },
    ],
    subtotalPkr: 2700,
    deliveryFeePkr: 160,
    totalPkr: 2860,
    status: 'Delivered',
    createdAt: '2026-12-01T11:10:00Z',
  },
];
