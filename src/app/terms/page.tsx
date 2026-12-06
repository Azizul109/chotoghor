import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/PolicyPage";
import { site } from "@/config/site";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Terms & conditions", description: "Terms for using the website and placing orders.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <PolicyPage title="Terms & conditions" titleBn="শর্তাবলি" updated>
      <T
        en={<>
          <p>By using {site.name} and placing an order you agree to these terms.</p>
          <h2>Orders</h2>
          <ul>
            <li>An order is accepted when we confirm it. We may decline or cancel an order, for example if an item is out of stock, a price is wrong, or we cannot reach you to confirm.</li>
            <li>Please give a correct name, mobile number and full address. We are not responsible for failed deliveries caused by wrong details.</li>
            <li>Prices are in Bangladeshi taka and can change at any time. The price at the moment you place the order is the price you pay.</li>
          </ul>
          <h2>Products</h2>
          <ul>
            <li>We try to show products accurately. Colours can look slightly different on different screens.</li>
            <li>Sizes and age ranges are a guide. Babies grow at different speeds.</li>
            <li>Stock is limited and updated live. When an item sells out it is shown as sold out.</li>
          </ul>
          <h2>Delivery, returns and payment</h2>
          <p>See our <Link href="/shipping">shipping</Link>, <Link href="/returns">returns</Link> and <Link href="/payment-methods">payment</Link> pages. They form part of these terms.</p>
          <h2>Your account</h2>
          <p>Keep your password private. You are responsible for activity on your account. Tell us if you think someone else has used it.</p>
          <h2>Reviews</h2>
          <p>Only customers who received a product can review it. We may remove reviews that are abusive, false or unrelated to the product.</p>
          <h2>Changes</h2>
          <p>We may update these terms. The version on this page is the one that applies.</p>
          <p>Contact us through the <Link href="/contact">contact page</Link>.</p>
        </>}
        bn={<>
          <p>{site.name} ব্যবহার করে এবং অর্ডার দিয়ে আপনি এই শর্তাবলিতে সম্মত হচ্ছেন।</p>
          <h2>অর্ডার</h2>
          <ul>
            <li>আমরা অর্ডার কনফার্ম করলেই তা গৃহীত হয়। পণ্য স্টকে না থাকা, দামে ভুল থাকা বা কনফার্ম করতে আপনাকে ফোনে না পাওয়ার মতো কারণে আমরা কোনো অর্ডার গ্রহণ না করতে বা বাতিল করতে পারি।</li>
            <li>অনুগ্রহ করে সঠিক নাম, মোবাইল নম্বর ও পূর্ণ ঠিকানা দিন। ভুল তথ্যের কারণে ডেলিভারি ব্যর্থ হলে তার দায় আমাদের নয়।</li>
            <li>দাম বাংলাদেশি টাকায় এবং যেকোনো সময় পরিবর্তন হতে পারে। অর্ডার দেওয়ার সময় যে দাম থাকে, আপনাকে সেই দামই দিতে হবে।</li>
          </ul>
          <h2>পণ্য</h2>
          <ul>
            <li>আমরা পণ্য যতটা সম্ভব সঠিকভাবে দেখানোর চেষ্টা করি। তবে স্ক্রিনভেদে রং সামান্য আলাদা দেখাতে পারে।</li>
            <li>সাইজ ও বয়সসীমা একটি ধারণা মাত্র। বাচ্চারা একেকজন একেক গতিতে বড় হয়।</li>
            <li>স্টক সীমিত এবং লাইভ হালনাগাদ হয়। কোনো পণ্য শেষ হয়ে গেলে &quot;স্টকে নেই&quot; দেখানো হয়।</li>
          </ul>
          <h2>ডেলিভারি, রিটার্ন ও পেমেন্ট</h2>
          <p>আমাদের <Link href="/shipping">শিপিং</Link>, <Link href="/returns">রিটার্ন</Link> ও <Link href="/payment-methods">পেমেন্ট</Link> পেজ দেখুন। এগুলোও এই শর্তাবলির অংশ।</p>
          <h2>আপনার অ্যাকাউন্ট</h2>
          <p>পাসওয়ার্ড গোপন রাখুন। আপনার অ্যাকাউন্টে যা কিছু ঘটবে তার দায়িত্ব আপনার। অন্য কেউ অ্যাকাউন্ট ব্যবহার করেছে বলে সন্দেহ হলে আমাদের জানান।</p>
          <h2>রিভিউ</h2>
          <p>যেসব ক্রেতা পণ্যটি হাতে পেয়েছেন, শুধু তারাই রিভিউ দিতে পারবেন। অশালীন, মিথ্যা বা পণ্যের সঙ্গে সম্পর্কহীন রিভিউ আমরা মুছে দিতে পারি।</p>
          <h2>পরিবর্তন</h2>
          <p>আমরা এই শর্তাবলি হালনাগাদ করতে পারি। এই পেজে থাকা সংস্করণটিই কার্যকর হবে।</p>
          <p>আমাদের সঙ্গে <Link href="/contact">যোগাযোগ পেজ</Link> থেকে যোগাযোগ করুন।</p>
        </>}
      />
    </PolicyPage>
  );
}
