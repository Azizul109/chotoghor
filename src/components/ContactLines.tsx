import { site } from "@/config/site";
import { T } from "@/lib/i18n";

/** Only the contact details that have been configured. */
export function ContactLines() {
  const wa = site.whatsapp.replace(/\D/g, "");
  return (
    <ul className="space-y-1">
      {site.phone && <li><T en="Phone" bn="ফোন" />: <a href={`tel:${site.phone}`}>{site.phone}</a></li>}
      {wa && <li><T en="WhatsApp" bn="হোয়াটসঅ্যাপ" />: <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer"><T en="Chat with us" bn="আমাদের সাথে চ্যাট করুন" /></a></li>}
      {site.email && <li><T en="Email" bn="ইমেইল" />: <a href={`mailto:${site.email}`}>{site.email}</a></li>}
      {site.address && <li><T en="Address" bn="ঠিকানা" />: {site.address}</li>}
      {site.hours && <li><T en="Open" bn="খোলা থাকে" />: {site.hours}</li>}
      {!site.phone && !wa && !site.email && <li><T en={<>Contact details will be added here soon. Meanwhile you can <a href="/order">track an order</a> from the website.</>} bn={<>যোগাযোগের তথ্য শীঘ্রই এখানে যোগ করা হবে। ততক্ষণ ওয়েবসাইট থেকে <a href="/order">অর্ডার ট্র্যাক করতে</a> পারবেন।</>} /></li>}
    </ul>
  );
}
