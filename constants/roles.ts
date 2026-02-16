export const ADMIN_PRIVILEGED_ROLE_VALUES = [
'admin',
'manager',
'supervisor',
'full_admin',
] as const;

export const AUDIT_VIEWER_ROLE_VALUES = ADMIN_PRIVILEGED_ROLE_VALUES;

export type PrivilegedRoleValue = (typeof ADMIN_PRIVILEGED_ROLE_VALUES)[number];
