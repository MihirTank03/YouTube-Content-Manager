-- Shared Videos System
-- This enables admins to share videos with specific users for a limited time

-- Add role column to user_profiles
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS role TEXT CHECK (role IN ('admin', 'user')) DEFAULT 'user' NOT NULL;

-- Create shared_videos table
CREATE TABLE IF NOT EXISTS public.shared_videos (
  id BIGSERIAL PRIMARY KEY,
  content_id BIGINT REFERENCES public.content(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  shared_by UUID REFERENCES auth.users(id) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(content_id, user_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_shared_videos_user_id ON public.shared_videos(user_id);
CREATE INDEX IF NOT EXISTS idx_shared_videos_content_id ON public.shared_videos(content_id);
CREATE INDEX IF NOT EXISTS idx_shared_videos_expires_at ON public.shared_videos(expires_at);

-- Enable RLS
ALTER TABLE public.shared_videos ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own shared videos (that haven't expired)
DROP POLICY IF EXISTS "Users can view their shared videos" ON public.shared_videos;
CREATE POLICY "Users can view their shared videos"
  ON public.shared_videos
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND expires_at > now());

-- Policy: Admins can view all shared videos
DROP POLICY IF EXISTS "Admins can view all shared videos" ON public.shared_videos;
CREATE POLICY "Admins can view all shared videos"
  ON public.shared_videos
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Admins can insert shared videos
DROP POLICY IF EXISTS "Admins can share videos" ON public.shared_videos;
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

-- Policy: Admins can delete shared videos
DROP POLICY IF EXISTS "Admins can delete shared videos" ON public.shared_videos;
CREATE POLICY "Admins can delete shared videos"
  ON public.shared_videos
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Function to automatically clean up expired shared videos
CREATE OR REPLACE FUNCTION public.cleanup_expired_shared_videos()
RETURNS void AS $$
BEGIN
  DELETE FROM public.shared_videos
  WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql;

-- Create a function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(user_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_profiles
    WHERE id = user_uuid AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update content RLS to allow users to see shared videos
DROP POLICY IF EXISTS "Users can view shared content" ON public.content;
CREATE POLICY "Users can view shared content"
  ON public.content
  FOR SELECT
  TO authenticated
  USING (
    -- Admins can see all
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
    OR
    -- Users can see their own content
    auth.uid() = user_id
    OR
    -- Users can see shared videos (that haven't expired)
    EXISTS (
      SELECT 1 FROM public.shared_videos
      WHERE content_id = id
        AND user_id = auth.uid()
        AND expires_at > now()
    )
  );

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_shared_videos() TO authenticated;

