import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { Complaint, complaintService } from './complaintService';

export const ADMIN_SESSION_KEY = 'grammapp_admin_session';
export const ADMIN_LOGS_KEY = 'grammapp_admin_logs';
export const OFFICERS_KEY = 'grammapp_officers_list';

export type AdminRole =
  | 'Super Admin'
  | 'State Admin'
  | 'District Admin'
  | 'Mandal Admin'
  | 'Department Officer'
  | 'Verification Officer'
  | 'Support Executive';

export interface AdminUser {
  uid: string;
  fullName: string;
  email: string;
  role: AdminRole;
  department?: string;
  state?: string;
  district?: string;
  mandal?: string;
  phone?: string;
  active: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface GovernmentOfficer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  state: string;
  district: string;
  mandal: string;
  assignedCasesCount: number;
  completedCasesCount: number;
  performanceRating: number; // 1 to 5
  status: 'Active' | 'On Leave' | 'Inactive';
}

export interface AuditLog {
  id: string;
  timestamp: string;
  adminEmail: string;
  action: string;
  targetId?: string;
  details: string;
  ipAddress?: string;
}

export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked';

export interface AdminInvitation {
  id: string;
  email: string;
  full_name?: string;
  employee_id?: string;
  designation?: string;
  role: AdminRole;
  department_id?: string;
  state_id: string;
  district_id?: string;
  mandal_id?: string;
  created_by?: string;
  created_by_email: string;
  token: string;
  status: InvitationStatus;
  expires_at: string;
  accepted_at?: string;
  created_at: string;
}

const MOCK_ADMIN: AdminUser = {
  uid: 'admin_super_01',
  fullName: 'District Collector Admin',
  email: 'admin@grammapp.gov.in',
  role: 'Super Admin',
  department: 'Panchayat Raj & Rural Development',
  state: 'Andhra Pradesh',
  district: 'Guntur',
  phone: '+91 98765 43210',
  active: true,
  createdAt: new Date().toISOString(),
  lastLogin: new Date().toISOString(),
};

const SEED_OFFICERS: GovernmentOfficer[] = [
  {
    id: 'off_01',
    fullName: 'K. Venkateswara Rao',
    email: 'venkat.roads@grammapp.gov.in',
    phone: '+91 94401 12345',
    department: 'Roads & Buildings Department',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    mandal: 'Medikonduru',
    assignedCasesCount: 14,
    completedCasesCount: 42,
    performanceRating: 4.8,
    status: 'Active',
  },
  {
    id: 'off_02',
    fullName: 'S. Anitha Kumari',
    email: 'anitha.water@grammapp.gov.in',
    phone: '+91 94402 23456',
    department: 'Water Supply & Rural Sanitation',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    mandal: 'Kollipara',
    assignedCasesCount: 8,
    completedCasesCount: 29,
    performanceRating: 4.6,
    status: 'Active',
  },
  {
    id: 'off_03',
    fullName: 'M. Raghava Reddy',
    email: 'raghava.elec@grammapp.gov.in',
    phone: '+91 94403 34567',
    department: 'APTRANSCO / Electricity Board',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    mandal: 'Tenali',
    assignedCasesCount: 19,
    completedCasesCount: 55,
    performanceRating: 4.9,
    status: 'Active',
  },
  {
    id: 'off_04',
    fullName: 'P. Siva Prasad',
    email: 'siva.drainage@grammapp.gov.in',
    phone: '+91 94404 45678',
    department: 'Gram Panchayat Drainage Cell',
    state: 'Andhra Pradesh',
    district: 'Guntur',
    mandal: 'Medikonduru',
    assignedCasesCount: 6,
    completedCasesCount: 18,
    performanceRating: 4.4,
    status: 'Active',
  },
];

export const adminService = {
  authenticateAdmin: async (
    email: string,
    pinOrPass: string
  ): Promise<{ success: boolean; admin?: AdminUser; error?: string }> => {
    const normEmail = email.trim().toLowerCase();

    if (
      normEmail === 'admin@grammapp.gov.in' ||
      normEmail === 'admin@gmail.com' ||
      normEmail === 'admin'
    ) {
      if (pinOrPass === '1234' || pinOrPass === 'admin123' || pinOrPass === 'admin') {
        const sessionAdmin: AdminUser = {
          ...MOCK_ADMIN,
          lastLogin: new Date().toISOString(),
        };
        await AsyncStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionAdmin));
        await adminService.logAction(sessionAdmin.email, 'Admin Login', 'Authorized admin session started');
        return { success: true, admin: sessionAdmin };
      } else {
        return { success: false, error: 'Invalid Admin PIN or Password.' };
      }
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', normEmail)
        .maybeSingle();

      if (data && !error) {
        const sessionAdmin: AdminUser = {
          uid: data.id,
          fullName: data.full_name || 'Admin User',
          email: normEmail,
          role: 'Super Admin',
          state: data.state || 'Andhra Pradesh',
          district: data.district || 'Guntur',
          mandal: data.mandal || 'Medikonduru',
          active: true,
          createdAt: data.created_at || new Date().toISOString(),
          lastLogin: new Date().toISOString(),
        };
        await AsyncStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(sessionAdmin));
        await adminService.logAction(sessionAdmin.email, 'Admin Login', 'Authenticated via Supabase profiles collection');
        return { success: true, admin: sessionAdmin };
      }
    } catch (err: any) {
      console.warn('[AdminService] Supabase admins query notice:', err?.message);
    }

    return {
      success: false,
      error: 'Access Denied: You are not authorized to access the GrammApp Admin Portal.',
    };
  },

  getCurrentAdmin: async (): Promise<AdminUser | null> => {
    try {
      // 1. First try the unified user profile (set by the new unified login)
      const profileStr = await AsyncStorage.getItem('grammapp_user_profile');
      const sessionStr = await AsyncStorage.getItem('grammapp_user_session');

      if (profileStr) {
        const profile = JSON.parse(profileStr);
        const session = sessionStr ? JSON.parse(sessionStr) : {};
        const email = profile.email || session.email || '';

        // Check if this is an admin/authority/field_worker account
        let accountType = profile.account_type || session.account_type || '';
        let dbRole = profile.role || session.role || '';

        // If role not in cache, do a live Supabase lookup
        if (!dbRole && email) {
          try {
            const { data } = await supabase
              .from('profiles')
              .select('account_type, role, full_name, state, district, mandal')
              .eq('email', email.trim().toLowerCase())
              .maybeSingle();
            if (data) {
              accountType = data.account_type || 'citizen';
              dbRole = data.role || 'citizen';
              // Update cache
              profile.account_type = accountType;
              profile.role = dbRole;
              await AsyncStorage.setItem('grammapp_user_profile', JSON.stringify(profile));
            }
          } catch (_) {}
        }

        // Only return AdminUser if NOT a citizen
        if (accountType !== 'citizen' && dbRole !== 'citizen' && email) {
          // Map DB role → AdminRole display value
          const roleMap: Record<string, AdminRole> = {
            'super_admin':        'Super Admin',
            'state_authority':    'State Admin',
            'district_authority': 'District Admin',
            'mandal_authority':   'Department Officer',
            'field_worker':       'Verification Officer',
          };
          const adminRole: AdminRole = roleMap[dbRole] || 'Support Executive';

          const adminUser: AdminUser = {
            uid: profile.id || session.uid || '',
            fullName: profile.full_name || 'Admin User',
            email,
            role: adminRole,
            // Store DB role string for accurate menu rendering
            ...(dbRole ? { dbRole } : {}),
            state: profile.state || '',
            district: profile.district || '',
            mandal: profile.mandal || '',
            active: profile.is_active !== false,
            createdAt: profile.created_at || new Date().toISOString(),
            lastLogin: new Date().toISOString(),
          } as any;

          // Also write to ADMIN_SESSION_KEY for backward compat with legacy code
          await AsyncStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(adminUser));
          return adminUser;
        }
      }

      // 2. Fall back to legacy admin session (for backward compat)
      const data = await AsyncStorage.getItem(ADMIN_SESSION_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  logoutAdmin: async (): Promise<void> => {
    const current = await adminService.getCurrentAdmin();
    if (current) {
      await adminService.logAction(current.email, 'Admin Logout', 'Admin logged out');
    }
    await AsyncStorage.removeItem(ADMIN_SESSION_KEY);
  },

  logAction: async (adminEmail: string, action: string, details: string, targetId?: string): Promise<void> => {
    try {
      const newLog: AuditLog = {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        adminEmail,
        action,
        details,
        targetId,
      };

      const existingStr = await AsyncStorage.getItem(ADMIN_LOGS_KEY);
      const logs: AuditLog[] = existingStr ? JSON.parse(existingStr) : [];
      logs.unshift(newLog);
      const trimmed = logs.slice(0, 200);
      await AsyncStorage.setItem(ADMIN_LOGS_KEY, JSON.stringify(trimmed));
    } catch (e) {
      console.warn('[AdminService] Failed to record log:', e);
    }
  },

  getAuditLogs: async (): Promise<AuditLog[]> => {
    try {
      const data = await AsyncStorage.getItem(ADMIN_LOGS_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  getDashboardMetrics: async () => {
    const complaints = await complaintService.getAllComplaints();

    const total = complaints.length;
    const pending = complaints.filter((c: Complaint) => c.status === 'New' || c.status === 'Submitted' || c.status === 'Draft' || c.status === 'Under Review').length;
    const verified = complaints.filter((c: Complaint) => c.status === 'Verified').length;
    const assigned = complaints.filter((c: Complaint) => c.status === 'Assigned').length;
    const inProgress = complaints.filter((c: Complaint) => c.status === 'In Progress' || c.status === 'Work in Progress').length;
    const resolved = complaints.filter((c: Complaint) => c.status === 'Resolved' || c.status === 'Work Completed').length;
    const closed = complaints.filter((c: Complaint) => c.status === 'Closed').length;
    const critical = complaints.filter((c: Complaint) => c.severity === 'Critical').length;
    const high = complaints.filter((c: Complaint) => c.severity === 'High').length;

    const categoryCounts: Record<string, number> = {};
    complaints.forEach((c: Complaint) => {
      const cat = c.issue_category || 'Other';
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });

    const officers = await adminService.getOfficers();
    const activeOfficers = officers.filter((o) => o.status === 'Active').length;

    const villagesSet = new Set(complaints.map((c: Complaint) => c.village).filter(Boolean));

    return {
      total,
      pending,
      verified,
      assigned,
      inProgress,
      resolved,
      closed,
      critical,
      high,
      categoryCounts,
      activeOfficers,
      activeVillages: villagesSet.size || 12,
    };
  },

  getOfficers: async (): Promise<GovernmentOfficer[]> => {
    try {
      const data = await AsyncStorage.getItem(OFFICERS_KEY);
      if (data) return JSON.parse(data);
      await AsyncStorage.setItem(OFFICERS_KEY, JSON.stringify(SEED_OFFICERS));
      return SEED_OFFICERS;
    } catch {
      return SEED_OFFICERS;
    }
  },

  addOfficer: async (officerData: Omit<GovernmentOfficer, 'id' | 'assignedCasesCount' | 'completedCasesCount' | 'performanceRating'>): Promise<GovernmentOfficer> => {
    const officers = await adminService.getOfficers();
    const newOfficer: GovernmentOfficer = {
      ...officerData,
      id: `off_${Date.now()}`,
      assignedCasesCount: 0,
      completedCasesCount: 0,
      performanceRating: 5.0,
    };
    officers.unshift(newOfficer);
    await AsyncStorage.setItem(OFFICERS_KEY, JSON.stringify(officers));
    return newOfficer;
  },

  updateOfficer: async (id: string, updates: Partial<GovernmentOfficer>): Promise<void> => {
    const officers = await adminService.getOfficers();
    const idx = officers.findIndex((o) => o.id === id);
    if (idx !== -1) {
      officers[idx] = { ...officers[idx], ...updates };
      await AsyncStorage.setItem(OFFICERS_KEY, JSON.stringify(officers));
    }
  },

  deleteOfficer: async (id: string): Promise<void> => {
    const officers = await adminService.getOfficers();
    const filtered = officers.filter((o) => o.id !== id);
    await AsyncStorage.setItem(OFFICERS_KEY, JSON.stringify(filtered));
  },

  updateComplaintStatus: async (
    complaintId: string,
    status: Complaint['status'],
    adminRemarks?: string,
    assignedOfficerName?: string,
    repairPhotoUrl?: string
  ): Promise<void> => {
    await complaintService.updateComplaintStatus(complaintId, status, adminRemarks, assignedOfficerName, repairPhotoUrl);
    const admin = await adminService.getCurrentAdmin();
    if (admin) {
      await adminService.logAction(
        admin.email,
        'Update Complaint Status',
        `Changed status to ${status}${assignedOfficerName ? ` and assigned to ${assignedOfficerName}` : ''}`,
        complaintId
      );
    }
  },

  getOverdueComplaints: async () => {
    const complaints = await complaintService.getAllComplaints();
    const now = new Date().getTime();

    return complaints.filter((c: Complaint) => {
      if (c.status === 'Resolved' || c.status === 'Closed') return false;
      const created = new Date(c.created_at).getTime();
      const ageHours = (now - created) / (1000 * 60 * 60);

      if (c.severity === 'Critical' && ageHours > 24) return true;
      if (c.severity === 'High' && ageHours > 72) return true;
      if (c.severity === 'Medium' && ageHours > 168) return true;
      if (c.severity === 'Low' && ageHours > 336) return true;

      return false;
    });
  },

  // ── Hierarchical Admin Invitation System ───────────────────────────────────
  createAdminInvitation: async (
    creatorAdmin: AdminUser,
    invData: {
      email: string;
      fullName?: string;
      employeeId?: string;
      designation?: string;
      role: AdminRole;
      departmentId?: string;
      stateId?: string;
      districtId?: string;
      mandalId?: string;
    }
  ): Promise<{ success: boolean; invitationLink?: string; token?: string; error?: string }> => {
    const creatorRole = creatorAdmin.role.toLowerCase();
    const targetRole = invData.role.toLowerCase();

    // Enforce Section 40 Access Control Table:
    // Super Admin ➔ State, District, Mandal, Officer
    // State Admin ➔ District Admin (strictly within their state_id)
    // District Admin ➔ Mandal Admin (strictly within their district_id)
    // Mandal Admin ➔ Department Officer (strictly within their mandal_id)
    if (creatorRole.includes('state') && targetRole.includes('state')) {
      return { success: false, error: 'State Admins cannot create other State Admins.' };
    }
    if (creatorRole.includes('district') && (targetRole.includes('state') || targetRole.includes('super'))) {
      return { success: false, error: 'District Admins can only create Mandal Admins or Local Officers.' };
    }
    if (creatorRole.includes('mandal') && !targetRole.includes('officer') && !targetRole.includes('executive') && !targetRole.includes('verification')) {
      return { success: false, error: 'Mandal Admins can only invite Local Department Officers.' };
    }

    // Auto-enforce creator's jurisdiction on target invitation
    const finalState = creatorRole.includes('super') ? (invData.stateId || 'Andhra Pradesh') : (creatorAdmin.state || 'Andhra Pradesh');
    const finalDistrict = creatorRole.includes('super') || creatorRole.includes('state') ? (invData.districtId || creatorAdmin.district) : creatorAdmin.district;
    const finalMandal = creatorRole.includes('super') || creatorRole.includes('state') || creatorRole.includes('district') ? (invData.mandalId || creatorAdmin.mandal) : creatorAdmin.mandal;

    const token = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days expiration

    const payload: any = {
      email: invData.email.trim().toLowerCase(),
      full_name: invData.fullName || '',
      employee_id: invData.employeeId || '',
      designation: invData.designation || '',
      role: invData.role,
      department_id: invData.departmentId || '',
      state_id: finalState,
      district_id: finalDistrict || '',
      mandal_id: finalMandal || '',
      created_by: creatorAdmin.uid,
      created_by_email: creatorAdmin.email,
      token,
      status: 'pending',
      expires_at: expiresAt,
      created_at: new Date().toISOString(),
    };

    try {
      const { data, error } = await supabase.from('admin_invitations').insert([payload]).select();
      if (!error && data && data[0]) {
        await adminService.logAction(creatorAdmin.email, 'Create Admin Invitation', `Invited ${payload.email} as ${payload.role} in ${payload.mandal_id || payload.district_id || payload.state_id}`, data[0].id);
      }
    } catch (_) {}

    // Fallback local storage
    const existingStr = await AsyncStorage.getItem('grammapp_admin_invitations');
    const list: AdminInvitation[] = existingStr ? JSON.parse(existingStr) : [];
    const newInv: AdminInvitation = { ...payload, id: `inv_${Date.now()}` };
    list.unshift(newInv);
    await AsyncStorage.setItem('grammapp_admin_invitations', JSON.stringify(list));

    const invitationLink = `http://localhost:8081/admin/accept-invitation?token=${token}`;
    return { success: true, invitationLink, token };
  },

  getAdminInvitations: async (): Promise<AdminInvitation[]> => {
    try {
      const { data, error } = await supabase.from('admin_invitations').select('*').order('created_at', { ascending: false });
      if (!error && data) {
        return data as AdminInvitation[];
      }
    } catch (_) {}

    try {
      const data = await AsyncStorage.getItem('grammapp_admin_invitations');
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  verifyInvitationToken: async (token: string): Promise<AdminInvitation | null> => {
    if (!token) return null;
    try {
      const { data, error } = await supabase.from('admin_invitations').select('*').eq('token', token).maybeSingle();
      if (!error && data && data.status === 'pending') {
        return data as AdminInvitation;
      }
    } catch (_) {}

    try {
      const existingStr = await AsyncStorage.getItem('grammapp_admin_invitations');
      const list: AdminInvitation[] = existingStr ? JSON.parse(existingStr) : [];
      const match = list.find((i) => i.token === token && i.status === 'pending');
      return match || null;
    } catch {
      return null;
    }
  },

  acceptAdminInvitation: async (
    token: string,
    password: string,
    fullName?: string,
    employeeId?: string,
    designation?: string
  ): Promise<{ success: boolean; admin?: AdminUser; error?: string }> => {
    const inv = await adminService.verifyInvitationToken(token);
    if (!inv) {
      return { success: false, error: 'Invalid, expired, or previously accepted invitation link.' };
    }

    const acceptedName = fullName || inv.full_name || 'Official Officer';
    const acceptedEmpId = employeeId || inv.employee_id || `EMP-${Date.now().toString().slice(-6)}`;
    const acceptedDesig = designation || inv.designation || 'Government Official';

    const newAdmin: AdminUser = {
      uid: `admin_${Date.now()}`,
      fullName: acceptedName,
      email: inv.email,
      role: inv.role,
      department: inv.department_id || 'Panchayat Raj',
      state: inv.state_id,
      district: inv.district_id,
      mandal: inv.mandal_id,
      active: true,
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    };

    // Update invitation status
    try {
      await supabase.from('admin_invitations').update({ status: 'accepted', accepted_at: new Date().toISOString() }).eq('id', inv.id);
    } catch (_) {}

    try {
      await supabase.from('admin_users').insert([{
        full_name: acceptedName,
        email: inv.email,
        employee_id: acceptedEmpId,
        designation: acceptedDesig,
        role: inv.role,
        department_id: inv.department_id || '',
        state_id: inv.state_id,
        district_id: inv.district_id || '',
        mandal_id: inv.mandal_id || '',
        active: true,
        created_by: inv.created_by || null,
        created_at: new Date().toISOString(),
      }]);
    } catch (_) {}

    // Update local invitation status
    const existingStr = await AsyncStorage.getItem('grammapp_admin_invitations');
    const list: AdminInvitation[] = existingStr ? JSON.parse(existingStr) : [];
    const idx = list.findIndex((i) => i.token === token);
    if (idx !== -1) {
      list[idx].status = 'accepted';
      list[idx].accepted_at = new Date().toISOString();
      await AsyncStorage.setItem('grammapp_admin_invitations', JSON.stringify(list));
    }

    // Set active admin session
    await AsyncStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(newAdmin));
    await adminService.logAction(newAdmin.email, 'Accept Admin Invitation', `Accepted invitation for ${newAdmin.role}`);

    return { success: true, admin: newAdmin };
  },

  revokeAdminInvitation: async (invitationId: string, adminEmail: string): Promise<void> => {
    try {
      await supabase.from('admin_invitations').update({ status: 'revoked' }).eq('id', invitationId);
    } catch (_) {}

    const existingStr = await AsyncStorage.getItem('grammapp_admin_invitations');
    const list: AdminInvitation[] = existingStr ? JSON.parse(existingStr) : [];
    const idx = list.findIndex((i) => i.id === invitationId);
    if (idx !== -1) {
      list[idx].status = 'revoked';
      await AsyncStorage.setItem('grammapp_admin_invitations', JSON.stringify(list));
    }
    await adminService.logAction(adminEmail, 'Revoke Admin Invitation', `Revoked invitation`, invitationId);
  },
};
