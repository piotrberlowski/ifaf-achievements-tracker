import { headers } from "next/headers";
import { cache } from "react";
import { getAuth } from "@/lib/auth";
import { isBootstrappedAdmin, type PermissionId } from "@/lib/permissions";
import { getPrisma } from "@/lib/prisma";

export const getSession = cache(async () => {
  return getAuth().api.getSession({
    headers: await headers(),
  });
});

export async function holdsPermission(permission: PermissionId) {
  const session = await getSession();
  if (!session) return false;
  const grant = await getPrisma().permissionGrant.findUnique({
    where: { userId_permission: { userId: session.user.id, permission } },
  });
  return grant !== null;
}

export async function isSystemAdmin() {
  const session = await getSession();
  return isBootstrappedAdmin(session?.user.email);
}
