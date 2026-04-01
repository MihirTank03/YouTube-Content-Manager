-- Fix RLS Policies for shared_videos table
-- This fixes the issue when sharing videos to the same person and adds automatic cleanup

-- ============================================================================
-- FIX INSERT POLICY (Allow upsert operations)
-- ============================================================================

-- Drop existing INSERT policy
DROP POLICY IF EXISTS "Admins can share videos" ON public.shared_videos;

-- Create new INSERT policy that allows upsert (handles sharing to same person)
CREATE POLICY "Admins can share videos"
  ON public.shared_videos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    ) AND auth.uid() = shared_by
  );

-- ============================================================================
-- ADD UPDATE POLICY (For upsert operations when sharing to same person)
-- ============================================================================

-- Policy: Admins can update shared videos (for extending expiration, etc.)
DROP POLICY IF EXISTS "Admins can update shared videos" ON public.shared_videos;
CREATE POLICY "Admins can update shared videos"
  ON public.shared_videos
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    ) AND auth.uid() = shared_by
  );

-- ============================================================================
-- IMPROVE CLEANUP FUNCTION (Make it SECURITY DEFINER for automatic cleanup)
-- ============================================================================

-- Drop and recreate cleanup function with SECURITY DEFINER
DROP FUNCTION IF EXISTS public.cleanup_expired_shared_videos();
CREATE OR REPLACE FUNCTION public.cleanup_expired_shared_videos()
RETURNS void AS $$
BEGIN
  DELETE FROM public.shared_videos
  WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to service_role (for cron jobs)
GRANT EXECUTE ON FUNCTION public.cleanup_expired_shared_videos() TO service_role;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_shared_videos() TO authenticated;

-- ============================================================================
-- CREATE TRIGGER FOR AUTOMATIC CLEANUP (Optional - runs on every query)
-- ============================================================================

-- Function to clean up expired videos (called by trigger)
CREATE OR REPLACE FUNCTION public.auto_cleanup_expired_shared_videos()
RETURNS TRIGGER AS $$
BEGIN
  -- Clean up expired videos (only if there are any)
  DELETE FROM public.shared_videos
  WHERE expires_at < now();
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trigger_cleanup_expired_shared_videos ON public.shared_videos;

-- Create trigger that runs cleanup before SELECT operations
-- Note: This is a workaround - ideally use a cron job
CREATE TRIGGER trigger_cleanup_expired_shared_videos
  AFTER INSERT OR UPDATE ON public.shared_videos
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.auto_cleanup_expired_shared_videos();

-- ============================================================================
-- SET UP CRON JOB FOR AUTOMATIC CLEANUP (Recommended)
-- ============================================================================
-- Uncomment and run this if you have pg_cron extension enabled
-- This will run cleanup every hour

/*
-- Enable pg_cron extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule cleanup to run every hour
SELECT cron.schedule(
  'cleanup-expired-shared-videos',
  '0 * * * *', -- Every hour at minute 0
  $$SELECT public.cleanup_expired_shared_videos();$$
);
*/

-- ============================================================================
-- VERIFY POLICIES
-- ============================================================================

-- Check all policies on shared_videos table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'shared_videos'
ORDER BY cmd, policyname;

