import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/PolicyPage";
import { site } from "@/config/site";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "About us", description: `About ${site.name}`, alternates: { canonical: "/about" } };

export default function About() {
  return (
    <PolicyPage title="About us" titleBn="আমাদের সম্পর্কে">
      <T
        en={<>
          <p>{site.name} is a Bangladeshi online shop for home decor, everyday lifestyle products and baby essentials. We want pretty, useful things to reach your door at honest prices, with no confusion about what you are paying or when it will arrive.</p>
          <h2>What we sell</h2>
          <ul>
            <li>Home decor, kitchen and storage products to make a home feel like yours.</li>
            <li>Baby footwear, clothing, feeding, bath and nursing products, plus toys and gear.</li>
            <li>Lifestyle items and gifts you can use every day.</li>
          </ul>
          <h2>How we work</h2>
          <ul>
            <li>Prices are shown in taka. What you see at checkout is what you pay, including delivery.</li>
            <li>Cash on delivery is available across Bangladesh.</li>
            <li>You can track your order with just the order number and your mobile number.</li>
            <li>If something is wrong with your order, tell us and we will fix it. See our <Link href="/returns">return policy</Link>.</li>
          </ul>
          <p>Have a question? Visit the <Link href="/contact">contact page</Link>.</p>
        </>}
        bn={<>
          <p>{site.name} বাংলাদেশের একটি অনলাইন শপ, যেখানে পাবেন ঘর সাজানোর জিনিস, দৈনন্দিন লাইফস্টাইল পণ্য এবং বাচ্চাদের প্রয়োজনীয় সামগ্রী। সুন্দর ও কাজের জিনিস ন্যায্য দামে আপনার দোরগোড়ায় পৌঁছে দেওয়াই আমাদের লক্ষ্য। কত টাকা দিতে হবে বা কবে পণ্য পাবেন, এ নিয়ে কোনো ধোঁয়াশা থাকবে না।</p>
          <h2>আমরা কী বিক্রি করি</h2>
          <ul>
            <li>ঘরকে নিজের মতো করে সাজানোর জন্য হোম ডেকর, রান্নাঘর ও গোছগাছের পণ্য।</li>
            <li>বাচ্চাদের জুতা, পোশাক, খাওয়ানো, গোসল ও নার্সিং সামগ্রী, সঙ্গে খেলনা ও অন্যান্য জিনিসপত্র।</li>
            <li>প্রতিদিনের ব্যবহারের লাইফস্টাইল পণ্য ও উপহার।</li>
          </ul>
          <h2>আমরা কীভাবে কাজ করি</h2>
          <ul>
            <li>সব দাম টাকায় দেখানো হয়। চেকআউটে যা দেখবেন, ডেলিভারি চার্জসহ সেটাই আপনার পরিশোধযোগ্য টাকা।</li>
            <li>সারা বাংলাদেশে ক্যাশ অন ডেলিভারি সুবিধা আছে।</li>
            <li>শুধু অর্ডার নম্বর ও মোবাইল নম্বর দিয়েই অর্ডার ট্র্যাক করতে পারবেন।</li>
            <li>অর্ডারে কোনো সমস্যা হলে আমাদের জানান, আমরা সমাধান করে দেব। দেখুন আমাদের <Link href="/returns">রিটার্ন নীতিমালা</Link>।</li>
          </ul>
          <p>কিছু জানার আছে? <Link href="/contact">যোগাযোগ পেজে</Link> চলে যান।</p>
        </>}
      />
    </PolicyPage>
  );
}
