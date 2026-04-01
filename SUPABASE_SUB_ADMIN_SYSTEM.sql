-- Sub Admin System
-- This enables sub_admin role with full content access (can see and edit all content)

-- Update role column to include 'sub_admin'
ALTER TABLE public.user_profiles 
DROP CONSTRAINT IF EXISTS user_profiles_role_check;

ALTER TABLE public.user_profiles 
ADD CONSTRAINT user_profiles_role_check 
CHECK (role IN ('admin', 'user', 'sub_admin'));

-- Create a function to check if user is sub_admin
CREATE OR REPLACE FUNCTION public.is_sub_admin(user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = user_uuid AND role = 'sub_admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.is_sub_admin(UUID) TO authenticated;

-- Update content RLS policies
-- Sub admins can see and edit ALL content (like admin, but cannot share)

-- Drop existing content SELECT policies
DROP POLICY IF EXISTS "Users can view shared content" ON public.content;
DROP POLICY IF EXISTS "Users can view their own content" ON public.content;
DROP POLICY IF EXISTS "Admins can view all content" ON public.content;
DROP POLICY IF EXISTS "Sub admins can view their own content" ON public.content;

-- Policy: Admins can see all content
CREATE POLICY "Admins can view all content"
  ON public.content
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Sub admins can see all content
CREATE POLICY "Sub admins can view all content"
  ON public.content
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
  );

-- Policy: Regular users can see their own content
CREATE POLICY "Users can view their own content"
  ON public.content
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Regular users can see shared content (but NOT sub_admin or admin)
CREATE POLICY "Users can view shared content"
  ON public.content
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.shared_videos
      WHERE content_id = id
        AND user_id = auth.uid()
        AND expires_at > now()
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Update content INSERT policies
-- Sub admins can insert content

DROP POLICY IF EXISTS "Users can insert their own content" ON public.content;
DROP POLICY IF EXISTS "Admins can insert any content" ON public.content;
DROP POLICY IF EXISTS "Sub admins can insert their own content" ON public.content;

-- Policy: Admins can insert content
CREATE POLICY "Admins can insert any content"
  ON public.content
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
    AND auth.uid() = user_id
  );

-- Policy: Sub admins can insert content
CREATE POLICY "Sub admins can insert content"
  ON public.content
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
    AND auth.uid() = user_id
  );

-- Policy: Regular users can insert their own content
CREATE POLICY "Users can insert their own content"
  ON public.content
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Update content UPDATE policies
-- Sub admins can update ALL content

DROP POLICY IF EXISTS "Users can update their own content" ON public.content;
DROP POLICY IF EXISTS "Admins can update any content" ON public.content;
DROP POLICY IF EXISTS "Sub admins can update their own content" ON public.content;

-- Policy: Admins can update any content
CREATE POLICY "Admins can update any content"
  ON public.content
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Sub admins can update any content
CREATE POLICY "Sub admins can update any content"
  ON public.content
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
  );

-- Policy: Regular users can update their own content
CREATE POLICY "Users can update their own content"
  ON public.content
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Update content DELETE policies
-- Sub admins can delete ALL content

DROP POLICY IF EXISTS "Users can delete their own content" ON public.content;
DROP POLICY IF EXISTS "Admins can delete any content" ON public.content;
DROP POLICY IF EXISTS "Sub admins can delete their own content" ON public.content;

-- Policy: Admins can delete any content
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

-- Policy: Sub admins can delete any content
CREATE POLICY "Sub admins can delete any content"
  ON public.content
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
  );

-- Policy: Regular users can delete their own content
CREATE POLICY "Users can delete their own content"
  ON public.content
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Prevent sub_admin from sharing videos
-- Update shared_videos policies to exclude sub_admin

-- Policy: Only admins can share videos (sub_admin cannot)
DROP POLICY IF EXISTS "Admins can share videos" ON public.shared_videos;
CREATE POLICY "Admins can share videos"
  ON public.shared_videos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
    AND auth.uid() = shared_by
    AND NOT EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
  );

-- Update quick_media policies to allow sub_admin to see and edit all
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'quick_media') THEN
    -- Drop existing policies
    DROP POLICY IF EXISTS "Admins can view all quick media" ON public.quick_media;
    DROP POLICY IF EXISTS "Users can view their own quick media" ON public.quick_media;
    DROP POLICY IF EXISTS "Sub admins can view their own quick media" ON public.quick_media;
    DROP POLICY IF EXISTS "Users can view their own or shared quick media" ON public.quick_media;
    
    -- Policy: Admins can view all quick media
    CREATE POLICY "Admins can view all quick media"
      ON public.quick_media
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.user_profiles
          WHERE id = auth.uid() AND role = 'admin'
        )
      );

    -- Policy: Sub admins can view all quick media
    CREATE POLICY "Sub admins can view all quick media"
      ON public.quick_media
      FOR SELECT
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.user_profiles
          WHERE id = auth.uid() AND role = 'sub_admin'
        )
      );

    -- Policy: Regular users can view their own or shared quick media
    CREATE POLICY "Users can view their own or shared quick media"
      ON public.quick_media
      FOR SELECT
      TO authenticated
      USING (
        (
          auth.uid() = user_id
          OR EXISTS (
            SELECT 1 FROM public.shared_quick_media
            WHERE quick_media_id = id
              AND user_id = auth.uid()
              AND expires_at > now()
          )
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.user_profiles
          WHERE id = auth.uid() AND role = 'sub_admin'
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.user_profiles
          WHERE id = auth.uid() AND role = 'admin'
        )
      );
  END IF;
END $$;
