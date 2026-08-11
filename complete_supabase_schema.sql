-- ========================================================
-- GrammApp — Complete Master Supabase Schema Setup Script
-- Paste & Run this entire script in your new Supabase Project SQL Editor:
-- (Supabase Dashboard -> SQL Editor -> New Query -> Paste & Run)
-- ========================================================

-- Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── 1. DROP ALL EXISTING TABLES FOR FRESH INITIALIZATION ──
DROP TABLE IF EXISTS public.complaint_supporters CASCADE;
DROP TABLE IF EXISTS public.complaint_followups CASCADE;
DROP TABLE IF EXISTS public.complaint_status_history CASCADE;
DROP TABLE IF EXISTS public.ai_analysis CASCADE;
DROP TABLE IF EXISTS public.complaint_media CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.complaints CASCADE;
DROP TABLE IF EXISTS public.government_portals CASCADE;
DROP TABLE IF EXISTS public.admin_invitations CASCADE;
DROP TABLE IF EXISTS public.admin_requests CASCADE;
DROP TABLE IF EXISTS public.admin_users CASCADE;
DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.departments CASCADE;
DROP TABLE IF EXISTS public.authorities CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- ── 2. CREATE PROFILES TABLE (User Registrations, Login & Locations) ──
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    mobile_number TEXT UNIQUE,
    email TEXT UNIQUE NOT NULL,
    profile_photo_url TEXT,
    address_line TEXT,
    state TEXT NOT NULL DEFAULT 'Andhra Pradesh',
    district TEXT NOT NULL DEFAULT 'Guntur',
    mandal TEXT NOT NULL DEFAULT 'Medikonduru',
    village TEXT NOT NULL DEFAULT 'Korrapadu',
    pincode TEXT NOT NULL DEFAULT '522509',
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    preferred_language TEXT DEFAULT 'en',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 3. CREATE GOVERNMENT PORTALS TABLE (Directory of Official Govt Websites) ──
CREATE TABLE IF NOT EXISTS public.government_portals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    state TEXT NOT NULL,
    district TEXT DEFAULT 'All',
    issue_category TEXT DEFAULT 'All',
    department_name TEXT NOT NULL,
    portal_name TEXT NOT NULL,
    official_url TEXT NOT NULL,
    tracking_url TEXT,
    description TEXT,
    submission_instructions TEXT,
    is_active BOOLEAN DEFAULT true NOT NULL,
    last_verified_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 4. CREATE AUTHORITIES TABLE (Gram Panchayat & Local Dept Officers) ──
CREATE TABLE IF NOT EXISTS public.authorities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    authority_name TEXT NOT NULL,
    department TEXT NOT NULL,
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    mandal TEXT NOT NULL,
    village TEXT,
    supported_issue_categories JSONB DEFAULT '[]'::jsonb,
    email TEXT,
    phone_number TEXT,
    office_address TEXT,
    website TEXT,
    active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 5. CREATE COMPLAINTS TABLE (All Civic Issue Reports & Letters) ──
CREATE TABLE IF NOT EXISTS public.complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number TEXT UNIQUE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    issue_category TEXT NOT NULL,
    description TEXT,
    severity TEXT NOT NULL CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
    confidence_score DOUBLE PRECISION DEFAULT 90,
    status TEXT NOT NULL DEFAULT 'READY_FOR_SUBMISSION' CHECK (status IN (
        'DRAFT', 'AI_ANALYZED', 'VERIFICATION_REQUIRED', 'READY_FOR_SUBMISSION', 
        'PORTAL_OPENED', 'CITIZEN_SUBMITTED', 'REFERENCE_ID_ADDED', 'TRACKING', 
        'RESOLVED', 'CITIZEN_CONFIRMED', 'CLOSED', 'REOPENED', 'REJECTED',
        'Draft', 'Ready to Submit', 'Submitted', 'Received', 'Under Review', 'Assigned', 'Work in Progress', 'In Progress', 'Work Completed', 'Resolved', 'New', 'Verified'
    )),
    submission_status TEXT DEFAULT 'DRAFT',
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    mandal TEXT NOT NULL,
    village TEXT NOT NULL,
    landmark TEXT,
    address_text TEXT,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    selected_authority_id UUID REFERENCES public.authorities(id) ON DELETE SET NULL,
    recommended_department TEXT,
    government_portal_id UUID REFERENCES public.government_portals(id) ON DELETE SET NULL,
    complaint_letter TEXT,
    generated_letter TEXT,
    letter_pdf_url TEXT,
    submission_method TEXT,
    government_reference_id TEXT,
    government_tracking_url TEXT,
    reopen_reason TEXT,
    reopen_photo_url TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 6. CREATE COMPLAINT MEDIA TABLE (Photos & Videos) ──
CREATE TABLE IF NOT EXISTS public.complaint_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('Image', 'Video')),
    file_url TEXT NOT NULL,
    thumbnail_url TEXT,
    is_primary BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 7. CREATE AI ANALYSIS TABLE (AI Vision Scores & Detection) ──
CREATE TABLE IF NOT EXISTS public.ai_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
    issue_detected BOOLEAN DEFAULT false NOT NULL,
    issue_category TEXT,
    issue_title TEXT,
    detected_description TEXT,
    visible_objects JSONB DEFAULT '[]'::jsonb,
    possible_risks JSONB DEFAULT '[]'::jsonb,
    recommended_authority TEXT,
    recommended_action TEXT,
    severity TEXT CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
    confidence_score DOUBLE PRECISION,
    image_quality TEXT,
    needs_manual_review BOOLEAN DEFAULT false NOT NULL,
    raw_response JSONB,
    model_version TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 8. CREATE STATUS HISTORY TABLE (Audit Trail & Timeline) ──
CREATE TABLE IF NOT EXISTS public.complaint_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
    previous_status TEXT,
    new_status TEXT NOT NULL,
    changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    status TEXT,
    description TEXT,
    source TEXT DEFAULT 'System',
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 9. CREATE FOLLOWUPS TABLE (Citizen Comments & Followup Photos) ──
CREATE TABLE IF NOT EXISTS public.complaint_followups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    message TEXT NOT NULL,
    attachment_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 10. CREATE SUPPORTERS TABLE (Community Upvotes) ──
CREATE TABLE IF NOT EXISTS public.complaint_supporters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    support_type TEXT DEFAULT 'Support' CHECK (support_type IN ('Support', 'Verify Still Exists')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (complaint_id, user_id)
);

-- ── 11. CREATE NOTIFICATIONS TABLE (User Notifications) ──
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    notification_type TEXT NOT NULL,
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE SET NULL,
    read BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 12. CREATE ADMINISTRATIVE MANAGEMENT TABLES ──
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    code TEXT UNIQUE,
    description TEXT,
    active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.admin_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    employee_id TEXT,
    designation TEXT,
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'state_admin', 'district_admin', 'mandal_admin', 'department_officer', 'verification_officer', 'support_executive')),
    department_id TEXT,
    state_id TEXT,
    district_id TEXT,
    mandal_id TEXT,
    office_name TEXT,
    active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    admin_email TEXT NOT NULL,
    action TEXT NOT NULL,
    entity_type TEXT,
    entity_id TEXT,
    details TEXT,
    ip_address TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- ── 13. PERFORMANCE INDEXES ──
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_auth_user ON public.profiles(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_user ON public.complaints(user_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON public.complaints(status);
CREATE INDEX IF NOT EXISTS idx_complaints_category ON public.complaints(issue_category);
CREATE INDEX IF NOT EXISTS idx_complaints_location ON public.complaints(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_portals_state ON public.government_portals(state);

-- ── 14. ROW LEVEL SECURITY (RLS) POLICIES ──
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authorities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.government_portals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public all profiles" ON public.profiles FOR ALL USING (true);
CREATE POLICY "Allow public all authorities" ON public.authorities FOR ALL USING (true);
CREATE POLICY "Allow public all government_portals" ON public.government_portals FOR ALL USING (true);
CREATE POLICY "Allow public all complaints" ON public.complaints FOR ALL USING (true);
CREATE POLICY "Allow public all media" ON public.complaint_media FOR ALL USING (true);
CREATE POLICY "Allow public all ai_analysis" ON public.ai_analysis FOR ALL USING (true);
CREATE POLICY "Allow public all notifications" ON public.notifications FOR ALL USING (true);
CREATE POLICY "Allow public all admin_users" ON public.admin_users FOR ALL USING (true);
CREATE POLICY "Allow public all departments" ON public.departments FOR ALL USING (true);
CREATE POLICY "Allow public all audit_logs" ON public.audit_logs FOR ALL USING (true);

-- ── 15. AUTOMATIC PROFILE CREATION TRIGGER FOR SUPABASE AUTH REGISTRATION ──
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (auth_user_id, full_name, email, state, district, mandal, village, pincode)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Registered Resident'),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'state', 'Andhra Pradesh'),
    COALESCE(NEW.raw_user_meta_data->>'district', 'Guntur'),
    COALESCE(NEW.raw_user_meta_data->>'mandal', 'Medikonduru'),
    COALESCE(NEW.raw_user_meta_data->>'village', 'Korrapadu'),
    COALESCE(NEW.raw_user_meta_data->>'pincode', '522509')
  )
  ON CONFLICT (email) DO UPDATE
  SET auth_user_id = EXCLUDED.auth_user_id,
      updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── 16. SEED INITIAL DEPARTMENTS & VERIFIED GOVERNMENT PORTALS DIRECTORY ──
INSERT INTO public.departments (name, code, description) VALUES
('Panchayat Raj & Rural Development', 'PRRD', 'Gram Panchayat administration and rural infrastructure'),
('Roads & Buildings Department', 'R&B', 'State & village road repairs, potholes, and bridge maintenance'),
('Rural Water Supply & Sanitation', 'RWS', 'Drinking water pipelines, tap leaks, and sanitation facilities'),
('APTRANSCO / Electricity Board', 'ELEC', 'Streetlight power faults, broken poles, and transformer repairs'),
('Gram Panchayat Drainage Cell', 'DRAIN', 'Drainage blockage, sewage overflow, and sanitation maintenance')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.government_portals (
    state, district, issue_category, department_name, portal_name, official_url, tracking_url, description, submission_instructions, is_active
) VALUES
('All', 'All', 'All', 'Central Public Grievances', 'CPGRAMS (Central Government Portal)', 'https://pgportal.gov.in/', 'https://pgportal.gov.in/Status', 'Centralized Public Grievance Redress and Monitoring System for all Indian Citizens', '1. Click OPEN OFFICIAL GOVERNMENT PORTAL.\n2. Register or Login using Mobile/Email.\n3. Paste the GrammApp prepared complaint text.\n4. Upload your photo.\n5. Note the Reference ID and enter it in GrammApp.', true),
('Andhra Pradesh', 'All', 'All', 'Public Grievances Department', 'AP Spandana / Public Grievance Portal', 'https://spandana.ap.gov.in/', 'https://spandana.ap.gov.in/', 'Official Andhra Pradesh State Public Grievances Redressal System', '1. Login with Mobile Number & OTP.\n2. Select your Mandal & Village.\n3. Select Department & Issue Category.\n4. Copy-paste GrammApp Formal Complaint Letter.\n5. Submit and copy Reference ID.', true),
('Telangana', 'All', 'All', 'Prajavani Grievance Cell', 'Telangana Prajavani Official Portal', 'https://prajavani.telangana.gov.in/', 'https://prajavani.telangana.gov.in/', 'Official Telangana Citizen Grievance Portal', '1. Register with Mobile OTP.\n2. Select Gram Panchayat / Mandal Office.\n3. Paste complaint details.\n4. Save Reference ID.', true),
('Tamil Nadu', 'All', 'All', 'Chief Minister Public Grievance Department', 'TN CM Helpline (Mudhalvarin Mugavari)', 'https://cmhelpline.tnega.org/', 'https://cmhelpline.tnega.org/grie/tracking', 'Tamil Nadu Chief Minister Public Grievance Portal', '1. Login with OTP.\n2. Fill grievance form with GrammApp details.\n3. Save Reference Number.', true),
('Karnataka', 'All', 'All', 'Janaspandana Department', 'Karnataka Janaspandana IPGRS', 'https://ipgrs.karnataka.gov.in/', 'https://ipgrs.karnataka.gov.in/', 'Integrated Public Grievance Redressal System Karnataka', '1. Login via Mobile.\n2. Paste complaint text and submit.\n3. Note Reference ID.', true),
('Uttar Pradesh', 'All', 'All', 'Jansunwai IGRS Department', 'UP Jansunwai Samadhan Portal', 'https://jansunwai.up.nic.in/', 'https://jansunwai.up.nic.in/', 'Uttar Pradesh Citizen Grievance Redressal System', '1. Register Mobile Number.\n2. Select Department & District.\n3. Paste GrammApp text.\n4. Save Reference ID.', true),
('Maharashtra', 'All', 'All', 'Aaple Sarkar Department', 'Maharashtra Aaple Sarkar Portal', 'https://grievances.maharashtra.gov.in/', 'https://grievances.maharashtra.gov.in/', 'Official Maharashtra Public Grievance Portal', '1. Login to Portal.\n2. Submit Grievance.\n3. Copy Reference ID to GrammApp.', true)
ON CONFLICT DO NOTHING;

INSERT INTO public.admin_users (
    full_name, email, employee_id, designation, role, department_id, state_id, district_id, mandal_id, office_name, active
) VALUES (
    'District Collector Admin',
    'admin@grammapp.gov.in',
    'GOVT-SUPER-001',
    'District Collector',
    'super_admin',
    'PRRD',
    'Andhra Pradesh',
    'Guntur',
    'Medikonduru',
    'District Collectorate Office',
    true
) ON CONFLICT (email) DO NOTHING;
