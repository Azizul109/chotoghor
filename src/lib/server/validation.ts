import { z } from "zod";
import { districts, normalizePhone } from "@/lib/delivery";

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladeshi mobile number").optional().or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(100),
});

const nullableText = (max: number) => z.string().trim().max(max).transform((v) => v || null).nullable().optional();

export const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes").max(120).optional().or(z.literal("")),
  shortDescription: nullableText(300),
  description: nullableText(5000),
  categoryId: z.string().uuid().nullable().optional(),
  price: z.number().int().min(0).max(10_000_000),
  compareAtPrice: z.number().int().min(0).max(10_000_000).nullable().optional(),
  sku: nullableText(60),
  stock: z.number().int().min(0).max(1_000_000),
  images: z.array(z.string().url().max(500)).max(8).default([]),
  tags: z.array(z.string().trim().min(1).max(30)).max(15).default([]),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  seoTitle: nullableText(120),
  seoDescription: nullableText(300),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).optional().or(z.literal("")),
  description: nullableText(300),
  imageUrl: nullableText(500),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});

export function firstIssue(err: z.ZodError) {
  const i = err.issues[0];
  return `${i.path.join(".") || "input"}: ${i.message}`;
}

export const orderSchema = z.object({
  items: z
    .array(z.object({ productId: z.string().uuid(), quantity: z.number().int().min(1).max(20) }))
    .min(1, "Your cart is empty")
    .max(30)
    .transform((items) => {
      const m = new Map<string, number>();
      for (const i of items) m.set(i.productId, Math.min(20, (m.get(i.productId) ?? 0) + i.quantity));
      return [...m].map(([productId, quantity]) => ({ productId, quantity }));
    }),
  customerName: z.string().trim().min(2, "Enter your name").max(80),
  phone: z.string().trim().transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) ctx.addIssue({ code: "custom", message: "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)" });
    return n ?? "";
  }),
  email: z.string().trim().toLowerCase().email().max(200).optional().or(z.literal("")).transform((v) => v || null),
  address: z.string().trim().min(8, "Enter your full address").max(300),
  district: z.enum(districts),
  note: z.string().trim().max(300).optional().or(z.literal("")).transform((v) => v || null),
  paymentMethod: z.enum(["cod", "sslcommerz"]).default("cod"),
});

export const deliverySettingsSchema = z.object({
  insideDhaka: z.number().int().min(0).max(5000),
  outsideDhaka: z.number().int().min(0).max(5000),
  freeOver: z.number().int().min(0).max(10_000_000).nullable(),
});
