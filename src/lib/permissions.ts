export const PERMISSIONS = [
  { id: "reports.view", group: "Dashboard", label: "See sales and revenue figures" },
  { id: "orders.view", group: "Orders", label: "See orders, including customer phone and address" },
  { id: "orders.manage", group: "Orders", label: "Change order status and courier" },
  { id: "orders.export", group: "Orders", label: "Download orders as a file" },
  { id: "products.manage", group: "Catalog", label: "Add, edit and delete products" },
  { id: "categories.manage", group: "Catalog", label: "Manage categories" },
  { id: "reviews.manage", group: "Catalog", label: "Approve and delete reviews" },
  { id: "coupons.manage", group: "Sales", label: "Manage coupons" },
  { id: "customers.view", group: "Customers", label: "See the customer list" },
  { id: "customers.reset", group: "Customers", label: "Reset customer passwords" },
  { id: "settings.manage", group: "Shop", label: "Change delivery charges and pause orders" },
  { id: "admins.manage", group: "Team", label: "Manage admins and roles" },
] as const;

export type Permission = (typeof PERMISSIONS)[number]["id"];
export const PERMISSION_IDS = PERMISSIONS.map((p) => p.id) as [Permission, ...Permission[]];

export type Access = { isSuper: boolean; permissions: readonly string[] };

/** True when the account holds at least one of the permissions. The super admin holds them all. */
export const can = (a: Access, ...need: Permission[]) => a.isSuper || need.some((p) => a.permissions.includes(p));

// Acting on something needs being able to see it.
const IMPLIES: Partial<Record<Permission, Permission>> = { "orders.manage": "orders.view", "orders.export": "orders.view", "customers.reset": "customers.view" };
export function withImplied(list: Permission[]): Permission[] {
  const all = new Set(list);
  for (const p of list) { const also = IMPLIES[p]; if (also) all.add(also); }
  return PERMISSION_IDS.filter((p) => all.has(p));
}

/** An admin who is not the super admin can never hand out, or act on, more than they hold. */
export const within = (a: Access, permissions: readonly string[]) => a.isSuper || permissions.every((p) => a.permissions.includes(p));
