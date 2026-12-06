import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Payment methods", description: "How you can pay.", alternates: { canonical: "/payment-methods" } };

export default function Payments() {
  return (
    <PolicyPage title="Payment methods" titleBn="পেমেন্ট পদ্ধতি" updated>
      <T
        en={<>
          <h2>Cash on delivery</h2>
          <p>Pay in cash to the courier when your parcel arrives. Available everywhere we deliver. Please keep the exact amount ready if you can.</p>
          <h2>Online payment (coming soon)</h2>
          <p>Card, bKash, Nagad and bank payments through a secure payment gateway are on the way. We never see or store your card details.</p>
          <h2>Staying safe</h2>
          <ul>
            <li>We will never ask for your password, PIN or OTP over phone or chat.</li>
            <li>Only pay through this website or to the courier on delivery.</li>
          </ul>
        </>}
        bn={<>
          <h2>ক্যাশ অন ডেলিভারি</h2>
          <p>পার্সেল হাতে পেয়ে কুরিয়ারকে নগদ টাকা দিন। আমরা যেখানে যেখানে ডেলিভারি দিই, সেখানেই এই সুবিধা আছে। পারলে সঠিক টাকাটা খুচরা করে হাতে রাখবেন।</p>
          <h2>অনলাইন পেমেন্ট (শিগগিরই আসছে)</h2>
          <p>নিরাপদ পেমেন্ট গেটওয়ের মাধ্যমে কার্ড, বিকাশ, নগদ ও ব্যাংক পেমেন্ট চালু হতে যাচ্ছে। আপনার কার্ডের তথ্য আমরা কখনো দেখি না বা সংরক্ষণ করি না।</p>
          <h2>নিরাপদ থাকুন</h2>
          <ul>
            <li>ফোনে বা চ্যাটে আমরা কখনো আপনার পাসওয়ার্ড, পিন বা ওটিপি চাইব না।</li>
            <li>শুধু এই ওয়েবসাইটের মাধ্যমে অথবা ডেলিভারির সময় কুরিয়ারকে পেমেন্ট করুন।</li>
          </ul>
        </>}
      />
    </PolicyPage>
  );
}
