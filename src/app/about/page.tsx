import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/PolicyPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "About us", description: `About ${site.name}`, alternates: { canonical: "/about" } };

export default function About() {
  return (
    <PolicyPage title="About us">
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
    </PolicyPage>
  );
}
