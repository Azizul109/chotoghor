// Usage: npm run admin:create -- you@example.com "Your Name"
// The password is read from the ADMIN_PASSWORD env var or typed at a hidden prompt,
// so it never ends up in shell history or chat.
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { createInterface } from "node:readline";
import { getDb, schema } from "../src/db/index.ts";

const [email, ...nameParts] = process.argv.slice(2);
if (!email) {
  console.error('Usage: npm run admin:create -- you@example.com "Your Name"');
  process.exit(1);
}
const name = nameParts.join(" ") || "Admin";

async function askPassword(): Promise<string> {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  // hide typed characters
  (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = () => {};
  process.stdout.write("Password (min 8 chars): ");
  return new Promise((resolve) => rl.question("", (a) => { rl.close(); process.stdout.write("\n"); resolve(a); }));
}

const password = await askPassword();
if (password.length < 8) { console.error("Password must be at least 8 characters"); process.exit(1); }

const db = getDb();
const passwordHash = await bcrypt.hash(password, 10);
const lower = email.toLowerCase();
const [existing] = await db.select().from(schema.users).where(eq(schema.users.email, lower)).limit(1);
if (existing) {
  await db.update(schema.users).set({ role: "admin", passwordHash, name }).where(eq(schema.users.id, existing.id));
  console.log(`Updated ${lower} -> admin`);
} else {
  await db.insert(schema.users).values({ email: lower, name, passwordHash, role: "admin" });
  console.log(`Created admin ${lower}`);
}
