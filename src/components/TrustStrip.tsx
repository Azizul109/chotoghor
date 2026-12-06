import { site } from "@/config/site";

const items = [
  { title: "Delivery all over Bangladesh", text: "Inside Dhaka usually 1-2 days" },
  { title: "Cash on delivery", text: "Pay when your parcel arrives" },
  { title: "Easy returns", text: `${site.returnDays}-day returns for damaged or wrong items` },
  { title: "Track every order", text: "Just your order number and mobile" },
];

export function TrustStrip() {
  return (
    <section aria-label="Why shop with us" className="border-b border-slate-200 bg-white">
      <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-4 py-5 text-sm md:grid-cols-4">
        {items.map((i) => (
          <li key={i.title} className="flex items-start gap-2">
            <span aria-hidden className="mt-0.5 text-green-600">&#10003;</span>
            <span><b className="block text-slate-800">{i.title}</b><span className="text-slate-500">{i.text}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
