import type { Metadata } from "next";
import { PolicyPage, POLICY_DATE } from "@/components/PolicyPage";

export const metadata: Metadata = { title: "Payment methods", description: "How you can pay.", alternates: { canonical: "/payment-methods" } };

export default function Payments() {
  return (
    <PolicyPage title="Payment methods" updated={POLICY_DATE}>
      <h2>Cash on delivery</h2>
      <p>Pay in cash to the courier when your parcel arrives. Available everywhere we deliver. Please keep the exact amount ready if you can.</p>
      <h2>Online payment (coming soon)</h2>
      <p>Card, bKash, Nagad and bank payments through a secure payment gateway are on the way. We never see or store your card details.</p>
      <h2>Staying safe</h2>
      <ul>
        <li>We will never ask for your password, PIN or OTP over phone or chat.</li>
        <li>Only pay through this website or to the courier on delivery.</li>
      </ul>
    </PolicyPage>
  );
}
