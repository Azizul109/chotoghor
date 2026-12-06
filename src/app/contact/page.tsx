import type { Metadata } from "next";
import Link from "next/link";
import { ContactLines } from "@/components/ContactLines";
import { PolicyPage } from "@/components/PolicyPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Contact us", description: `Contact ${site.name}`, alternates: { canonical: "/contact" } };

export default function Contact() {
  return (
    <PolicyPage title="Contact us">
      <p>We are happy to help with orders, delivery, sizes or anything else.</p>
      <ContactLines />
      <h2>Before you contact us</h2>
      <ul>
        <li>To see where your order is, use <Link href="/order">Track order</Link>. Lost the order number? The same page can find it with your mobile number and name.</li>
        <li>Please have your order number and mobile number ready.</li>
        <li>For returns, read the <Link href="/returns">return policy</Link> first.</li>
      </ul>
    </PolicyPage>
  );
}
