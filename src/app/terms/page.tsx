import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, POLICY_DATE } from "@/components/PolicyPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Terms & conditions", description: "Terms for using the website and placing orders.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <PolicyPage title="Terms & conditions" updated={POLICY_DATE}>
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
    </PolicyPage>
  );
}
