export type DeliverySettings = { insideDhaka: number; outsideDhaka: number; freeOver: number | null };

export const defaultDelivery: DeliverySettings = { insideDhaka: 70, outsideDhaka: 130, freeOver: null };

export const districts = [
  "Bagerhat","Bandarban","Barguna","Barishal","Bhola","Bogura","Brahmanbaria","Chandpur","Chattogram","Chuadanga","Cox's Bazar","Cumilla",
  "Dhaka","Dinajpur","Faridpur","Feni","Gaibandha","Gazipur","Gopalganj","Habiganj","Jamalpur","Jashore","Jhalokathi","Jhenaidah","Joypurhat",
  "Khagrachhari","Khulna","Kishoreganj","Kurigram","Kushtia","Lakshmipur","Lalmonirhat","Madaripur","Magura","Manikganj","Meherpur","Moulvibazar",
  "Munshiganj","Mymensingh","Naogaon","Narail","Narayanganj","Narsingdi","Natore","Netrokona","Nilphamari","Noakhali","Pabna","Panchagarh",
  "Patuakhali","Pirojpur","Rajbari","Rajshahi","Rangamati","Rangpur","Satkhira","Shariatpur","Sherpur","Sirajganj","Sunamganj","Sylhet",
  "Tangail","Thakurgaon",
] as const;

export type Zone = "inside_dhaka" | "outside_dhaka";

export const zoneFor = (district: string): Zone => (district === "Dhaka" ? "inside_dhaka" : "outside_dhaka");

export function deliveryFee(district: string, subtotal: number, s: DeliverySettings): number {
  if (s.freeOver !== null && subtotal >= s.freeOver) return 0;
  return zoneFor(district) === "inside_dhaka" ? s.insideDhaka : s.outsideDhaka;
}

/** Normalises Bangladeshi mobile numbers to 01XXXXXXXXX. Returns null if invalid. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[\s-]/g, "").replace(/^\+?88/, "");
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}
