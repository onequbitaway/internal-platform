export const PLATFORM_ROLES = ["requester", "approver", "admin"] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

/** Map from Entra app role values (the `roles` claim) to platform roles. */
export const ENTRA_ROLE_MAP: Record<string, PlatformRole> = {
  "Platform.Requester": "requester",
  "Platform.Approver": "approver",
  "Platform.Admin": "admin",
};

export function mapEntraRoles(claim: unknown): PlatformRole[] {
  const values = Array.isArray(claim) ? claim : typeof claim === "string" ? [claim] : [];
  const roles = new Set<PlatformRole>();
  for (const value of values) {
    const role = typeof value === "string" ? ENTRA_ROLE_MAP[value] : undefined;
    if (role) roles.add(role);
  }
  return PLATFORM_ROLES.filter((r) => roles.has(r));
}

export function isPlatformRole(value: string): value is PlatformRole {
  return (PLATFORM_ROLES as readonly string[]).includes(value);
}
