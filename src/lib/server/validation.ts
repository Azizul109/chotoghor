import { z } from "zod";
import { districts, normalizePhone } from "@/lib/delivery";
import { QUESTION_IDS, normalizeAnswer } from "@/lib/security";

// Product/category images must live in our own storage bucket (blocks hot-linking or tracking pixels).
function storageHost() {
  try { return process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).host : null; } catch { return null; }
}
const ownImage = z.string().url().max(500).refine((u) => {
  const host = storageHost();
  if (!host) return true; // storage not configured (local dev without Supabase)
  try { const x = new URL(u); return x.protocol === "https:" && x.host === host && x.pathname.startsWith("/storage/v1/object/public/"); } catch { return false; }
}, "Images must be uploaded through the admin (own storage only)");

const mobile = z.string().trim().transform((v, ctx) => {
  const n = normalizePhone(v);
  if (!n) ctx.addIssue({ code: "custom", message: "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)" });
  return n ?? "";
});
const answer = z.string().max(60).refine((v) => normalizeAnswer(v).length >= 2, "Answer both security questions");
const questions = { q1: z.enum(QUESTION_IDS), a1: answer, q2: z.enum(QUESTION_IDS), a2: answer };
const different = (d: { q1: string; q2: string }) => d.q1 !== d.q2;
const differentMessage = { message: "Choose two different questions", path: ["q2"] };

export const securitySchema = z.object({ currentPassword: z.string().min(1, "Enter your current password").max(100), phone: mobile, ...questions }).refine(different, differentMessage);

export const forgotSchema = z.object({ email: z.string().trim().toLowerCase().email().max(200), phone: mobile });

export const resetSchema = forgotSchema.extend({
  answers: z.array(z.string().max(60)).length(2),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: mobile,
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
  ...questions,
}).refine(different, differentMessage);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(100),
});

const nullableText = (max: number) => z.string().trim().max(max).transform((v) => v || null).nullable().optional();

export const variantSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1, "Give every option a name").max(60),
  sku: z.string().trim().max(60).transform((v) => v || null).nullable().optional(),
  price: z.number().int().min(0).max(10_000_000).nullable().optional(),
  stock: z.number().int().min(0).max(1_000_000),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes").max(120).optional().or(z.literal("")),
  nameBn: nullableText(160),
  shortDescription: nullableText(300),
  shortDescriptionBn: nullableText(300),
  description: nullableText(5000),
  descriptionBn: nullableText(5000),
  categoryId: z.string().uuid().nullable().optional(),
  price: z.number().int().min(0).max(10_000_000),
  compareAtPrice: z.number().int().min(0).max(10_000_000).nullable().optional(),
  sku: nullableText(60),
  stock: z.number().int().min(0).max(1_000_000),
  variantLabel: nullableText(30),
  variantLabelBn: nullableText(30),
  variants: z.array(variantSchema).max(40).default([]),
  images: z.array(ownImage).max(8).default([]),
  tags: z.array(z.string().trim().min(1).max(30)).max(15).default([]),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  seoTitle: nullableText(120),
  seoDescription: nullableText(300),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80).optional().or(z.literal("")),
  nameBn: nullableText(80),
  description: nullableText(300),
  descriptionBn: nullableText(300),
  imageUrl: z.union([ownImage, z.literal("")]).transform((v) => v || null).nullable().optional(),
  sortOrder: z.number().int().min(0).max(1000).default(0),
  isActive: z.boolean().default(true),
});

export function firstIssue(err: z.ZodError) {
  const i = err.issues[0];
  return `${i.path.join(".") || "input"}: ${i.message}`;
}

export const orderSchema = z.object({
  items: z
    .array(z.object({ productId: z.string().uuid(), variantId: z.string().uuid().nullable().optional(), quantity: z.number().int().min(1).max(20) }))
    .min(1, "Your cart is empty")
    .max(30)
    .transform((items) => {
      const m = new Map<string, { productId: string; variantId: string | null; quantity: number }>();
      for (const i of items) {
        const key = `${i.productId}:${i.variantId ?? ""}`;
        const cur = m.get(key);
        m.set(key, { productId: i.productId, variantId: i.variantId ?? null, quantity: Math.min(20, (cur?.quantity ?? 0) + i.quantity) });
      }
      return [...m.values()];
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
  requestId: z.string().regex(/^[a-f0-9-]{16,64}$/).optional(),
  couponCode: z.string().trim().max(40).optional().or(z.literal("")).transform((v) => (v ? v.toUpperCase().replace(/\s+/g, "") : null)),
});

export const deliverySettingsSchema = z.object({
  insideDhaka: z.number().int().min(0).max(5000),
  outsideDhaka: z.number().int().min(0).max(5000),
  freeOver: z.number().int().min(0).max(10_000_000).nullable(),
});

export const couponSchema = z.object({
  code: z.string().trim().min(3).max(40).regex(/^[A-Za-z0-9_-]+$/, "Use letters, numbers, dashes only").transform((v) => v.toUpperCase()),
  type: z.enum(["percent", "fixed"]),
  value: z.number().int().min(1).max(1_000_000),
  minSubtotal: z.number().int().min(0).max(10_000_000).default(0),
  maxDiscount: z.number().int().min(1).max(10_000_000).nullable().optional(),
  maxUses: z.number().int().min(1).max(1_000_000).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().default(true),
}).refine((c) => c.type !== "percent" || c.value <= 100, { message: "A percent coupon cannot exceed 100", path: ["value"] });

export const reviewSchema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().min(10, "Write at least 10 characters").max(1000),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password").max(100),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(100),
});

export const storeSettingsSchema = z.object({
  ordersPaused: z.boolean(),
  message: z.string().trim().min(3).max(200),
});
