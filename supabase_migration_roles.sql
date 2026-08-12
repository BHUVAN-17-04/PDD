-- ============================================================
-- GrammApp Database Migration
-- Run this in Supabase SQL Editor
-- ============================================================

-- 1. Add new columns to profiles table
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS account_type TEXT NOT NULL DEFAULT 'citizen'
    CHECK (account_type IN ('citizen', 'admin', 'field_worker')),
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'citizen'
    CHECK (role IN ('citizen', 'super_admin', 'state_authority',
                    'district_authority', 'mandal_authority', 'field_worker')),
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES profiles(id) ON DELETE SET NULL;

-- 2. Backfill existing citizen rows
UPDATE profiles
SET account_type = 'citizen', role = 'citizen'
WHERE account_type = 'citizen' OR account_type IS NULL;

-- 3. Create notifications table (in-app, no Firebase needed)
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info'
    CHECK (type IN ('info', 'success', 'warning', 'error', 'complaint_update')),
  complaint_id UUID REFERENCES complaints(id) ON DELETE SET NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);

-- 4. Seed demo admin profiles
INSERT INTO profiles (id, full_name, email, account_type, role, state, district, mandal, village, is_active, preferred_language)
VALUES
  (gen_random_uuid(), 'Super Administrator', 'admin@grammapp.gov.in',
   'admin', 'super_admin', NULL, NULL, NULL, NULL, true, 'en'),
  (gen_random_uuid(), 'AP State Authority', 'state.admin@grammapp.gov.in',
   'admin', 'state_authority', 'Andhra Pradesh', NULL, NULL, NULL, true, 'en'),
  (gen_random_uuid(), 'YSR District Authority', 'district.admin@grammapp.gov.in',
   'admin', 'district_authority', 'Andhra Pradesh', 'YSR Kadapa', NULL, NULL, true, 'en'),
  (gen_random_uuid(), 'Pendlimarri Mandal Authority', 'mandal.admin@grammapp.gov.in',
   'admin', 'mandal_authority', 'Andhra Pradesh', 'YSR Kadapa', 'Pendlimarri', NULL, true, 'en'),
  (gen_random_uuid(), 'Field Worker Tirupati', 'worker@grammapp.gov.in',
   'field_worker', 'field_worker', 'Andhra Pradesh', 'YSR Kadapa', 'Pendlimarri', 'Vellatur', true, 'en'),
  (gen_random_uuid(), 'Demo Citizen', 'citizen@example.com',
   'citizen', 'citizen', 'Andhra Pradesh', 'YSR Kadapa', 'Pendlimarri', 'Vellatur', true, 'en')
ON CONFLICT (email) DO UPDATE SET
  account_type = EXCLUDED.account_type,
  role = EXCLUDED.role,
  state = EXCLUDED.state,
  district = EXCLUDED.district,
  mandal = EXCLUDED.mandal,
  is_active = EXCLUDED.is_active;

-- 5. RLS on notifications
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Citizens see own notifications"
  ON notifications FOR SELECT USING (user_id = auth.uid());

CREATE POLICY IF NOT EXISTS "Citizens update own notifications"
  ON notifications FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY IF NOT EXISTS "Backend can insert notifications"
  ON notifications FOR INSERT WITH CHECK (true);

-- 6. Indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_account_type ON profiles(account_type);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);

SELECT 'Migration complete' AS status, COUNT(*) AS total_profiles FROM profiles;
