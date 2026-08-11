-- Supabase Database Schema Migration for GrammApp

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Create Profiles Table
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    mobile_number TEXT UNIQUE NOT NULL,
    email TEXT,
    profile_photo_url TEXT,
    address_line TEXT,
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    mandal TEXT NOT NULL,
    village TEXT NOT NULL,
    pincode TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    preferred_language TEXT DEFAULT 'en',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Create Authorities Table
CREATE TABLE public.authorities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    authority_name TEXT NOT NULL,
    department TEXT NOT NULL,
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    mandal TEXT NOT NULL,
    village TEXT,
    supported_issue_categories JSONB DEFAULT '[]'::jsonb, -- Array of issue categories
    email TEXT,
    phone_number TEXT,
    office_address TEXT,
    website TEXT,
    active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create Complaints Table
CREATE TABLE public.complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_number TEXT UNIQUE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    issue_category TEXT NOT NULL,
    description TEXT,
    severity TEXT NOT NULL CHECK (severity IN ('Low', 'Medium', 'High', 'Critical')),
    confidence_score DOUBLE PRECISION,
    status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Ready to Submit', 'Submitted', 'Received', 'Under Review', 'Assigned', 'Work in Progress', 'Resolved', 'Rejected', 'Closed')),
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    mandal TEXT NOT NULL,
    village TEXT NOT NULL,
    landmark TEXT,
    address_text TEXT,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    selected_authority_id UUID REFERENCES public.authorities(id) ON DELETE SET NULL,
    generated_letter TEXT,
    letter_pdf_url TEXT,
    submission_method TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Create Complaint Media Table
CREATE TABLE public.complaint_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('Image', 'Video')),
    file_url TEXT NOT NULL,
    thumbnail_url TEXT,
    is_primary BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Create AI Analysis Table
CREATE TABLE public.ai_analysis (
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

-- 6. Create Complaint Status History Table
CREATE TABLE public.complaint_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
    previous_status TEXT,
    new_status TEXT NOT NULL,
    changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 7. Create Complaint Followups Table
CREATE TABLE public.complaint_followups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    message TEXT NOT NULL,
    attachment_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 8. Create Complaint Supporters Table
CREATE TABLE public.complaint_supporters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    support_type TEXT DEFAULT 'Support' CHECK (support_type IN ('Support', 'Verify Still Exists')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE (complaint_id, user_id)
);

-- 9. Create Notifications Table
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    notification_type TEXT NOT NULL,
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE SET NULL,
    read BOOLEAN DEFAULT false NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 10. Create App Feedback Table
CREATE TABLE public.app_feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    complaint_id UUID REFERENCES public.complaints(id) ON DELETE SET NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create Indexes for Performance
CREATE INDEX idx_profiles_auth_user ON public.profiles(auth_user_id);
CREATE INDEX idx_profiles_mobile ON public.profiles(mobile_number);
CREATE INDEX idx_complaints_user ON public.complaints(user_id);
CREATE INDEX idx_complaints_status ON public.complaints(status);
CREATE INDEX idx_complaints_category ON public.complaints(issue_category);
CREATE INDEX idx_complaints_district_village ON public.complaints(district, village);
CREATE INDEX idx_complaints_location ON public.complaints(latitude, longitude);
CREATE INDEX idx_complaints_created ON public.complaints(created_at);
CREATE INDEX idx_complaint_media_complaint ON public.complaint_media(complaint_id);
CREATE INDEX idx_ai_analysis_complaint ON public.ai_analysis(complaint_id);
CREATE INDEX idx_status_history_complaint ON public.complaint_status_history(complaint_id);
CREATE INDEX idx_followups_complaint ON public.complaint_followups(complaint_id);
CREATE INDEX idx_supporters_complaint ON public.complaint_supporters(complaint_id);
CREATE INDEX idx_notifications_user_read ON public.notifications(user_id, read);

-- Create Privacy-Safe Complaints View
CREATE OR REPLACE VIEW public.privacy_safe_complaints AS
SELECT 
    c.id,
    c.reference_number,
    c.title,
    c.issue_category,
    c.severity,
    c.status,
    c.state,
    c.district,
    c.mandal,
    c.village,
    c.landmark,
    c.latitude,
    c.longitude,
    c.created_at,
    (SELECT file_url FROM public.complaint_media WHERE complaint_id = c.id AND is_primary = true LIMIT 1) AS primary_media_url,
    (SELECT COUNT(*)::int FROM public.complaint_supporters WHERE complaint_id = c.id) AS supporters_count
FROM public.complaints c
WHERE c.status != 'Draft';

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.authorities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaint_supporters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_feedback ENABLE ROW LEVEL SECURITY;

-- Create Policies

-- Profiles
CREATE POLICY "Allow public read access to profiles for display names" 
    ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Allow insert for auth users" 
    ON public.profiles FOR INSERT WITH CHECK (auth.uid() = auth_user_id);
CREATE POLICY "Allow updates for owner" 
    ON public.profiles FOR UPDATE USING (auth.uid() = auth_user_id);

-- Authorities
CREATE POLICY "Allow public read access to authorities" 
    ON public.authorities FOR SELECT USING (true);

-- Complaints
CREATE POLICY "Allow public read access to non-draft complaints" 
    ON public.complaints FOR SELECT USING (status != 'Draft' OR user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid()));
CREATE POLICY "Allow insert for self profiles" 
    ON public.complaints FOR INSERT WITH CHECK (user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid()));
CREATE POLICY "Allow update for owner on drafts/submitted complaints" 
    ON public.complaints FOR UPDATE USING (user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid()));

-- Complaint Media
CREATE POLICY "Allow public read access to media" 
    ON public.complaint_media FOR SELECT USING (true);
CREATE POLICY "Allow insert for owner" 
    ON public.complaint_media FOR INSERT WITH CHECK (user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid()));

-- AI Analysis
CREATE POLICY "Allow read access to owner" 
    ON public.ai_analysis FOR SELECT USING (complaint_id IN (SELECT id FROM public.complaints WHERE user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid())));
CREATE POLICY "Allow insert access for owner" 
    ON public.ai_analysis FOR INSERT WITH CHECK (complaint_id IN (SELECT id FROM public.complaints WHERE user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid())));

-- Status History
CREATE POLICY "Allow read access to everyone" 
    ON public.complaint_status_history FOR SELECT USING (true);

-- Followups
CREATE POLICY "Allow read access to followups" 
    ON public.complaint_followups FOR SELECT USING (true);
CREATE POLICY "Allow insert access for owner or authorities" 
    ON public.complaint_followups FOR INSERT WITH CHECK (user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid()));

-- Supporters
CREATE POLICY "Allow read access to supporters" 
    ON public.complaint_supporters FOR SELECT USING (true);
CREATE POLICY "Allow insert/delete access for authenticated users" 
    ON public.complaint_supporters FOR ALL USING (user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid()));

-- Notifications
CREATE POLICY "Allow select for notification owner" 
    ON public.notifications FOR SELECT USING (user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid()));
CREATE POLICY "Allow update for notification owner" 
    ON public.notifications FOR UPDATE USING (user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid()));

-- App Feedback
CREATE POLICY "Allow insert/select for feedback owner" 
    ON public.app_feedback FOR ALL USING (user_id IN (SELECT id FROM public.profiles WHERE auth_user_id = auth.uid()));

-- Triggers for auto updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trigger_complaints_updated_at BEFORE UPDATE ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger to log status changes automatically
CREATE OR REPLACE FUNCTION public.log_complaint_status_change()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO public.complaint_status_history (complaint_id, previous_status, new_status, changed_by, note)
        VALUES (NEW.id, OLD.status, NEW.status, NEW.user_id, 'Status changed to ' || NEW.status);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_complaint_status_history AFTER UPDATE ON public.complaints FOR EACH ROW EXECUTE FUNCTION public.log_complaint_status_change();
