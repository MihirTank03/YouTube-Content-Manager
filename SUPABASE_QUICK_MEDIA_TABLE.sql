-- Quick Media Upload Table
-- This table stores quick video/audio uploads from admin
-- Separate from the main content table for better organization

-- Create quick_media table
CREATE TABLE IF NOT EXISTS public.quick_media (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  media_name TEXT NOT NULL,
  video_file_name TEXT,
  audio_file_name TEXT,
  videopresent TEXT CHECK (videopresent IN ('yes', 'no')) DEFAULT 'no' NOT NULL,
  audiopresent TEXT CHECK (audiopresent IN ('yes', 'no')) DEFAULT 'no' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_quick_media_user_id ON public.quick_media(user_id);
CREATE INDEX IF NOT EXISTS idx_quick_media_created_at ON public.quick_media(created_at DESC);

-- Enable RLS
ALTER TABLE public.quick_media ENABLE ROW LEVEL SECURITY;

-- Policy: Admins can insert quick media
DROP POLICY IF EXISTS "Admins can insert quick media" ON public.quick_media;
CREATE POLICY "Admins can insert quick media"
  ON public.quick_media
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    ) AND auth.uid() = user_id
  );

-- Policy: Admins can view all quick media
DROP POLICY IF EXISTS "Admins can view all quick media" ON public.quick_media;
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

-- Policy: Users can view their own quick media
DROP POLICY IF EXISTS "Users can view their own quick media" ON public.quick_media;
CREATE POLICY "Users can view their own quick media"
  ON public.quick_media
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Policy: Users can view shared quick media (via shared_quick_media table)
DROP POLICY IF EXISTS "Users can view shared quick media" ON public.quick_media;
CREATE POLICY "Users can view shared quick media"
  ON public.quick_media
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.shared_quick_media
      WHERE quick_media_id = quick_media.id
        AND user_id = auth.uid()
        AND expires_at > now()
    )
  );

-- Policy: Admins can update quick media
DROP POLICY IF EXISTS "Admins can update quick media" ON public.quick_media;
CREATE POLICY "Admins can update quick media"
  ON public.quick_media
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Admins can delete quick media
DROP POLICY IF EXISTS "Admins can delete quick media" ON public.quick_media;
CREATE POLICY "Admins can delete quick media"
  ON public.quick_media
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Create shared_quick_media table for sharing quick media with users
CREATE TABLE IF NOT EXISTS public.shared_quick_media (
  id BIGSERIAL PRIMARY KEY,
  quick_media_id BIGINT REFERENCES public.quick_media(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  shared_by UUID REFERENCES auth.users(id) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(quick_media_id, user_id)
);

-- Create indexes for shared_quick_media
CREATE INDEX IF NOT EXISTS idx_shared_quick_media_user_id ON public.shared_quick_media(user_id);
CREATE INDEX IF NOT EXISTS idx_shared_quick_media_quick_media_id ON public.shared_quick_media(quick_media_id);
CREATE INDEX IF NOT EXISTS idx_shared_quick_media_expires_at ON public.shared_quick_media(expires_at);

-- Enable RLS for shared_quick_media
ALTER TABLE public.shared_quick_media ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own shared quick media (that haven't expired)
DROP POLICY IF EXISTS "Users can view their shared quick media" ON public.shared_quick_media;
CREATE POLICY "Users can view their shared quick media"
  ON public.shared_quick_media
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id AND expires_at > now());

-- Policy: Admins can view all shared quick media
DROP POLICY IF EXISTS "Admins can view all shared quick media" ON public.shared_quick_media;
CREATE POLICY "Admins can view all shared quick media"
  ON public.shared_quick_media
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Admins can share quick media
DROP POLICY IF EXISTS "Admins can share quick media" ON public.shared_quick_media;
CREATE POLICY "Admins can share quick media"
  ON public.shared_quick_media
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    ) AND auth.uid() = shared_by
  );

-- Policy: Admins can update shared quick media
DROP POLICY IF EXISTS "Admins can update shared quick media" ON public.shared_quick_media;
CREATE POLICY "Admins can update shared quick media"
  ON public.shared_quick_media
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

-- Policy: Admins can delete shared quick media
DROP POLICY IF EXISTS "Admins can delete shared quick media" ON public.shared_quick_media;
CREATE POLICY "Admins can delete shared quick media"
  ON public.shared_quick_media
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_quick_media_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS trigger_update_quick_media_updated_at ON public.quick_media;
CREATE TRIGGER trigger_update_quick_media_updated_at
  BEFORE UPDATE ON public.quick_media
  FOR EACH ROW
  EXECUTE FUNCTION public.update_quick_media_updated_at();

