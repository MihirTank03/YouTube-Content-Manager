-- Add RLS Policies to allow admins to manage all content
-- Run this in Supabase SQL Editor

-- ============================================================================
-- ADMIN POLICIES FOR CONTENT TABLE
-- ============================================================================

-- Policy: Admins can UPDATE any content
DROP POLICY IF EXISTS "Admins can update any content" ON public.content;
CREATE POLICY "Admins can update any content"
  ON public.content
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
    )
  );

-- Policy: Admins can DELETE any content
DROP POLICY IF EXISTS "Admins can delete any content" ON public.content;
CREATE POLICY "Admins can delete any content"
  ON public.content
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Admins can INSERT content (for any user if needed)
DROP POLICY IF EXISTS "Admins can insert any content" ON public.content;
CREATE POLICY "Admins can insert any content"
  ON public.content
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Verify policies are created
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
WHERE tablename = 'content'
ORDER BY cmd, policyname;

