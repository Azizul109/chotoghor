import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/PolicyPage";
import { getDeliverySettings } from "@/lib/catalog";
import { Price, T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Shipping & delivery", description: "Delivery areas, charges and times.", alternates: { canonical: "/shipping" } };

export default async function Shipping() {
  const d = await getDeliverySettings().catch(() => null);
  return (
    <PolicyPage title="Shipping & delivery" titleBn="শিপিং ও ডেলিভারি" updated>
      <T
        en={<>
          <h2>Where we deliver</h2>
          <p>We deliver to every district in Bangladesh through trusted courier partners.</p>
          <h2>Delivery charges</h2>
          <ul>
            <li>Inside Dhaka: {d ? <Price amount={d.insideDhaka} /> : "shown at checkout"}</li>
            <li>Outside Dhaka: {d ? <Price amount={d.outsideDhaka} /> : "shown at checkout"}</li>
            {d?.freeOver != null && <li>Free delivery on orders of <Price amount={d.freeOver} /> or more.</li>}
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
        </>}
        bn={<>
          <h2>কোথায় কোথায় ডেলিভারি দিই</h2>
          <p>বিশ্বস্ত কুরিয়ার পার্টনারের মাধ্যমে আমরা বাংলাদেশের সব জেলায় ডেলিভারি দিই।</p>
          <h2>ডেলিভারি চার্জ</h2>
          <ul>
            <li>ঢাকার ভেতরে: {d ? <Price amount={d.insideDhaka} /> : "চেকআউটে দেখানো হবে"}</li>
            <li>ঢাকার বাইরে: {d ? <Price amount={d.outsideDhaka} /> : "চেকআউটে দেখানো হবে"}</li>
            {d?.freeOver != null && <li><Price amount={d.freeOver} /> বা তার বেশি টাকার অর্ডারে ডেলিভারি ফ্রি।</li>}
          </ul>
          <p>আপনার ঠিকানার জন্য ঠিক কত চার্জ লাগবে, তা অর্ডার করার আগে চেকআউটেই দেখতে পাবেন।</p>
          <h2>ডেলিভারির সময়</h2>
          <ul>
            <li>ঢাকার ভেতরে: অর্ডার কনফার্মের পর সাধারণত ১-২ কর্মদিবস।</li>
            <li>ঢাকার বাইরে: অর্ডার কনফার্মের পর সাধারণত ৩-৫ কর্মদিবস।</li>
            <li>স্ট্রলারের মতো বড় পণ্য পৌঁছাতে একটু বেশি সময় লাগতে পারে। ছুটির দিন, খারাপ আবহাওয়া বা হরতালের সময় দেরি হতে পারে।</li>
          </ul>
          <h2>অর্ডারের পর কী হয়</h2>
          <ul>
            <li>আমরা আপনার অর্ডার কনফার্ম করি, তারপর প্যাকেট করে কুরিয়ারের কাছে হস্তান্তর করি।</li>
            <li>কুরিয়ারের নাম ও ট্র্যাকিং কোডসহ প্রতিটি ধাপ <Link href="/order">অর্ডার ট্র্যাক করুন</Link> পেজে দেখতে পারবেন।</li>
            <li>অনুগ্রহ করে ফোন চালু রাখুন। ডেলিভারির আগে কুরিয়ার আপনাকে কল করবে।</li>
            <li>পার্সেল হাতে পেয়ে দেখে নিন। কোনো পণ্য ক্ষতিগ্রস্ত বা ভুল হলে একই দিনে আমাদের জানান।</li>
          </ul>
        </>}
      />
    </PolicyPage>
  );
}
