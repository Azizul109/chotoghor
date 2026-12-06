// Sample data so the storefront has something to show. Safe to re-run (upserts by slug).
// Prices/stock are placeholders - replace through the admin panel later.
import { eq } from "drizzle-orm";
import { getDb, schema } from "../src/db/index.ts";

const db = getDb();
const { categories, products } = schema;

const cats = [
  { slug: "home-decor", name: "Home Decor", description: "Wall art, lighting, plants and accessories for every room.", sortOrder: 1 },
  { slug: "kitchen-storage", name: "Kitchen & Storage", description: "Organisers and everyday kitchen helpers.", sortOrder: 2 },
  { slug: "lifestyle", name: "Lifestyle", description: "Everyday gadgets, bags and gifts.", sortOrder: 3 },
  { slug: "baby-kids", name: "Baby & Kids", description: "Feeding, bath, toys and care for little ones.", sortOrder: 4 },
];

type P = [slug: string, name: string, cat: string, price: number, compare: number | null, stock: number, featured: boolean, short: string, tags: string[]];
const items: P[] = [
  ["led-fairy-string-lights-10m", "LED Fairy String Lights (10m)", "home-decor", 450, 650, 120, true, "Warm white lights for rooms, balconies and festivals.", ["lights", "eid", "decor"]],
  ["artificial-hanging-plant-set", "Artificial Hanging Plant Set", "home-decor", 590, 790, 60, true, "Low-maintenance greenery for walls and shelves.", ["plants", "decor"]],
  ["modern-wooden-wall-clock", "Modern Wooden Wall Clock", "home-decor", 1150, 1490, 35, false, "Silent sweep movement, 30cm round.", ["clock", "wall"]],
  ["islamic-calligraphy-wall-frame", "Islamic Calligraphy Wall Frame", "home-decor", 890, null, 48, true, "Framed Arabic calligraphy print for living rooms.", ["islamic", "frame"]],
  ["3d-wall-sticker-pack", "3D Wall Sticker Pack", "home-decor", 380, 520, 90, false, "Peel-and-stick decorative wall stickers.", ["sticker", "wall"]],
  ["velvet-cushion-cover-set-of-4", "Velvet Cushion Cover Set (4 pcs)", "home-decor", 720, 950, 55, false, "Soft velvet covers in coordinated colours.", ["cushion", "soft-furnishing"]],
  ["kitchen-spice-rack-organizer", "Kitchen Spice Rack Organizer", "kitchen-storage", 640, 820, 70, true, "Space-saving rack for jars and bottles.", ["kitchen", "organizer"]],
  ["foldable-storage-box-3pcs", "Foldable Storage Boxes (3 pcs)", "kitchen-storage", 560, null, 80, false, "Fabric boxes that fold flat when not in use.", ["storage"]],
  ["airtight-food-container-set", "Airtight Food Container Set", "kitchen-storage", 980, 1250, 40, false, "Food-grade containers with locking lids.", ["kitchen", "food"]],
  ["rechargeable-neck-fan", "Rechargeable Neck Fan", "lifestyle", 1290, 1690, 45, true, "Hands-free cooling, USB rechargeable.", ["fan", "summer"]],
  ["steel-insulated-water-bottle", "Steel Insulated Water Bottle (750ml)", "lifestyle", 850, 1100, 65, false, "Keeps drinks cold or hot for hours.", ["bottle"]],
  ["phone-ring-light-with-tripod", "Phone Ring Light with Tripod", "lifestyle", 1450, 1890, 30, false, "For video calls, reels and product photos.", ["creator", "light"]],
  ["silicone-baby-feeding-set", "Silicone Baby Feeding Set", "baby-kids", 790, 990, 50, true, "Suction plate, bowl, spoon and bib in food-grade silicone.", ["feeding", "baby"]],
  ["baby-bath-toys-set", "Baby Bath Toys Set", "baby-kids", 420, 560, 85, false, "Floating toys for bath time fun.", ["bath", "toys"]],
  ["wooden-educational-blocks", "Wooden Educational Blocks", "baby-kids", 950, 1250, 40, true, "Shapes and colours for early learning.", ["toys", "learning"]],
  ["soft-plush-teddy-bear", "Soft Plush Teddy Bear", "baby-kids", 680, null, 60, false, "Cuddly 35cm teddy, surface washable.", ["toys", "gift"]],
];

for (const c of cats) {
  await db.insert(categories).values(c).onConflictDoUpdate({ target: categories.slug, set: { name: c.name, description: c.description, sortOrder: c.sortOrder } });
}
const catRows = await db.select().from(categories);
const idBySlug = new Map(catRows.map((c) => [c.slug, c.id]));

for (const [slug, name, cat, price, compare, stock, featured, short, tags] of items) {
  const row = {
    slug, name, categoryId: idBySlug.get(cat)!, price, compareAtPrice: compare, stock, isFeatured: featured,
    shortDescription: short,
    description: `${short}\n\nSample product - edit this description from the admin panel.`,
    tags, sku: slug.toUpperCase().slice(0, 24),
  };
  await db.insert(products).values(row).onConflictDoUpdate({ target: products.slug, set: { ...row, updatedAt: new Date() } });
}
const n = await db.select().from(products).where(eq(products.isActive, true));
console.log(`seeded: ${cats.length} categories, ${n.length} products`);
