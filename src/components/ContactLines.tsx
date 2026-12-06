import { site } from "@/config/site";

/** Only the contact details that have been configured. */
export function ContactLines() {
  const wa = site.whatsapp.replace(/\D/g, "");
  return (
    <ul className="space-y-1">
      {site.phone && <li>Phone: <a href={`tel:${site.phone}`}>{site.phone}</a></li>}
      {wa && <li>WhatsApp: <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">Chat with us</a></li>}
      {site.email && <li>Email: <a href={`mailto:${site.email}`}>{site.email}</a></li>}
      {site.address && <li>Address: {site.address}</li>}
      {site.hours && <li>Open: {site.hours}</li>}
      {!site.phone && !wa && !site.email && <li>Contact details will be added here soon. Meanwhile you can <a href="/order">track an order</a> from the website.</li>}
    </ul>
  );
}
