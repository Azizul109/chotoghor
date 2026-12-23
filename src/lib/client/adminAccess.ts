"use client";

import { createContext, useContext } from "react";
import { can, type Permission } from "@/lib/permissions";

export type AdminMe = { id: string; isSuper: boolean; roleName: string | null; permissions: string[] };
export const AdminAccessContext = createContext<AdminMe>({ id: "", isSuper: false, roleName: null, permissions: [] });

/** Hides what a role cannot use. The server checks every request, so this is for tidiness only. */
export function useCan() {
  const me = useContext(AdminAccessContext);
  return (...need: Permission[]) => can(me, ...need);
}
