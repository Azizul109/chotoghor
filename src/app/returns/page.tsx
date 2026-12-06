import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, POLICY_DATE } from "@/components/PolicyPage";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Returns & refunds", description: "How returns, exchanges and refunds work.", alternates: { canonical: "/returns" } };

export default function Returns() {
  return (
    <PolicyPage title="Returns & refunds" updated={POLICY_DATE}>
      <h2>Cancelling an order</h2>
      <p>You can cancel an order yourself from the <Link href="/order">Track order</Link> page while it is still &quot;Pending&quot;. After it is confirmed, contact us and we will cancel it if it has not shipped.</p>
      <h2>Returns and exchanges</h2>
      <p>You can ask for a return or exchange within {site.returnDays} days of receiving your order if:</p>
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
        <li>Contact us within {site.returnDays} days with your order number and a photo of the problem.</li>
        <li>We will confirm the return and arrange pickup or tell you where to send it.</li>
        <li>After we receive and check the item we send a replacement or refund.</li>
      </ol>
      <h2>Refunds</h2>
      <p>Refunds go back the way you paid. For cash on delivery orders we refund by bKash, Nagad or bank transfer to the number or account you give us, usually within 3-5 working days of receiving the item. Delivery charges are refunded only when the mistake was ours.</p>
      <p>Questions? See the <Link href="/contact">contact page</Link>.</p>
    </PolicyPage>
  );
}
