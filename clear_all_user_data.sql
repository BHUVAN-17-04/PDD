-- ========================================================
-- GrammApp — Wipe & Clear All User Data Script
-- Copy and run this in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ========================================================

-- 1. Truncate all user-generated tables with CASCADE
TRUNCATE TABLE public.complaint_supporters CASCADE;
TRUNCATE TABLE public.complaint_followups CASCADE;
TRUNCATE TABLE public.complaint_status_history CASCADE;
TRUNCATE TABLE public.ai_analysis CASCADE;
TRUNCATE TABLE public.complaint_media CASCADE;
TRUNCATE TABLE public.notifications CASCADE;
TRUNCATE TABLE public.complaints CASCADE;
TRUNCATE TABLE public.profiles CASCADE;

-- 2. Optional: Delete Auth Users from auth.users (if using Supabase Auth)
-- DELETE FROM auth.users WHERE email NOT LIKE '%admin@grammapp.gov.in%';

-- Output Confirmation
SELECT 'All user complaints, profiles, media, followups, and notifications have been successfully deleted.' AS status;
