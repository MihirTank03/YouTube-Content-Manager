-- ============================================================================
-- COMPLETE SUPABASE SETUP FOR YOUTUBE CONTENT MANAGER
-- ============================================================================
-- This script creates all necessary tables, policies, triggers, and storage
-- configurations for the YouTube Content Manager application.
-- Run this entire script in your Supabase SQL Editor.
-- ============================================================================

-- ============================================================================
-- STEP 1: CREATE USER PROFILES TABLE
-- ============================================================================
-- This table extends Supabase auth.users with additional profile information
-- like username. Supabase auth handles email and password automatically.

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Enable RLS on user_profiles
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Create index for username lookups
CREATE INDEX IF NOT EXISTS idx_user_profiles_username ON public.user_profiles(username);

-- ============================================================================
-- STEP 2: CREATE CONTENT/VIDEOS TABLE
-- ============================================================================
-- This table stores all video content entries with all required fields

CREATE TABLE IF NOT EXISTS public.content (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  video_name TEXT NOT NULL,
  video_link TEXT,
  speaker_name TEXT,
  video_date DATE,
  guruhari_present TEXT CHECK (guruhari_present IN ('yes', 'no')) DEFAULT 'no' NOT NULL,
  guruhari_goshi TEXT CHECK (guruhari_goshi IN ('yes', 'no')) DEFAULT 'no' NOT NULL,
  goshi_location TEXT,
  place_location TEXT,
  audiopresent TEXT CHECK (audiopresent IN ('yes', 'no')) DEFAULT 'no' NOT NULL,
  videopresent TEXT CHECK (videopresent IN ('yes', 'no')) DEFAULT 'no' NOT NULL,
  audio_file_name TEXT,
  video_file_name TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_content_user_id ON public.content(user_id);
CREATE INDEX IF NOT EXISTS idx_content_created_at ON public.content(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_content_video_date ON public.content(video_date DESC);
CREATE INDEX IF NOT EXISTS idx_content_guruhari_present ON public.content(guruhari_present);
CREATE INDEX IF NOT EXISTS idx_content_guruhari_goshi ON public.content(guruhari_goshi);

-- Enable RLS on content table
ALTER TABLE public.content ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 3: CREATE TRIGGER FUNCTION FOR UPDATED_AT
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to user_profiles
DROP TRIGGER IF EXISTS set_updated_at_user_profiles ON public.user_profiles;
CREATE TRIGGER set_updated_at_user_profiles
  BEFORE UPDATE ON public.user_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Apply updated_at trigger to content
DROP TRIGGER IF EXISTS set_updated_at_content ON public.content;
CREATE TRIGGER set_updated_at_content
  BEFORE UPDATE ON public.content
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================================
-- STEP 4: CREATE TRIGGER FUNCTION FOR BUSINESS LOGIC
-- ============================================================================
-- Business Rule: If guruhari_present is 'no', guruhari_goshi must be 'no'

CREATE OR REPLACE FUNCTION public.enforce_guruhari_logic()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.guruhari_present = 'no' THEN
    NEW.guruhari_goshi := 'no';
    -- If guruhari_goshi is 'no', clear goshi_location
    IF NEW.guruhari_goshi = 'no' THEN
      NEW.goshi_location := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply business logic trigger to content
DROP TRIGGER IF EXISTS enforce_guruhari_logic_trigger ON public.content;
CREATE TRIGGER enforce_guruhari_logic_trigger
  BEFORE INSERT OR UPDATE ON public.content
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_guruhari_logic();

-- ============================================================================
-- STEP 5: CREATE FUNCTION TO AUTO-CREATE USER PROFILE
-- ============================================================================
-- Automatically creates a user profile when a user signs up via Supabase Auth

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (id, username)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- STEP 6: RLS POLICIES FOR USER_PROFILES TABLE
-- ============================================================================

-- Policy 1: Users can view their own profile
DROP POLICY IF EXISTS "Users can view own profile" ON public.user_profiles;
CREATE POLICY "Users can view own profile"
  ON public.user_profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Policy 2: Users can update their own profile
DROP POLICY IF EXISTS "Users can update own profile" ON public.user_profiles;
CREATE POLICY "Users can update own profile"
  ON public.user_profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Policy 3: Allow users to insert their own profile (backup for manual inserts)
DROP POLICY IF EXISTS "Users can insert own profile" ON public.user_profiles;
CREATE POLICY "Users can insert own profile"
  ON public.user_profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Policy 4: Public read access to usernames (for display purposes, optional)
-- Uncomment if you want to allow public username lookups
-- DROP POLICY IF EXISTS "Public can view usernames" ON public.user_profiles;
-- CREATE POLICY "Public can view usernames"
--   ON public.user_profiles
--   FOR SELECT
--   USING (true);

-- ============================================================================
-- STEP 7: RLS POLICIES FOR CONTENT TABLE
-- ============================================================================

-- Policy 1: Users can SELECT their own content
DROP POLICY IF EXISTS "Users can read own content" ON public.content;
CREATE POLICY "Users can read own content"
  ON public.content
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy 2: Public can view any content (for shareable video pages)
DROP POLICY IF EXISTS "Public can view content" ON public.content;
CREATE POLICY "Public can view content"
  ON public.content
  FOR SELECT
  USING (true);

-- Policy 3: Users can INSERT their own content
DROP POLICY IF EXISTS "Users can insert own content" ON public.content;
CREATE POLICY "Users can insert own content"
  ON public.content
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy 4: Users can UPDATE their own content
DROP POLICY IF EXISTS "Users can update own content" ON public.content;
CREATE POLICY "Users can update own content"
  ON public.content
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy 5: Users can DELETE their own content
DROP POLICY IF EXISTS "Users can delete own content" ON public.content;
CREATE POLICY "Users can delete own content"
  ON public.content
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- STEP 8: CREATE STORAGE BUCKET FOR MEDIA FILES
-- ============================================================================
-- Note: Bucket creation must be done via Supabase Dashboard or Storage API
-- This SQL will only work if you have the necessary permissions
-- Alternative: Create bucket manually in Supabase Dashboard → Storage → New Bucket

-- Uncomment and adjust if you have storage admin permissions:
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES (
--   'media_files',
--   'media_files',
--   false, -- Private bucket
--   52428800, -- 50MB limit (adjust as needed)
--   ARRAY['video/mp4', 'video/webm', 'audio/mpeg', 'audio/wav', 'audio/mp3']
-- )
-- ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- STEP 9: STORAGE POLICIES FOR MEDIA FILES BUCKET
-- ============================================================================
-- These policies control access to uploaded media files

-- Policy 1: Authenticated users can upload files
DROP POLICY IF EXISTS "Authenticated users can upload media" ON storage.objects;
CREATE POLICY "Authenticated users can upload media"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'media_files');

-- Policy 2: Users can view their own uploaded files
DROP POLICY IF EXISTS "Users can view own media files" ON storage.objects;
CREATE POLICY "Users can view own media files"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'media_files' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Policy 3: Public can view files (if you want shareable media)
-- Uncomment if you want public access to media files
-- DROP POLICY IF EXISTS "Public can view media files" ON storage.objects;
-- CREATE POLICY "Public can view media files"
--   ON storage.objects
--   FOR SELECT
--   TO public
--   USING (bucket_id = 'media_files');

-- Policy 4: Users can update their own files
DROP POLICY IF EXISTS "Users can update own media files" ON storage.objects;
CREATE POLICY "Users can update own media files"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'media_files' AND auth.uid()::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'media_files' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Policy 5: Users can delete their own files
DROP POLICY IF EXISTS "Users can delete own media files" ON storage.objects;
CREATE POLICY "Users can delete own media files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'media_files' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ============================================================================
-- STEP 10: HELPER FUNCTIONS FOR COMMON QUERIES
-- ============================================================================

-- Function to get user profile with content count
CREATE OR REPLACE FUNCTION public.get_user_profile_with_stats(user_uuid UUID)
RETURNS TABLE (
  id UUID,
  username TEXT,
  email TEXT,
  created_at TIMESTAMPTZ,
  content_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    up.id,
    up.username,
    au.email,
    up.created_at,
    COUNT(c.id)::BIGINT as content_count
  FROM public.user_profiles up
  JOIN auth.users au ON up.id = au.id
  LEFT JOIN public.content c ON c.user_id = up.id
  WHERE up.id = user_uuid
  GROUP BY up.id, up.username, au.email, up.created_at;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_user_profile_with_stats(UUID) TO authenticated;

-- ============================================================================
-- STEP 11: CREATE VIEWS FOR EASIER QUERYING
-- ============================================================================

-- View for content with user profile information
CREATE OR REPLACE VIEW public.content_with_user AS
SELECT 
  c.*,
  up.username,
  au.email as user_email
FROM public.content c
LEFT JOIN public.user_profiles up ON c.user_id = up.id
LEFT JOIN auth.users au ON c.user_id = au.id;

-- Grant access to the view
GRANT SELECT ON public.content_with_user TO authenticated;
GRANT SELECT ON public.content_with_user TO anon;

-- ============================================================================
-- STEP 12: ADD COMMENTS FOR DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE public.user_profiles IS 'User profile information extending Supabase auth.users';
COMMENT ON TABLE public.content IS 'Video content entries with metadata and location information';
COMMENT ON COLUMN public.content.guruhari_present IS 'Whether Guruhari is present in the video (yes/no)';
COMMENT ON COLUMN public.content.guruhari_goshi IS 'Whether Guruhari Goshi occurred (yes/no). Must be no if guruhari_present is no.';
COMMENT ON COLUMN public.content.goshi_location IS 'Location where Goshi occurred (only if guruhari_goshi is yes)';
COMMENT ON COLUMN public.content.place_location IS 'General location/venue where video was recorded';

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================
-- Run these queries after setup to verify everything is working:

-- Check tables exist
-- SELECT table_name FROM information_schema.tables 
-- WHERE table_schema = 'public' AND table_name IN ('user_profiles', 'content');

-- Check RLS is enabled
-- SELECT tablename, rowsecurity FROM pg_tables 
-- WHERE schemaname = 'public' AND tablename IN ('user_profiles', 'content');

-- Check policies
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
-- FROM pg_policies 
-- WHERE schemaname = 'public' AND tablename IN ('user_profiles', 'content');

-- Check triggers
-- SELECT trigger_name, event_manipulation, event_object_table, action_statement 
-- FROM information_schema.triggers 
-- WHERE event_object_schema = 'public';

-- Check storage bucket exists (run in Supabase Dashboard Storage section)
-- Check storage policies
-- SELECT * FROM storage.policies WHERE bucket_id = 'media_files';

-- ============================================================================
-- SETUP COMPLETE!
-- ============================================================================
-- Next Steps:
-- 1. Create the 'media_files' storage bucket manually in Supabase Dashboard:
--    Storage → New Bucket → Name: 'media_files' → Private → Create
--
-- 2. Update your environment variables:
--    NEXT_PUBLIC_SUPABASE_URL=your_project_url
--    NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
--
-- 3. Test the setup by creating a test user and content entry
--
-- 4. Update your Next.js code to use Supabase client instead of PHP API
-- ============================================================================

