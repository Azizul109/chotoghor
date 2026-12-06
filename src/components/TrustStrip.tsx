import { site } from "@/config/site";
import { T } from "@/lib/i18n";

const bd = (s: string | number) => String(s).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);

const items = [
  { title: <T en="Delivery all over Bangladesh" bn="সারা বাংলাদেশে ডেলিভারি" />, text: <T en="Inside Dhaka usually 1-2 days" bn="ঢাকার ভেতরে সাধারণত ১-২ দিন" /> },
  { title: <T en="Cash on delivery" bn="ক্যাশ অন ডেলিভারি" />, text: <T en="Pay when your parcel arrives" bn="পার্সেল হাতে পেয়ে টাকা দিন" /> },
  { title: <T en="Easy returns" bn="সহজ রিটার্ন" />, text: <T en={`${site.returnDays}-day returns for damaged or wrong items`} bn={`ক্ষতিগ্রস্ত বা ভুল পণ্যে ${bd(site.returnDays)} দিনের মধ্যে রিটার্ন`} /> },
  { title: <T en="Track every order" bn="প্রতিটি অর্ডার ট্র্যাক করুন" />, text: <T en="Just your order number and mobile" bn="শুধু অর্ডার নম্বর ও মোবাইল নম্বর দিন" /> },
];

export function TrustStrip() {
  return (
    <section aria-label="Why shop with us" className="border-b border-slate-200 bg-white">
      <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-5 text-sm md:grid-cols-4">
        {items.map((i) => (
          <li key={i.title.props.en} className="flex items-start gap-2">
            <span aria-hidden className="mt-0.5 text-green-600">&#10003;</span>
            <span><b className="block text-slate-800">{i.title}</b><span className="text-slate-500">{i.text}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
