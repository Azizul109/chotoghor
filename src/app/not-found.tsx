import Link from "next/link";
import { T } from "@/lib/i18n";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold text-brand"><T en="Page not found" bn="পেজটি পাওয়া যায়নি" /></h1>
      <p className="mt-2 text-slate-600"><T en="The page you are looking for does not exist." bn="আপনি যে পেজটি খুঁজছেন সেটি নেই।" /></p>
      <Link href="/shop" className="mt-6 inline-block rounded-full bg-brand px-6 py-3 font-semibold text-white"><T en="Continue shopping" bn="কেনাকাটা চালিয়ে যান" /></Link>
    </div>
  );
}
