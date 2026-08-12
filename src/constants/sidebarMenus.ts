/**
 * sidebarMenus.ts
 * Role-based sidebar menu definitions.
 * Used by admin/_layout.tsx — single source of truth for menu structure.
 */

export interface SidebarMenuItem {
  label: string;
  icon: string;
  route: string;
}

export const sidebarMenus: Record<string, SidebarMenuItem[]> = {

  super_admin: [
    { label: 'Dashboard',              icon: 'grid-sharp',              route: '/admin' },
    { label: 'Admin Management',       icon: 'shield-checkmark-sharp',  route: '/admin/management' },
    { label: 'Officer Invitations',    icon: 'mail-sharp',              route: '/admin/invitations' },
    { label: 'All Complaints',         icon: 'alert-circle-sharp',      route: '/admin/issues' },
    { label: 'Officers Directory',     icon: 'people-sharp',            route: '/admin/officers' },
    { label: 'AI Review Queue',        icon: 'eye-sharp',               route: '/admin/verification' },
    { label: 'SLA Escalation Center',  icon: 'time-sharp',              route: '/admin/escalation' },
    { label: 'Geographic Map',         icon: 'map-sharp',               route: '/admin/map' },
    { label: 'Reports & Analytics',    icon: 'bar-chart-sharp',         route: '/admin/reports' },
    { label: 'Profile & Audit Logs',   icon: 'document-text-sharp',     route: '/admin/profile' },
  ],

  state_authority: [
    { label: 'State Dashboard',        icon: 'grid-sharp',              route: '/admin' },
    { label: 'Districts Overview',     icon: 'business-sharp',          route: '/admin/officers' },
    { label: 'State Complaints',       icon: 'alert-circle-sharp',      route: '/admin/issues' },
    { label: 'Add Authorities',        icon: 'person-add-sharp',        route: '/admin/management' },
    { label: 'Issue Invitations',      icon: 'mail-sharp',              route: '/admin/invitations' },
    { label: 'Escalations',            icon: 'time-sharp',              route: '/admin/escalation' },
    { label: 'State Map',              icon: 'map-sharp',               route: '/admin/map' },
    { label: 'Reports & Analytics',    icon: 'bar-chart-sharp',         route: '/admin/reports' },
    { label: 'Profile',                icon: 'document-text-sharp',     route: '/admin/profile' },
  ],

  district_authority: [
    { label: 'District Dashboard',     icon: 'grid-sharp',              route: '/admin' },
    { label: 'Mandals Overview',       icon: 'location-sharp',          route: '/admin/officers' },
    { label: 'District Complaints',    icon: 'alert-circle-sharp',      route: '/admin/issues' },
    { label: 'Add Authorities',        icon: 'person-add-sharp',        route: '/admin/management' },
    { label: 'Issue Invitations',      icon: 'mail-sharp',              route: '/admin/invitations' },
    { label: 'Escalations',            icon: 'time-sharp',              route: '/admin/escalation' },
    { label: 'District Map',           icon: 'map-sharp',               route: '/admin/map' },
    { label: 'Reports & Analytics',    icon: 'bar-chart-sharp',         route: '/admin/reports' },
    { label: 'Profile',                icon: 'document-text-sharp',     route: '/admin/profile' },
  ],

  mandal_authority: [
    { label: 'Mandal Dashboard',       icon: 'grid-sharp',              route: '/admin' },
    { label: 'Mandal Complaints',      icon: 'alert-circle-sharp',      route: '/admin/issues' },
    { label: 'Local Officers',         icon: 'people-sharp',            route: '/admin/officers' },
    { label: 'Add Field Workers',      icon: 'person-add-sharp',        route: '/admin/management' },
    { label: 'Issue Invitations',      icon: 'mail-sharp',              route: '/admin/invitations' },
    { label: 'Verification Queue',     icon: 'shield-checkmark-sharp',  route: '/admin/verification' },
    { label: 'Escalations',            icon: 'time-sharp',              route: '/admin/escalation' },
    { label: 'Mandal Map',             icon: 'map-sharp',               route: '/admin/map' },
    { label: 'Reports & Analytics',    icon: 'bar-chart-sharp',         route: '/admin/reports' },
    { label: 'Profile',                icon: 'document-text-sharp',     route: '/admin/profile' },
  ],

  field_worker: [
    { label: 'Dashboard',              icon: 'grid-sharp',              route: '/admin' },
    { label: 'Assigned Complaints',    icon: 'clipboard-sharp',         route: '/admin/issues' },
    { label: 'Work Updates',           icon: 'create-sharp',            route: '/admin/verification' },
    { label: 'Location Map',           icon: 'map-sharp',               route: '/admin/map' },
    { label: 'My Profile',             icon: 'person-sharp',            route: '/admin/profile' },
  ],

};

/** Fallback menu for unknown roles */
export const defaultMenu: SidebarMenuItem[] = [
  { label: 'Dashboard', icon: 'grid-sharp',          route: '/admin' },
  { label: 'Profile',   icon: 'document-text-sharp', route: '/admin/profile' },
];

export function getMenuForRole(role: string): SidebarMenuItem[] {
  return sidebarMenus[role] || defaultMenu;
}
