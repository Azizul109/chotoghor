import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, POLICY_DATE } from "@/components/PolicyPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Privacy policy", description: "What data we collect and how we use it.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  return (
    <PolicyPage title="Privacy policy" updated={POLICY_DATE}>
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
    </PolicyPage>
  );
}
