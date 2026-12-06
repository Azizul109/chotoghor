import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/PolicyPage";
import { site } from "@/config/site";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Privacy policy", description: "What data we collect and how we use it.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <PolicyPage title="Privacy policy" titleBn="গোপনীয়তা নীতি" updated>
      <T
        en={<>
          <p>{site.name} respects your privacy. This page explains what we collect and why.</p>
          <h2>What we collect</h2>
          <ul>
            <li>Order details: name, mobile number, address, district, optional email and order note, and what you bought.</li>
            <li>Account details if you register: name, email, optional mobile number and an encrypted password (we cannot read it).</li>
            <li>Reviews and wishlist items you save while signed in.</li>
            <li>Basic technical data, such as your IP address, to prevent abuse and limit repeated requests.</li>
          </ul>
          <h2>How we use it</h2>
          <ul>
            <li>To confirm, pack, deliver and track your order, and to help you if something goes wrong.</li>
            <li>To show your order history in your account.</li>
            <li>To keep the website secure.</li>
          </ul>
          <h2>Who sees it</h2>
          <ul>
            <li>Our courier partners receive your name, phone number and address so they can deliver.</li>
            <li>Our hosting and database providers store data for us under their own security terms.</li>
            <li>We do not sell your data and we do not share it for advertising.</li>
          </ul>
          <h2>Cookies and storage</h2>
          <p>We use a sign-in cookie, and your browser stores your cart and recent orders on your own device. We do not use advertising cookies.</p>
          <h2>Your choices</h2>
          <p>You can ask us to correct or delete your account or order details by contacting us (see the <Link href="/contact">contact page</Link>). Some order records may need to be kept for accounting and legal reasons.</p>
        </>}
        bn={<>
          <p>{site.name} আপনার গোপনীয়তাকে সম্মান করে। আমরা কী তথ্য নিই এবং কেন নিই, এই পেজে তা ব্যাখ্যা করা হয়েছে।</p>
          <h2>আমরা কী তথ্য নিই</h2>
          <ul>
            <li>অর্ডারের তথ্য: নাম, মোবাইল নম্বর, ঠিকানা, জেলা, ঐচ্ছিক ইমেইল ও অর্ডার নোট, এবং আপনি কী কিনেছেন।</li>
            <li>রেজিস্ট্রেশন করলে অ্যাকাউন্টের তথ্য: নাম, ইমেইল, ঐচ্ছিক মোবাইল নম্বর এবং এনক্রিপ্টেড পাসওয়ার্ড (আমরা এটি পড়তে পারি না)।</li>
            <li>সাইন ইন অবস্থায় আপনার দেওয়া রিভিউ ও উইশলিস্টে রাখা পণ্য।</li>
            <li>অপব্যবহার ঠেকাতে ও বারবার অনুরোধ সীমিত করতে প্রাথমিক কারিগরি তথ্য, যেমন আপনার আইপি অ্যাড্রেস।</li>
          </ul>
          <h2>তথ্য কীভাবে ব্যবহার করি</h2>
          <ul>
            <li>আপনার অর্ডার কনফার্ম, প্যাক, ডেলিভারি ও ট্র্যাক করতে এবং কোনো সমস্যা হলে সাহায্য করতে।</li>
            <li>আপনার অ্যাকাউন্টে অর্ডারের ইতিহাস দেখাতে।</li>
            <li>ওয়েবসাইট নিরাপদ রাখতে।</li>
          </ul>
          <h2>কারা তথ্য দেখতে পায়</h2>
          <ul>
            <li>ডেলিভারি দিতে পারার জন্য আমাদের কুরিয়ার পার্টনাররা আপনার নাম, ফোন নম্বর ও ঠিকানা পায়।</li>
            <li>আমাদের হোস্টিং ও ডেটাবেজ সেবাদাতারা নিজেদের নিরাপত্তা শর্ত মেনে আমাদের পক্ষে তথ্য সংরক্ষণ করে।</li>
            <li>আমরা আপনার তথ্য বিক্রি করি না এবং বিজ্ঞাপনের জন্য কারও সঙ্গে শেয়ারও করি না।</li>
          </ul>
          <h2>কুকি ও সংরক্ষণ</h2>
          <p>আমরা সাইন-ইনের জন্য একটি কুকি ব্যবহার করি, আর আপনার কার্ট ও সাম্প্রতিক অর্ডার আপনার ব্রাউজারে আপনার নিজের ডিভাইসেই জমা থাকে। আমরা বিজ্ঞাপনের কুকি ব্যবহার করি না।</p>
          <h2>আপনার সিদ্ধান্ত</h2>
          <p>আপনার অ্যাকাউন্ট বা অর্ডারের তথ্য সংশোধন বা মুছে ফেলতে চাইলে আমাদের জানান (<Link href="/contact">যোগাযোগ পেজ</Link> দেখুন)। হিসাব ও আইনি কারণে কিছু অর্ডার রেকর্ড আমাদের রেখে দিতে হতে পারে।</p>
        </>}
      />
    </PolicyPage>
  );
}
