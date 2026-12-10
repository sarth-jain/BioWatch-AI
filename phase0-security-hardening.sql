-- ============================================================================
-- BioWatch — Phase 0: Security and Hygiene Baseline Migration
-- Additive, idempotent hardening script for Supabase PostgreSQL.
--
-- Prerequisites (must already exist in the target database):
--   1. supabase-schema.sql       (profiles, reports, volunteers, is_admin)
--   2. fix-severity-columns.sql  (severity_level, priority_score, media_flag, public_visibility)
--   3. add-proof-of-work.sql     (reports.report_number, proof_submissions, report-images bucket)
--
-- IMPORTANT: Review before running in Supabase SQL Editor. Do not run on a
-- database missing the prerequisites above — the preflight check will abort
-- safely with instructions if any prerequisite object is missing.
-- ============================================================================

-- ── 0. Preflight Checks ─────────────────────────────────────────────────────
DO $$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'Preflight failed: public.profiles does not exist. Run supabase-schema.sql first.';
  END IF;

  IF to_regclass('public.reports') IS NULL THEN
    RAISE EXCEPTION 'Preflight failed: public.reports does not exist. Run supabase-schema.sql first.';
  END IF;

  IF to_regclass('public.volunteers') IS NULL THEN
    RAISE EXCEPTION 'Preflight failed: public.volunteers does not exist. Run supabase-schema.sql first.';
  END IF;

  IF to_regclass('public.proof_submissions') IS NULL THEN
    RAISE EXCEPTION 'Preflight failed: public.proof_submissions does not exist. Run add-proof-of-work.sql first.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reports' AND column_name = 'report_number'
  ) THEN
    RAISE EXCEPTION 'Preflight failed: public.reports.report_number is missing. Run add-proof-of-work.sql first.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reports' AND column_name = 'severity_level'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reports' AND column_name = 'public_visibility'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reports' AND column_name = 'media_flag'
  ) OR NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reports' AND column_name = 'priority_score'
  ) THEN
    RAISE EXCEPTION 'Preflight failed: severity/visibility columns on public.reports are missing. Run fix-severity-columns.sql first.';
  END IF;
END $$;

-- ── 1. Harden is_admin() SECURITY DEFINER Helper ────────────────────────────
-- Fixed search_path prevents search_path hijacking in SECURITY DEFINER context.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

COMMENT ON FUNCTION public.is_admin() IS
  'SECURITY DEFINER helper checking whether auth.uid() has role = admin in public.profiles with fixed search_path.';

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- ── 2. Prevent Admin Role Privilege Escalation on public.profiles ───────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Drop insecure self-update policy that allowed authenticated users to update their own role.
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admin can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admin can update profiles" ON public.profiles;

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admin can view all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admin can update profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

REVOKE ALL ON public.profiles FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.profiles FROM authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;

-- ── 3. Protect Reporter PII on public.reports & Add Public View + RPC ───────
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Drop overly broad public read & direct public insert policies.
DROP POLICY IF EXISTS "Anyone can read reports" ON public.reports;
DROP POLICY IF EXISTS "Anyone can create reports" ON public.reports;
DROP POLICY IF EXISTS "Admin can read all reports" ON public.reports;
DROP POLICY IF EXISTS "Admin can update reports" ON public.reports;

-- Only verified administrators may read or update the underlying reports table directly.
CREATE POLICY "Admin can read all reports" ON public.reports
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admin can update reports" ON public.reports
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Revoke direct anonymous and non-admin table privileges.
REVOKE ALL ON public.reports FROM anon;
REVOKE INSERT, DELETE ON public.reports FROM authenticated;
GRANT SELECT, UPDATE ON public.reports TO authenticated;

-- Restricted owner-rights public view (security_invoker stays false so anon/authenticated
-- can read ONLY these explicitly allowlisted non-PII columns without direct table SELECT).
CREATE OR REPLACE VIEW public.public_reports
WITH (security_barrier = true)
AS
SELECT
  id,
  report_number,
  category,
  description,
  latitude,
  longitude,
  image_url,
  status,
  severity_level,
  priority_score,
  media_flag,
  public_visibility,
  created_at
FROM public.reports;

COMMENT ON VIEW public.public_reports IS
  'Public read-only projection of public.reports excluding reporter PII, pmc_id, user_id, and internal moderation notes.';

REVOKE ALL ON public.public_reports FROM PUBLIC;
GRANT SELECT ON public.public_reports TO anon, authenticated;

-- Narrowly scoped SECURITY DEFINER RPC for anonymous/public complaint submission.
CREATE OR REPLACE FUNCTION public.submit_public_report(
  p_category TEXT,
  p_description TEXT,
  p_latitude DOUBLE PRECISION,
  p_longitude DOUBLE PRECISION,
  p_image_url TEXT DEFAULT NULL,
  p_reporter_name TEXT DEFAULT NULL,
  p_reporter_contact TEXT DEFAULT NULL,
  p_pmc_flag BOOLEAN DEFAULT FALSE,
  p_pmc_id TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  report_number INTEGER,
  category TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_description TEXT;
  v_reporter_name TEXT;
  v_reporter_contact TEXT;
  v_image_url TEXT;
  v_pmc_flag BOOLEAN;
  v_pmc_id TEXT;
BEGIN
  IF p_category IS NULL OR p_category NOT IN (
    'Illegal Tree Cutting',
    'Wildlife Activity',
    'Garbage Dumping',
    'Landslide Risk Zone',
    'Forest Fire',
    'Other'
  ) THEN
    RAISE EXCEPTION 'Invalid report category.';
  END IF;

  v_description := NULLIF(btrim(p_description), '');
  IF v_description IS NULL THEN
    RAISE EXCEPTION 'Description is required.';
  END IF;

  IF p_latitude IS NULL OR p_latitude = 'NaN'::double precision OR p_latitude < -90 OR p_latitude > 90 THEN
    RAISE EXCEPTION 'Latitude must be between -90 and 90.';
  END IF;

  IF p_longitude IS NULL OR p_longitude = 'NaN'::double precision OR p_longitude < -180 OR p_longitude > 180 THEN
    RAISE EXCEPTION 'Longitude must be between -180 and 180.';
  END IF;

  v_reporter_name := NULLIF(btrim(p_reporter_name), '');
  IF v_reporter_name IS NULL THEN
    RAISE EXCEPTION 'Reporter name is required.';
  END IF;

  v_reporter_contact := NULLIF(btrim(p_reporter_contact), '');
  IF v_reporter_contact IS NULL THEN
    RAISE EXCEPTION 'Reporter contact is required.';
  END IF;

  v_image_url := NULLIF(btrim(p_image_url), '');
  IF v_image_url IS NOT NULL AND v_image_url !~* '^https?://' THEN
    RAISE EXCEPTION 'Invalid image URL.';
  END IF;

  v_pmc_flag := COALESCE(p_pmc_flag, FALSE);
  v_pmc_id := CASE WHEN v_pmc_flag THEN NULLIF(btrim(p_pmc_id), '') ELSE NULL END;

  RETURN QUERY
  INSERT INTO public.reports (
    category,
    description,
    latitude,
    longitude,
    image_url,
    is_anonymous,
    reporter_name,
    reporter_contact,
    pmc_flag,
    pmc_id,
    user_id
  )
  VALUES (
    p_category,
    v_description,
    p_latitude,
    p_longitude,
    v_image_url,
    FALSE,
    v_reporter_name,
    v_reporter_contact,
    v_pmc_flag,
    v_pmc_id,
    auth.uid()
  )
  RETURNING
    public.reports.id,
    public.reports.report_number,
    public.reports.category;
END;
$$;

COMMENT ON FUNCTION public.submit_public_report(TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, BOOLEAN, TEXT) IS
  'Validates and inserts citizen reports without granting direct INSERT/SELECT access on public.reports or allowing caller control over internal moderation fields.';

REVOKE ALL ON FUNCTION public.submit_public_report(TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, BOOLEAN, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_public_report(TEXT, TEXT, DOUBLE PRECISION, DOUBLE PRECISION, TEXT, TEXT, TEXT, BOOLEAN, TEXT) TO anon, authenticated;

-- ── 4. Restrict Volunteer Personal Information ──────────────────────────────
ALTER TABLE public.volunteers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read volunteers" ON public.volunteers;
DROP POLICY IF EXISTS "Anyone can register as volunteer" ON public.volunteers;
DROP POLICY IF EXISTS "Admin can read volunteers" ON public.volunteers;
DROP POLICY IF EXISTS "Admin can update volunteers" ON public.volunteers;

-- Public registration allowed only for unassigned registration rows.
CREATE POLICY "Anyone can register as volunteer" ON public.volunteers
  FOR INSERT TO anon, authenticated
  WITH CHECK (assigned_report_id IS NULL);

CREATE POLICY "Admin can read volunteers" ON public.volunteers
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admin can update volunteers" ON public.volunteers
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Restrict table privileges so public callers can only insert registration fields.
REVOKE ALL ON public.volunteers FROM anon, authenticated;
GRANT INSERT (name, contact, email, interest_area, availability) ON public.volunteers TO anon, authenticated;
GRANT SELECT, UPDATE ON public.volunteers TO authenticated;

-- Restricted owner-rights public view for VolunteerProof selection and public counts.
CREATE OR REPLACE VIEW public.public_volunteers
WITH (security_barrier = true)
AS
SELECT
  id,
  name,
  interest_area,
  assigned_report_id
FROM public.volunteers;

COMMENT ON VIEW public.public_volunteers IS
  'Public projection of public.volunteers omitting contact, email, and availability PII.';

REVOKE ALL ON public.public_volunteers FROM PUBLIC;
GRANT SELECT ON public.public_volunteers TO anon, authenticated;

-- ── 5. Proof Submission Verification Workflow & Trigger Replacement ─────────
ALTER TABLE public.proof_submissions
  ADD COLUMN IF NOT EXISTS review_status TEXT;

ALTER TABLE public.proof_submissions
  ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id);

ALTER TABLE public.proof_submissions
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ;

-- Safe backfill for legacy records:
--   - Admin-submitted proofs are recognized as approved.
--   - Legacy volunteer proofs remain pending for manual review; previously closed reports are NOT reopened.
UPDATE public.proof_submissions
SET review_status = CASE
  WHEN role = 'admin' THEN 'approved'
  ELSE 'pending'
END
WHERE review_status IS NULL;

ALTER TABLE public.proof_submissions
  ALTER COLUMN review_status SET DEFAULT 'pending';

ALTER TABLE public.proof_submissions
  ALTER COLUMN review_status SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'proof_submissions_review_status_check'
      AND conrelid = 'public.proof_submissions'::regclass
  ) THEN
    ALTER TABLE public.proof_submissions
      ADD CONSTRAINT proof_submissions_review_status_check
      CHECK (review_status IN ('pending', 'approved', 'rejected'));
  END IF;
END $$;

ALTER TABLE public.proof_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read proof_submissions" ON public.proof_submissions;
DROP POLICY IF EXISTS "Anyone can submit proof" ON public.proof_submissions;
DROP POLICY IF EXISTS "Volunteers can submit pending proof" ON public.proof_submissions;
DROP POLICY IF EXISTS "Admin can read proof_submissions" ON public.proof_submissions;
DROP POLICY IF EXISTS "Admin can submit approved proof" ON public.proof_submissions;
DROP POLICY IF EXISTS "Admin can review proof_submissions" ON public.proof_submissions;
DROP POLICY IF EXISTS "Admin can delete proof" ON public.proof_submissions;

CREATE POLICY "Volunteers can submit pending proof" ON public.proof_submissions
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    role = 'volunteer'
    AND review_status = 'pending'
    AND reviewed_by IS NULL
    AND reviewed_at IS NULL
    AND (photo_url IS NOT NULL OR NULLIF(btrim(notes), '') IS NOT NULL)
  );

CREATE POLICY "Admin can read proof_submissions" ON public.proof_submissions
  FOR SELECT TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admin can submit approved proof" ON public.proof_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    AND review_status IN ('pending', 'approved')
  );

CREATE POLICY "Admin can review proof_submissions" ON public.proof_submissions
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admin can delete proof" ON public.proof_submissions
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- Restrict table grants: anon may only insert the citizen/volunteer submission columns.
REVOKE ALL ON public.proof_submissions FROM anon, authenticated;
GRANT INSERT (report_id, submitted_by, role, photo_url, notes) ON public.proof_submissions TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.proof_submissions TO authenticated;

-- Restricted owner-rights public view exposing ONLY approved proofs.
CREATE OR REPLACE VIEW public.public_proof_submissions
WITH (security_barrier = true)
AS
SELECT
  id,
  report_id,
  submitted_by,
  role,
  photo_url,
  notes,
  created_at
FROM public.proof_submissions
WHERE review_status = 'approved';

COMMENT ON VIEW public.public_proof_submissions IS
  'Public read-only view exposing only admin-approved proof_submissions without review metadata.';

REVOKE ALL ON public.public_proof_submissions FROM PUBLIC;
GRANT SELECT ON public.public_proof_submissions TO anon, authenticated;

-- Replace unsafe unconditional auto-close trigger with admin-approved closure trigger.
DROP TRIGGER IF EXISTS trg_auto_close_report ON public.proof_submissions;
DROP TRIGGER IF EXISTS trg_close_report_on_approved_proof ON public.proof_submissions;

CREATE OR REPLACE FUNCTION public.close_report_on_approved_proof()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  -- Close the linked report only when an authorized administrator sets or inserts an approved proof.
  IF NEW.review_status = 'approved'
     AND (TG_OP = 'INSERT' OR OLD.review_status IS DISTINCT FROM 'approved')
     AND public.is_admin() THEN
    UPDATE public.reports
    SET status = 'Closed'
    WHERE id = NEW.report_id
      AND status <> 'Closed';
  END IF;

  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION public.close_report_on_approved_proof() IS
  'Closes a report only when an administrator approves (or submits as approved) a proof_submissions record.';

CREATE TRIGGER trg_close_report_on_approved_proof
  AFTER INSERT OR UPDATE OF review_status ON public.proof_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.close_report_on_approved_proof();

-- ── 6. Harden Supabase Storage (report-images) ──────────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'report-images',
  'report-images',
  true,
  10485760,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/heic',
    'image/heif'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/heic',
    'image/heif'
  ];

DROP POLICY IF EXISTS "Allow public uploads to report-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public reads from report-images" ON storage.objects;
DROP POLICY IF EXISTS "Allow public updates to report-images" ON storage.objects;
DROP POLICY IF EXISTS "Admin can update report-images" ON storage.objects;
DROP POLICY IF EXISTS "Admin can delete report-images" ON storage.objects;

CREATE POLICY "Allow public reads from report-images" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'report-images');

CREATE POLICY "Allow public uploads to report-images" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'report-images');

CREATE POLICY "Admin can update report-images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'report-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'report-images' AND public.is_admin());

CREATE POLICY "Admin can delete report-images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'report-images' AND public.is_admin());

-- ── 7. Verification Checks (read-only) ──────────────────────────────────────
SELECT viewname, definition IS NOT NULL AS exists
FROM pg_views
WHERE schemaname = 'public'
  AND viewname IN ('public_reports', 'public_volunteers', 'public_proof_submissions')
ORDER BY viewname;

SELECT tablename, policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'reports', 'volunteers', 'proof_submissions')
ORDER BY tablename, policyname;

SELECT id, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id = 'report-images';
