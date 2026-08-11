import {
  getComplaintsFromSupabase,
  saveComplaintToSupabase,
  supabase,
  isUUID,
} from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { authService } from './authService';

const COMPLAINTS_LOCAL_KEY = 'grammapp_local_complaints';
const DRAFTS_LOCAL_KEY = 'grammapp_offline_drafts';

export interface Complaint {
  id: string;
  reference_number: string;
  ref_number?: string;
  user_id: string;
  user_name?: string;
  title: string;
  issue_category: string;
  description?: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  confidence_score?: number;
  status:
    | 'DRAFT'
    | 'AI_ANALYZED'
    | 'VERIFICATION_REQUIRED'
    | 'READY_FOR_SUBMISSION'
    | 'PORTAL_OPENED'
    | 'CITIZEN_SUBMITTED'
    | 'REFERENCE_ID_ADDED'
    | 'TRACKING'
    | 'RESOLVED'
    | 'CITIZEN_CONFIRMED'
    | 'CLOSED'
    | 'REOPENED'
    | 'REJECTED'
    | 'New'
    | 'Draft'
    | 'Verified'
    | 'Ready to Submit'
    | 'Submitted'
    | 'Received'
    | 'Under Review'
    | 'Assigned'
    | 'Work in Progress'
    | 'In Progress'
    | 'Work Completed'
    | 'Resolved'
    | 'Rejected'
    | 'Closed';
  state: string;
  district: string;
  mandal: string;
  village: string;
  pincode: string;
  landmark?: string;
  address_text?: string;
  latitude: number;
  longitude: number;
  selected_authority_id?: string;
  recommended_department?: string;
  government_portal_id?: string;
  government_portal_name?: string;
  government_portal_url?: string;
  government_reference_id?: string;
  government_tracking_url?: string;
  reopen_reason?: string;
  reopen_photo_url?: string;
  generated_letter?: string;
  letter_pdf_url?: string;
  submission_method?: string;
  submitted_at?: string;
  resolved_at?: string;
  created_at: string;
  updated_at: string;
  media_url?: string;
  media?: Array<{
    id: string;
    file_url: string;
    media_type: 'Image' | 'Video';
    is_primary: boolean;
  }>;
  ai_analysis?: any;
  ai_result?: any;
  voice_transcript?: string;
  assigned_officer?: string;
  admin_remarks?: string;
  repair_photo_url?: string;
  followups?: any[];
  supporters_count?: number;
  has_supported?: boolean;
  status_history?: Array<{
    id: string;
    status: string;
    description: string;
    source: string;
    created_at: string;
  }>;
}

export const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  'Garbage accumulation': 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=800&q=80',
  'Road Potholes & Damage': 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80',
  'Water Leakage & Drainage': 'https://images.unsplash.com/photo-1541888946425-d0fbb186a5b3?auto=format&fit=crop&w=800&q=80',
  'Streetlight & Power Faults': 'https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=800&q=80',
  'Pothole': 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80',
  'Garbage': 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=800&q=80',
  'Water Leakage': 'https://images.unsplash.com/photo-1541888946425-d0fbb186a5b3?auto=format&fit=crop&w=800&q=80',
  'Other': 'https://images.unsplash.com/photo-1584467735815-f778f274e296?auto=format&fit=crop&w=800&q=80',
};

export const getComplaintImageUri = (c: Complaint): string => {
  if (c?.media && c.media.length > 0 && c.media[0]?.file_url) {
    const url = c.media[0].file_url;
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:image')) {
      return url;
    }
  }

  const category = (c?.issue_category || '').toLowerCase();
  const title = (c?.title || '').toLowerCase();
  const desc = (c?.description || '').toLowerCase();
  const fullText = `${category} ${title} ${desc}`;

  if (
    fullText.includes('pothole') ||
    fullText.includes('road') ||
    fullText.includes('asphalt') ||
    fullText.includes('street') ||
    fullText.includes('highway') ||
    fullText.includes('bridge')
  ) {
    return 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80';
  }
  if (
    fullText.includes('water') ||
    fullText.includes('drain') ||
    fullText.includes('leak') ||
    fullText.includes('tap') ||
    fullText.includes('sewage') ||
    fullText.includes('pipe')
  ) {
    return 'https://images.unsplash.com/photo-1541888946425-d0fbb186a5b3?auto=format&fit=crop&w=800&q=80';
  }
  if (
    fullText.includes('electric') ||
    fullText.includes('light') ||
    fullText.includes('pole') ||
    fullText.includes('wire') ||
    fullText.includes('power') ||
    fullText.includes('transformer')
  ) {
    return 'https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=800&q=80';
  }
  if (
    fullText.includes('garbage') ||
    fullText.includes('trash') ||
    fullText.includes('waste') ||
    fullText.includes('sanitation') ||
    fullText.includes('clean')
  ) {
    return 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?auto=format&fit=crop&w=800&q=80';
  }

  return DEFAULT_CATEGORY_IMAGES[c?.issue_category || ''] || 'https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=800&q=80';
};

export const convertUriToBase64 = async (uri: string): Promise<string> => {
  if (!uri || uri.startsWith('http://') || uri.startsWith('https://') || uri.startsWith('data:image')) {
    return uri;
  }
  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result as string);
      };
      reader.onerror = () => {
        resolve(uri);
      };
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    return uri;
  }
};

const generateUUID = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

// ── Complaint Service ─────────────────────────────────────────────────────────

export const complaintService = {
  clearAllLocalComplaints: async (): Promise<void> => {
    try {
      if (Platform.OS === 'web' && typeof window !== 'undefined' && window.localStorage) {
        Object.keys(window.localStorage).forEach((k) => {
          if (k.includes('complaint') || k.includes('draft') || k.includes('GM-') || k.includes('grammapp')) {
            window.localStorage.removeItem(k);
          }
        });
      }
      const keys = await AsyncStorage.getAllKeys();
      for (const k of keys) {
        if (k.includes('complaint') || k.includes('draft') || k.includes('GM-') || k.includes('grammapp')) {
          await AsyncStorage.removeItem(k).catch(() => {});
        }
      }
    } catch (err) {
      console.warn('Error clearing local complaints:', err);
    }
  },

  deleteAllUserDataFromDatabase: async (): Promise<{ success: boolean; error?: string }> => {
    try {
      // 1. Wipe local browser/device storage
      await complaintService.clearAllLocalComplaints();

      // 2. Wipe Supabase tables
      await supabase.from('complaint_supporters').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('complaint_followups').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('complaint_status_history').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('ai_analysis').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('complaint_media').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('notifications').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('complaints').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      return { success: true };
    } catch (err: any) {
      console.warn('Delete all user data error:', err);
      return { success: false, error: err.message };
    }
  },

  getComplaints: async (userId: string): Promise<Complaint[]> => {
    if (!userId || userId === 'mock-user-uuid') {
      return [];
    }

    let dbComplaints: Complaint[] = [];

    // ── Fetch from Supabase for this user ───────────────────────────────────
    try {
      const remoteData = await getComplaintsFromSupabase({ userId });
      dbComplaints = remoteData.map((d: any) => ({
        id: d.id,
        reference_number: d.reference_number || d.ref_number || `GM-${d.id.slice(0, 6)}`,
        ref_number: d.reference_number || d.ref_number,
        user_id: d.user_id || '',
        title: d.title || 'Civic Issue',
        issue_category: d.issue_category || 'Other',
        description: d.description || '',
        severity: d.severity || 'Medium',
        status: d.status || 'Submitted',
        state: d.state || '',
        district: d.district || '',
        mandal: d.mandal || '',
        village: d.village || '',
        pincode: d.pincode || '',
        landmark: d.landmark || '',
        address_text: d.address_text || '',
        latitude: d.latitude || 16.3067,
        longitude: d.longitude || 80.4365,
        created_at: d.created_at || d.submitted_at || new Date().toISOString(),
        updated_at: d.updated_at || d.submitted_at || new Date().toISOString(),
      }));
    } catch (err) {
      console.warn('[Supabase] Could not fetch complaints:', err);
    }

    // ── Fetch user specific local storage ──────────────────────────────────────
    let localComplaints: Complaint[] = [];
    try {
      const val = await AsyncStorage.getItem(`${COMPLAINTS_LOCAL_KEY}_${userId}`);
      if (val) {
        const parsed = JSON.parse(val);
        if (Array.isArray(parsed)) {
          localComplaints = parsed.filter((c: any) => c.user_id === userId || !c.user_id);
        }
      }
    } catch (_) {}

    const map = new Map<string, Complaint>();
    dbComplaints.forEach((c) => {
      const key = c.reference_number || c.id;
      if (key) map.set(key, c);
    });
    localComplaints.forEach((c) => {
      const key = c.reference_number || c.id;
      if (key && !map.has(key)) map.set(key, c);
    });

    const merged = Array.from(map.values()).map((item) => ({
      ...item,
      ref_number: item.ref_number || item.reference_number,
      media_url: item.media_url || item.media?.[0]?.file_url,
      ai_result: item.ai_result || item.ai_analysis,
    }));

    if (merged.length > 0) {
      await AsyncStorage.setItem(`${COMPLAINTS_LOCAL_KEY}_${userId}`, JSON.stringify(merged));
    }
    return merged;
  },

  getAllComplaints: async (): Promise<Complaint[]> => {
    try {
      const remoteData = await getComplaintsFromSupabase();
      return remoteData.map((d: any) => ({
        id: d.id,
        reference_number: d.reference_number || d.ref_number || `GM-${d.id.slice(0, 6)}`,
        ref_number: d.reference_number || d.ref_number,
        user_id: d.user_id || '',
        title: d.title || 'Civic Issue',
        issue_category: d.issue_category || 'Other',
        description: d.description || '',
        severity: d.severity || 'Medium',
        status: d.status || 'Submitted',
        state: d.state || '',
        district: d.district || '',
        mandal: d.mandal || '',
        village: d.village || '',
        pincode: d.pincode || '',
        landmark: d.landmark || '',
        address_text: d.address_text || '',
        latitude: d.latitude || 16.3067,
        longitude: d.longitude || 80.4365,
        created_at: d.created_at || d.submitted_at || new Date().toISOString(),
        updated_at: d.updated_at || d.submitted_at || new Date().toISOString(),
      }));
    } catch (_) {
      return [];
    }
  },

  getComplaintById: async (id: string): Promise<Complaint | null> => {
    return complaintService.getComplaintDetails(id);
  },

  updateComplaintStatus: async (
    complaintId: string,
    status: Complaint['status'],
    adminRemarks?: string,
    assignedOfficerName?: string,
    repairPhotoUrl?: string
  ): Promise<void> => {
    const complaints = await complaintService.getAllComplaints();
    const idx = complaints.findIndex((c) => c.id === complaintId);

    if (idx !== -1) {
      const target = complaints[idx];
      target.status = status;
      if (adminRemarks !== undefined) target.admin_remarks = adminRemarks;
      if (assignedOfficerName !== undefined) target.assigned_officer = assignedOfficerName;
      if (repairPhotoUrl !== undefined) target.repair_photo_url = repairPhotoUrl;
      target.updated_at = new Date().toISOString();

      complaints[idx] = target;
      await AsyncStorage.setItem(COMPLAINTS_LOCAL_KEY, JSON.stringify(complaints));

      try {
        if (isUUID(complaintId)) {
          await supabase
            .from('complaints')
            .update({
              status,
              updated_at: new Date().toISOString(),
            })
            .eq('id', complaintId);
        }
      } catch (_) {}
    }
  },

  getComplaintDetails: async (complaintId: string): Promise<Complaint | null> => {
    const drafts = await complaintService.getOfflineDrafts();
    const draftC = drafts.find((d) => d.id === complaintId);
    if (draftC) return draftC;

    try {
      if (isUUID(complaintId)) {
        const { data, error } = await supabase
          .from('complaints')
          .select('*')
          .eq('id', complaintId)
          .maybeSingle();

        if (data && !error) {
          return {
            id: data.id,
            reference_number: data.reference_number || `GM-${data.id.slice(0, 6)}`,
            ref_number: data.reference_number,
            user_id: data.user_id || '',
            title: data.title || 'Civic Issue',
            issue_category: data.issue_category || 'Other',
            description: data.description || '',
            severity: data.severity || 'Medium',
            status: data.status || 'Submitted',
            state: data.state || '',
            district: data.district || '',
            mandal: data.mandal || '',
            village: data.village || '',
            pincode: data.pincode || '',
            landmark: data.landmark || '',
            address_text: data.address_text || '',
            latitude: data.latitude || 16.3067,
            longitude: data.longitude || 80.4365,
            created_at: data.created_at || new Date().toISOString(),
            updated_at: data.updated_at || new Date().toISOString(),
          };
        }
      }
    } catch (err) {
      console.warn('[Supabase] Could not fetch complaint details:', err);
    }

    const allLocal = await complaintService.getAllComplaints();
    return allLocal.find((c) => c.id === complaintId) || null;
  },

  createComplaint: async (
    complaintData: Partial<Complaint>,
    mediaFiles: Array<{ uri: string; type: 'Image' | 'Video' }> = []
  ): Promise<Complaint> => {
    const user = await authService.getCurrentUser();
    let profile = await authService.getProfile(user?.id || '');

    if (!profile) {
      profile = {
        id: generateUUID(),
        full_name: 'Resident User',
        email: user?.email || '',
        address_line: 'Main Road',
        state: 'Andhra Pradesh',
        district: 'Guntur',
        mandal: 'Medikonduru',
        village: 'Korrapadu',
        pincode: '522509',
        preferred_language: 'te',
      };
      await authService.saveProfile(profile);
    }

    const complaintId =
      complaintData.id && isUUID(complaintData.id) ? complaintData.id : generateUUID();
    const refNumber = `GM-${Math.floor(100000 + Math.random() * 900000)}`;

    const processedMedia = mediaFiles.map((m, idx) => ({
      id: generateUUID(),
      file_url: m.uri,
      media_type: m.type,
      is_primary: idx === 0,
    }));

    const newComplaint: Complaint = {
      id: complaintId,
      reference_number: refNumber,
      user_id: profile.id || generateUUID(),
      title: complaintData.title || `Issue: ${complaintData.issue_category}`,
      issue_category: complaintData.issue_category || 'Other',
      description: complaintData.description || '',
      severity: complaintData.severity || 'Medium',
      confidence_score: complaintData.confidence_score || 100,
      status: complaintData.status || 'Submitted',
      state: complaintData.state || profile.state || 'Andhra Pradesh',
      district: complaintData.district || profile.district || 'Guntur',
      mandal: complaintData.mandal || profile.mandal || 'Medikonduru',
      village: complaintData.village || profile.village || 'Korrapadu',
      pincode: complaintData.pincode || profile.pincode || '522509',
      landmark: complaintData.landmark || '',
      address_text: complaintData.address_text || profile.address_line,
      latitude: complaintData.latitude || profile.latitude || 16.3312,
      longitude: complaintData.longitude || profile.longitude || 80.2584,
      selected_authority_id: complaintData.selected_authority_id || undefined,
      generated_letter: complaintData.generated_letter || '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      media: processedMedia,
      supporters_count: 0,
      has_supported: false,
    };

    await complaintService.saveOfflineDraft(newComplaint);
    return newComplaint;
  },

  saveOfflineDraft: async (complaint: Complaint): Promise<void> => {
    const userId = complaint.user_id;
    if (!userId || userId === 'mock-user-uuid') return;
    const drafts = await complaintService.getOfflineDrafts(userId);
    const updated = drafts.filter((d) => d.id !== complaint.id);
    updated.push(complaint);
    await AsyncStorage.setItem(`${DRAFTS_LOCAL_KEY}_${userId}`, JSON.stringify(updated));
  },

  getOfflineDrafts: async (userId?: string): Promise<Complaint[]> => {
    if (!userId || userId === 'mock-user-uuid') return [];
    try {
      const drafts = await AsyncStorage.getItem(`${DRAFTS_LOCAL_KEY}_${userId}`);
      return drafts ? JSON.parse(drafts) : [];
    } catch (_) {
      return [];
    }
  },

  deleteOfflineDraft: async (id: string, userId?: string): Promise<void> => {
    if (!userId) {
      try {
        const keys = await AsyncStorage.getAllKeys();
        const draftKeys = keys.filter((k) => k.startsWith(DRAFTS_LOCAL_KEY));
        for (const dk of draftKeys) {
          const val = await AsyncStorage.getItem(dk);
          if (val) {
            const parsed: Complaint[] = JSON.parse(val);
            const filtered = parsed.filter((d) => d.id !== id);
            await AsyncStorage.setItem(dk, JSON.stringify(filtered));
          }
        }
      } catch (_) {}
      return;
    }
    const drafts = await complaintService.getOfflineDrafts(userId);
    const filtered = drafts.filter((d) => d.id !== id);
    await AsyncStorage.setItem(`${DRAFTS_LOCAL_KEY}_${userId}`, JSON.stringify(filtered));
  },

  submitComplaint: async (
    complaintInput: string | Complaint,
    submissionMethod: string
  ): Promise<{ success: boolean; refNumber: string; error?: string }> => {
    let details: Complaint | null = null;
    if (typeof complaintInput === 'string') {
      details = await complaintService.getComplaintDetails(complaintInput);
    } else {
      details = complaintInput;
    }

    if (!details) {
      return { success: false, refNumber: '', error: 'Complaint details not found.' };
    }

    const updated: Complaint = {
      ...details,
      status: 'Submitted',
      submission_method: submissionMethod,
      submitted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const user = await authService.getCurrentUser();
    const userId = user?.id || 'user_local';
    const list = await complaintService.getComplaints(userId);
    const filteredList = list.filter((c) => c.id !== details!.id);
    filteredList.unshift(updated);
    await AsyncStorage.setItem(`${COMPLAINTS_LOCAL_KEY}_${userId}`, JSON.stringify(filteredList));

    await complaintService.deleteOfflineDraft(details.id);

    // Asynchronously save to Supabase
    saveComplaintToSupabase(updated).catch(() => {});

    return { success: true, refNumber: updated.reference_number };
  },

  getNearbyIssues: async (
    latitude: number,
    longitude: number,
    village: string
  ): Promise<Complaint[]> => {
    try {
      const remoteData = await getComplaintsFromSupabase({ village });
      if (remoteData && remoteData.length > 0) {
        return remoteData.map((d: any) => ({
          id: d.id,
          reference_number: d.reference_number || `GM-${d.id.slice(0, 6)}`,
          user_id: d.user_id || '',
          title: d.title || 'Civic Issue',
          issue_category: d.issue_category || 'Other',
          description: d.description || '',
          severity: d.severity || 'Medium',
          status: d.status || 'Submitted',
          state: d.state || '',
          district: d.district || '',
          mandal: d.mandal || '',
          village: d.village || '',
          pincode: d.pincode || '',
          latitude: d.latitude || 16.3067,
          longitude: d.longitude || 80.4365,
          created_at: d.created_at || new Date().toISOString(),
          updated_at: d.updated_at || new Date().toISOString(),
        }));
      }
    } catch (err) {
      console.warn('[Supabase] Failed to query nearby issues:', err);
    }
    return complaintService.getAllComplaints();
  },

  supportComplaint: async (complaintId: string): Promise<{ success: boolean; error?: string }> => {
    const user = await authService.getCurrentUser();
    const profile = await authService.getProfile(user?.id || 'mock-user-uuid');
    if (!profile) return { success: false, error: 'Profile not loaded.' };

    try {
      if (isUUID(complaintId) && isUUID(profile.id || '')) {
        await supabase.from('complaint_supporters').upsert({
          complaint_id: complaintId,
          user_id: profile.id,
          support_type: 'Support',
          created_at: new Date().toISOString(),
        });
      }
      return { success: true };
    } catch (err: any) {
      console.warn('[Supabase] Support complaint warning:', err.message);
      return { success: true };
    }
  },

  addFollowup: async (
    complaintId: string,
    message: string,
    attachmentUrl?: string
  ): Promise<{ success: boolean; followup?: any; error?: string }> => {
    const user = await authService.getCurrentUser();
    const profile = await authService.getProfile(user?.id || 'mock-user-uuid');

    const followupData = {
      id: generateUUID(),
      complaint_id: complaintId,
      user_id: profile?.id || null,
      message,
      attachment_url: attachmentUrl || null,
      created_at: new Date().toISOString(),
    };

    try {
      if (isUUID(complaintId) && isUUID(profile?.id || '')) {
        await supabase.from('complaint_followups').insert({
          complaint_id: complaintId,
          user_id: profile?.id,
          message,
          attachment_url: attachmentUrl || null,
          created_at: new Date().toISOString(),
        });
      }
      return { success: true, followup: followupData };
    } catch (err: any) {
      console.warn('[Supabase] Followup save warning:', err.message);
      return { success: true, followup: followupData };
    }
  },

  getAuthorities: async (
    state: string,
    district: string,
    mandal: string,
    village: string
  ): Promise<any[]> => {
    try {
      const { data, error } = await supabase
        .from('authorities')
        .select('*')
        .eq('state', state)
        .eq('district', district)
        .eq('mandal', mandal);

      if (data && data.length > 0 && !error) {
        return data;
      }
    } catch (err) {
      console.warn('[Supabase] Failed to fetch authorities, using regional fallback:', err);
    }

    return [
      {
        id: 'd1111111-1111-1111-1111-111111111111',
        authority_name: `${village} Gram Panchayat`,
        department: 'Gram Panchayat',
        office_address: `Panchayat Office, Main Road, ${village}, ${district} District`,
        email: `${village.toLowerCase()}.panchayat@ap.gov.in`,
        phone_number: '08644-242001',
        supported_issue_categories: [
          'Potholes', 'Streetlight problems', 'Water leakage',
          'Drainage blockage', 'Garbage accumulation', 'Damaged public taps', 'Sewage overflow',
        ],
      },
      {
        id: 'd2222222-2222-2222-2222-222222222222',
        authority_name: `${mandal} Electricity Department`,
        department: 'Electricity Department',
        office_address: `AP Transco Sub-station, Bypass Road, ${mandal}`,
        email: `ee.${mandal.toLowerCase()}@aptransco.co.in`,
        phone_number: '9440811223',
        supported_issue_categories: ['Broken electric poles', 'Fallen electric wires', 'Streetlight problems'],
      },
      {
        id: 'd3333333-3333-3333-3333-333333333333',
        authority_name: `${district} Roads & Buildings Office`,
        department: 'Roads & Buildings Department',
        office_address: `R&B Divisional Office, Near Station, ${district}`,
        email: `ee.${district.toLowerCase()}.rb@ap.gov.in`,
        phone_number: '08644-223405',
        supported_issue_categories: ['Potholes', 'Damaged roads', 'Damaged bridges', 'Flooded roads'],
      },
    ];
  },

  addGovernmentReferenceId: async (
    complaintId: string,
    refId: string
  ): Promise<{ success: boolean; error?: string }> => {
    const details = await complaintService.getComplaintDetails(complaintId);
    if (!details) return { success: false, error: 'Complaint not found.' };

    details.government_reference_id = refId;
    details.status = 'REFERENCE_ID_ADDED';
    details.updated_at = new Date().toISOString();

    const user = await authService.getCurrentUser();
    const userId = user?.id || details.user_id;

    const list = await complaintService.getComplaints(userId);
    const updatedList = list.map((c) => (c.id === complaintId ? details : c));
    await AsyncStorage.setItem(`${COMPLAINTS_LOCAL_KEY}_${userId}`, JSON.stringify(updatedList));

    try {
      if (isUUID(complaintId)) {
        await supabase
          .from('complaints')
          .update({
            government_reference_id: refId,
            status: 'REFERENCE_ID_ADDED',
            updated_at: new Date().toISOString(),
          })
          .eq('id', complaintId);

        await supabase.from('complaint_status_history').insert({
          complaint_id: complaintId,
          status: 'REFERENCE_ID_ADDED',
          new_status: 'REFERENCE_ID_ADDED',
          description: `Citizen recorded Government Reference ID: ${refId}`,
          source: 'Citizen Updated',
          created_at: new Date().toISOString(),
        });
      }
    } catch (_) {}

    return { success: true };
  },

  updateStatusByCitizen: async (
    complaintId: string,
    newStatus: Complaint['status'],
    note?: string
  ): Promise<{ success: boolean; error?: string }> => {
    const details = await complaintService.getComplaintDetails(complaintId);
    if (!details) return { success: false, error: 'Complaint not found.' };

    details.status = newStatus;
    details.updated_at = new Date().toISOString();

    const user = await authService.getCurrentUser();
    const userId = user?.id || details.user_id;

    const list = await complaintService.getComplaints(userId);
    const updatedList = list.map((c) => (c.id === complaintId ? details : c));
    await AsyncStorage.setItem(`${COMPLAINTS_LOCAL_KEY}_${userId}`, JSON.stringify(updatedList));

    try {
      if (isUUID(complaintId)) {
        await supabase
          .from('complaints')
          .update({
            status: newStatus,
            updated_at: new Date().toISOString(),
          })
          .eq('id', complaintId);

        await supabase.from('complaint_status_history').insert({
          complaint_id: complaintId,
          status: newStatus,
          new_status: newStatus,
          description: note || `Status updated manually by citizen to: ${newStatus}`,
          source: 'Citizen Updated',
          created_at: new Date().toISOString(),
        });
      }
    } catch (_) {}

    return { success: true };
  },

  confirmResolution: async (
    complaintId: string,
    isFixed: boolean,
    reopenReason?: string,
    reopenPhotoUri?: string
  ): Promise<{ success: boolean; newStatus: string; error?: string }> => {
    const details = await complaintService.getComplaintDetails(complaintId);
    if (!details) return { success: false, newStatus: '', error: 'Complaint not found.' };

    const newStatus = isFixed ? 'CLOSED' : 'REOPENED';
    details.status = newStatus as any;
    if (!isFixed && reopenReason) {
      details.reopen_reason = reopenReason;
      if (reopenPhotoUri) details.reopen_photo_url = reopenPhotoUri;
    }
    details.updated_at = new Date().toISOString();

    const user = await authService.getCurrentUser();
    const userId = user?.id || details.user_id;

    const list = await complaintService.getComplaints(userId);
    const updatedList = list.map((c) => (c.id === complaintId ? details : c));
    await AsyncStorage.setItem(`${COMPLAINTS_LOCAL_KEY}_${userId}`, JSON.stringify(updatedList));

    try {
      if (isUUID(complaintId)) {
        await supabase
          .from('complaints')
          .update({
            status: newStatus,
            reopen_reason: isFixed ? null : reopenReason,
            reopen_photo_url: isFixed ? null : reopenPhotoUri,
            updated_at: new Date().toISOString(),
          })
          .eq('id', complaintId);

        await supabase.from('complaint_status_history').insert({
          complaint_id: complaintId,
          status: newStatus,
          new_status: newStatus,
          description: isFixed
            ? 'Citizen confirmed issue fixed — Complaint Closed'
            : `Citizen reported issue still exists — Complaint Reopened: ${reopenReason || ''}`,
          source: 'Citizen Confirmed',
          created_at: new Date().toISOString(),
        });
      }
    } catch (_) {}

    return { success: true, newStatus };
  },
};

