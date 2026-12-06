import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, bnNum } from "@/components/PolicyPage";
import { site } from "@/config/site";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Returns & refunds", description: "How returns, exchanges and refunds work.", alternates: { canonical: "/returns" } };

export default function Returns() {
  const days = site.returnDays;
  const bd = bnNum(days);
  return (
    <PolicyPage title="Returns & refunds" titleBn="রিটার্ন ও রিফান্ড" updated>
      <T
        en={<>
          <h2>Cancelling an order</h2>
          <p>You can cancel an order yourself from the <Link href="/order">Track order</Link> page while it is still &quot;Pending&quot;. After it is confirmed, contact us and we will cancel it if it has not shipped.</p>
          <h2>Returns and exchanges</h2>
          <p>You can ask for a return or exchange within {days} days of receiving your order if:</p>
          <ul>
            <li>the item is damaged, defective or not what you ordered, or</li>
            <li>the size does not fit (clothes and shoes, unused and in original condition).</li>
          </ul>
          <p>Items must be unused, unwashed and in their original packaging with tags.</p>
          <h2>Items we cannot take back</h2>
          <ul>
            <li>Feeding bottles, teethers, bibs and other hygiene items once opened or used.</li>
            <li>Items damaged after delivery or used by the customer.</li>
            <li>Items bought with a special clearance offer, where the product page says so.</li>
          </ul>
          <h2>How to return</h2>
          <ol className="ml-5 list-decimal space-y-1">
            <li>Contact us within {days} days with your order number and a photo of the problem.</li>
            <li>We will confirm the return and arrange pickup or tell you where to send it.</li>
            <li>After we receive and check the item we send a replacement or refund.</li>
          </ol>
          <h2>Refunds</h2>
          <p>Refunds go back the way you paid. For cash on delivery orders we refund by bKash, Nagad or bank transfer to the number or account you give us, usually within 3-5 working days of receiving the item. Delivery charges are refunded only when the mistake was ours.</p>
          <p>Questions? See the <Link href="/contact">contact page</Link>.</p>
        </>}
        bn={<>
          <h2>অর্ডার বাতিল করা</h2>
          <p>অর্ডার &quot;Pending&quot; (অপেক্ষমাণ) অবস্থায় থাকলে আপনি নিজেই <Link href="/order">অর্ডার ট্র্যাক করুন</Link> পেজ থেকে বাতিল করতে পারবেন। কনফার্ম হয়ে গেলে আমাদের জানান, পণ্য শিপ না হয়ে থাকলে আমরা অর্ডার বাতিল করে দেব।</p>
          <h2>রিটার্ন ও এক্সচেঞ্জ</h2>
          <p>অর্ডার হাতে পাওয়ার {bd} দিনের মধ্যে আপনি রিটার্ন বা এক্সচেঞ্জের অনুরোধ করতে পারবেন, যদি:</p>
          <ul>
            <li>পণ্যটি ক্ষতিগ্রস্ত, ত্রুটিপূর্ণ বা আপনার অর্ডার করা পণ্য না হয়, অথবা</li>
            <li>সাইজ ঠিকমতো না হয় (পোশাক ও জুতার ক্ষেত্রে, অব্যবহৃত ও আসল অবস্থায়)।</li>
          </ul>
          <p>পণ্য অবশ্যই অব্যবহৃত, না-ধোয়া এবং ট্যাগসহ আসল প্যাকেটে থাকতে হবে।</p>
          <h2>যেসব পণ্য ফেরত নেওয়া হয় না</h2>
          <ul>
            <li>ফিডিং বোতল, টিথার, বিব ও অন্যান্য স্বাস্থ্যবিধি-সংক্রান্ত পণ্য, একবার খোলা বা ব্যবহার করা হলে।</li>
            <li>ডেলিভারির পরে ক্ষতিগ্রস্ত হওয়া বা ক্রেতা ব্যবহার করেছেন এমন পণ্য।</li>
            <li>বিশেষ ক্লিয়ারেন্স অফারে কেনা পণ্য, যেখানে পণ্যের পেজে তা লেখা আছে।</li>
          </ul>
          <h2>কীভাবে রিটার্ন করবেন</h2>
          <ol className="ml-5 list-decimal space-y-1">
            <li>{bd} দিনের মধ্যে অর্ডার নম্বর ও সমস্যার একটি ছবিসহ আমাদের সঙ্গে যোগাযোগ করুন।</li>
            <li>আমরা রিটার্ন কনফার্ম করে পিকআপের ব্যবস্থা করব, অথবা কোথায় পাঠাতে হবে জানিয়ে দেব।</li>
            <li>পণ্য হাতে পেয়ে যাচাই করার পর আমরা বদলি পণ্য পাঠাব বা টাকা ফেরত দেব।</li>
          </ol>
          <h2>রিফান্ড</h2>
          <p>আপনি যেভাবে পেমেন্ট করেছেন, রিফান্ড সেভাবেই ফেরত যাবে। ক্যাশ অন ডেলিভারি অর্ডারের ক্ষেত্রে আপনার দেওয়া নম্বর বা অ্যাকাউন্টে বিকাশ, নগদ বা ব্যাংক ট্রান্সফারের মাধ্যমে রিফান্ড দেওয়া হয়, সাধারণত পণ্য হাতে পাওয়ার ৩-৫ কর্মদিবসের মধ্যে। ভুলটি আমাদের হলেই কেবল ডেলিভারি চার্জ ফেরত দেওয়া হয়।</p>
          <p>কোনো প্রশ্ন আছে? <Link href="/contact">যোগাযোগ পেজ</Link> দেখুন।</p>
        </>}
      />
    </PolicyPage>
  );
}
