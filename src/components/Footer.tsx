import Link from "next/link";
import { site } from "@/config/site";
import { ContactLines } from "./ContactLines";
import { T } from "@/lib/i18n";
import { Logo } from "./Logo";

const col = "mt-2 space-y-1";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-soft print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo size={40} />
          <p className="mt-2 max-w-xs"><T en={`${site.tagline}.`} bn={`${site.taglineBn}।`} /></p>
          <div className="mt-4 text-slate-700 [&_a]:font-medium [&_a]:text-accent [&_a:hover]:underline"><ContactLines /></div>
        </div>
        <div>
          <p className="font-semibold text-slate-800"><T en="Shop" bn="শপ" /></p>
          <ul className={col}>
            <li><Link href="/shop" className="hover:text-brand"><T en="All products" bn="সব পণ্য" /></Link></li>
            <li><Link href="/category/baby-footwear" className="hover:text-brand"><T en="Baby Footwear" bn="বেবি ফুটওয়্যার" /></Link></li>
            <li><Link href="/category/baby-clothing" className="hover:text-brand"><T en="Baby Clothing" bn="বেবি ক্লোদিং" /></Link></li>
            <li><Link href="/category/baby-gear" className="hover:text-brand"><T en="Baby Gear" bn="বেবি গিয়ার" /></Link></li>
            <li><Link href="/category/home-decor" className="hover:text-brand"><T en="Home Decor" bn="হোম ডেকর" /></Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-slate-800"><T en="Help" bn="সহায়তা" /></p>
          <ul className={col}>
            <li><Link href="/order" className="hover:text-brand"><T en="Track order" bn="অর্ডার ট্র্যাক করুন" /></Link></li>
            <li><Link href="/shipping" className="hover:text-brand"><T en="Shipping &amp; delivery" bn="শিপিং ও ডেলিভারি" /></Link></li>
            <li><Link href="/returns" className="hover:text-brand"><T en="Returns &amp; refunds" bn="রিটার্ন ও রিফান্ড" /></Link></li>
            <li><Link href="/payment-methods" className="hover:text-brand"><T en="Payment methods" bn="পেমেন্ট পদ্ধতি" /></Link></li>
            <li><Link href="/contact" className="hover:text-brand"><T en="Contact us" bn="যোগাযোগ করুন" /></Link></li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-slate-800"><T en="Company" bn="কোম্পানি" /></p>
          <ul className={col}>
            <li><Link href="/about" className="hover:text-brand"><T en="About us" bn="আমাদের সম্পর্কে" /></Link></li>
            <li><Link href="/terms" className="hover:text-brand"><T en="Terms &amp; conditions" bn="শর্তাবলী" /></Link></li>
            <li><Link href="/privacy" className="hover:text-brand"><T en="Privacy policy" bn="গোপনীয়তা নীতি" /></Link></li>
            <li><Link href="/account" className="hover:text-brand"><T en="My account" bn="আমার অ্যাকাউন্ট" /></Link></li>
          </ul>
          <p className="mt-4 font-semibold text-slate-800"><T en="We accept" bn="আমরা গ্রহণ করি" /></p>
          <p className="mt-1"><T en="Cash on delivery. Card and mobile banking coming soon." bn="ক্যাশ অন ডেলিভারি। কার্ড ও মোবাইল ব্যাংকিং শীঘ্রই আসছে।" /></p>
        </div>
      </div>
      <p className="border-t border-slate-200 py-4 text-center text-xs text-slate-500"><T en={<>&copy; {new Date().getFullYear()} {site.name}. All rights reserved.</>} bn={<>&copy; {String(new Date().getFullYear()).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)])} {site.name}। সর্বস্বত্ব সংরক্ষিত।</>} /></p>
    </footer>
  );
}
