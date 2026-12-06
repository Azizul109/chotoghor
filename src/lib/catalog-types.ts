export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  categorySlug: string | null;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  image: string | null;
  isFeatured: boolean;
  tags: string[];
  createdAt: string;
  ratingAvg?: number; // approved reviews only; absent when none
  ratingCount?: number;
};

export type CatalogCategory = { slug: string; name: string; description: string | null; imageUrl: string | null };

export type CatalogSnapshot = {
  generatedAt: string;
  store?: { ordersPaused: boolean; message: string };
  delivery: { insideDhaka: number; outsideDhaka: number; freeOver: number | null };
  categories: CatalogCategory[];
  products: CatalogProduct[];
};
