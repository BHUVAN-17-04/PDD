import { createClient } from '@supabase/supabase-js';

// NOTE: Never hardcode secrets here. Set these in your .env file (gitignored).
// See .env.example for required variables.
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.EXPO_PUBLIC_SUPABASE_KEY ||
  '';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const isUUID = (str: string): boolean => {
  return Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));
};

export const getProfileFromSupabase = async (emailOrId: string) => {
  try {
    const isId = isUUID(emailOrId);
    const query = supabase.from('profiles').select('*');
    const { data, error } = isId
      ? await query.eq('id', emailOrId).maybeSingle()
      : await query.eq('email', emailOrId.trim().toLowerCase()).maybeSingle();

    if (error) return null;
    return data;
  } catch (_) {
    return null;
  }
};

export const saveProfileToSupabase = async (profile: any) => {
  try {
    const rawEmail = profile.email ? profile.email.trim().toLowerCase() : '';
    const email = rawEmail || (profile.id ? `user_${profile.id}@grammapp.local` : `user_${Date.now()}@grammapp.local`);

    let existing: any = null;
    if (rawEmail) {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('email', rawEmail)
        .maybeSingle();
      if (data && data.id) {
        existing = data;
      }
    } else if (isUUID(profile.id)) {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', profile.id)
        .maybeSingle();
      if (data && data.id) {
        existing = data;
      }
    }

    if (existing) {
      // Build dynamic update payload — only include non-empty provided fields to preserve existing user data
      const updatePayload: any = {
        updated_at: new Date().toISOString(),
      };
      if (profile.full_name || profile.name) updatePayload.full_name = profile.full_name || profile.name;
      if (profile.address_line || profile.address) updatePayload.address_line = profile.address_line || profile.address;
      if (profile.state) updatePayload.state = profile.state;
      if (profile.district) updatePayload.district = profile.district;
      if (profile.mandal) updatePayload.mandal = profile.mandal;
      if (profile.village) updatePayload.village = profile.village;
      if (profile.pincode) updatePayload.pincode = profile.pincode;
      if (profile.latitude !== undefined && profile.latitude !== null) updatePayload.latitude = profile.latitude;
      if (profile.longitude !== undefined && profile.longitude !== null) updatePayload.longitude = profile.longitude;
      if (profile.preferred_language) updatePayload.preferred_language = profile.preferred_language;

      const { data, error } = await supabase
        .from('profiles')
        .update(updatePayload)
        .eq('id', existing.id)
        .select();

      return { success: !error, data, error, profileId: data?.[0]?.id || existing.id };
    } else {
      // Insert new profile
      const insertPayload: any = {
        full_name: profile.full_name || profile.name || 'Resident User',
        email: email,
        address_line: profile.address_line || profile.address || '',
        state: profile.state || '',
        district: profile.district || '',
        mandal: profile.mandal || '',
        village: profile.village || '',
        pincode: profile.pincode || '',
        latitude: profile.latitude || null,
        longitude: profile.longitude || null,
        preferred_language: profile.preferred_language || 'en',
        updated_at: new Date().toISOString(),
      };

      if (isUUID(profile.id)) {
        insertPayload.id = profile.id;
      }

      const { data, error } = await supabase
        .from('profiles')
        .insert([insertPayload])
        .select();

      return { success: !error, data, error, profileId: data?.[0]?.id };
    }
  } catch (e: any) {
    return { success: false, error: e?.message || 'Error saving profile' };
  }
};

export const getComplaintsFromSupabase = async (filters?: {
  userId?: string;
  userEmail?: string;
  state?: string;
  district?: string;
  mandal?: string;
  village?: string;
  status?: string;
}) => {
  try {
    let query = supabase.from('complaints').select('*').order('created_at', { ascending: false });

    if (filters?.userId && isUUID(filters.userId)) {
      query = query.eq('user_id', filters.userId);
    }
    if (filters?.state) {
      query = query.eq('state', filters.state);
    }
    if (filters?.district) {
      query = query.eq('district', filters.district);
    }
    if (filters?.mandal) {
      query = query.eq('mandal', filters.mandal);
    }
    if (filters?.village) {
      query = query.eq('village', filters.village);
    }
    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    const { data, error } = await query;
    if (error) return [];
    return data || [];
  } catch (_) {
    return [];
  }
};

export const saveComplaintToSupabase = async (complaint: any) => {
  try {
    let validUserId: string | null = null;
    if (isUUID(complaint.user_id)) {
      validUserId = complaint.user_id;
    }

    const targetEmail = complaint.user_email || complaint.email;
    if (!validUserId && targetEmail) {
      const { data: matchProf } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', targetEmail.trim().toLowerCase())
        .maybeSingle();
      if (matchProf?.id) {
        validUserId = matchProf.id;
      }
    }

    if (!validUserId) {
      const { data: firstProfile } = await supabase.from('profiles').select('id').limit(1).maybeSingle();
      if (firstProfile?.id) {
        validUserId = firstProfile.id;
      }
    }

    if (!validUserId) {
      const saveRes = await saveProfileToSupabase({
        full_name: 'Resident User',
        email: targetEmail || `resident_${Date.now()}@grammapp.local`,
      });
      if (saveRes.data && saveRes.data[0]?.id) {
        validUserId = saveRes.data[0].id;
      }
    }

    const payload: any = {
      reference_number: complaint.reference_number || complaint.ref_number || `GRM-${Date.now()}`,
      user_id: validUserId,
      title: complaint.title || `Issue: ${complaint.issue_category || 'Civic Problem'}`,
      issue_category: complaint.issue_category || 'Other',
      description: complaint.description || '',
      severity: complaint.severity || 'Medium',
      confidence_score: complaint.confidence_score || 100,
      status: complaint.status || 'READY_FOR_SUBMISSION',
      state: complaint.state || 'Andhra Pradesh',
      district: complaint.district || 'Guntur',
      mandal: complaint.mandal || 'Medikonduru',
      village: complaint.village || 'Korrapadu',
      landmark: complaint.landmark || '',
      address_text: complaint.address_text || '',
      latitude: complaint.latitude || 16.3067,
      longitude: complaint.longitude || 80.4365,
      recommended_department: complaint.recommended_department || null,
      government_portal_id: complaint.government_portal_id || null,
      complaint_letter: complaint.complaint_letter || complaint.generated_letter || '',
      generated_letter: complaint.generated_letter || complaint.complaint_letter || '',
      government_reference_id: complaint.government_reference_id || null,
      government_tracking_url: complaint.government_tracking_url || null,
      reopen_reason: complaint.reopen_reason || null,
      reopen_photo_url: complaint.reopen_photo_url || null,
      submitted_at: complaint.submitted_at || new Date().toISOString(),
    };

    if (isUUID(complaint.id)) {
      payload.id = complaint.id;
    }

    const { data, error } = await supabase
      .from('complaints')
      .upsert(payload, { onConflict: 'reference_number' })
      .select();

    return { success: !error, data, error };
  } catch (e: any) {
    return { success: false, error: e?.message || 'Error saving complaint' };
  }
};
