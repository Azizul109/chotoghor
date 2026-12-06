import type { Metadata } from "next";
import Link from "next/link";
import { ContactLines } from "@/components/ContactLines";
import { PolicyPage } from "@/components/PolicyPage";
import { site } from "@/config/site";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Contact us", description: `Contact ${site.name}`, alternates: { canonical: "/contact" } };

export default function Contact() {
  return (
    <PolicyPage title="Contact us" titleBn="যোগাযোগ করুন">
      <p><T en="We are happy to help with orders, delivery, sizes or anything else." bn="অর্ডার, ডেলিভারি, সাইজ বা অন্য যেকোনো বিষয়ে আমরা সাহায্য করতে প্রস্তুত।" /></p>
      <ContactLines />
      <T
        en={<>
          <h2>Before you contact us</h2>
          <ul>
            <li>To see where your order is, use <Link href="/order">Track order</Link>. Lost the order number? The same page can find it with your mobile number and name.</li>
            <li>Please have your order number and mobile number ready.</li>
            <li>For returns, read the <Link href="/returns">return policy</Link> first.</li>
          </ul>
        </>}
        bn={<>
          <h2>যোগাযোগের আগে</h2>
          <ul>
            <li>অর্ডার এখন কোথায় আছে দেখতে <Link href="/order">অর্ডার ট্র্যাক করুন</Link> পেজ ব্যবহার করুন। অর্ডার নম্বর হারিয়ে ফেললে একই পেজে মোবাইল নম্বর ও নাম দিয়ে খুঁজে নিতে পারবেন।</li>
            <li>অনুগ্রহ করে অর্ডার নম্বর ও মোবাইল নম্বর হাতের কাছে রাখুন।</li>
            <li>রিটার্নের ক্ষেত্রে আগে <Link href="/returns">রিটার্ন নীতিমালা</Link> পড়ে নিন।</li>
          </ul>
        </>}
      />
    </PolicyPage>
  );
}
