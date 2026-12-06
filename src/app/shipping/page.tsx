import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, POLICY_DATE } from "@/components/PolicyPage";
import { getDeliverySettings } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Shipping & delivery", description: "Delivery areas, charges and times.", alternates: { canonical: "/shipping" } };

export default async function Shipping() {
  const d = await getDeliverySettings().catch(() => null);
  return (
    <PolicyPage title="Shipping & delivery" updated={POLICY_DATE}>
      <h2>Where we deliver</h2>
      <p>We deliver to every district in Bangladesh through trusted courier partners.</p>
      <h2>Delivery charges</h2>
      <ul>
        <li>Inside Dhaka: {d ? formatPrice(d.insideDhaka) : "shown at checkout"}</li>
        <li>Outside Dhaka: {d ? formatPrice(d.outsideDhaka) : "shown at checkout"}</li>
        {d?.freeOver != null && <li>Free delivery on orders of {formatPrice(d.freeOver)} or more.</li>}
      </ul>
      <p>The exact charge for your address is shown at checkout before you place the order.</p>
      <h2>Delivery time</h2>
      <ul>
        <li>Inside Dhaka: usually 1-2 working days after confirmation.</li>
        <li>Outside Dhaka: usually 3-5 working days after confirmation.</li>
        <li>Large items such as strollers may take a little longer. Delays can happen during holidays, bad weather or hartals.</li>
      </ul>
      <h2>After you order</h2>
      <ul>
        <li>We confirm your order, then pack it and hand it to the courier.</li>
        <li>You can follow every step, including the courier name and tracking code, on the <Link href="/order">Track order</Link> page.</li>
        <li>Please keep your phone on. The courier will call before delivery.</li>
        <li>Check the parcel when it arrives. If it is damaged or wrong, tell us the same day.</li>
      </ul>
    </PolicyPage>
  );
}
