-- Sub Admin and Sabha System
-- This enables sub_admin role and sabha management functionality

-- Update role column to include 'sub_admin'
ALTER TABLE public.user_profiles 
DROP CONSTRAINT IF EXISTS user_profiles_role_check;

ALTER TABLE public.user_profiles 
ADD CONSTRAINT user_profiles_role_check 
CHECK (role IN ('admin', 'user', 'sub_admin'));

-- Create sabha table
CREATE TABLE IF NOT EXISTS public.sabha (
  id BIGSERIAL PRIMARY KEY,
  sabha_name TEXT NOT NULL,
  sabha_date DATE NOT NULL,
  sabha_location TEXT,
  speaker_name TEXT,
  description TEXT,
  guruhari_present TEXT CHECK (guruhari_present IN ('yes', 'no')) DEFAULT 'no' NOT NULL,
  guruhari_goshi TEXT CHECK (guruhari_goshi IN ('yes', 'no')) DEFAULT 'no' NOT NULL,
  goshi_location TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Create indexes for sabha table
CREATE INDEX IF NOT EXISTS idx_sabha_created_at ON public.sabha(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sabha_sabha_date ON public.sabha(sabha_date DESC);
CREATE INDEX IF NOT EXISTS idx_sabha_created_by ON public.sabha(created_by);
CREATE INDEX IF NOT EXISTS idx_sabha_guruhari_present ON public.sabha(guruhari_present);
CREATE INDEX IF NOT EXISTS idx_sabha_guruhari_goshi ON public.sabha(guruhari_goshi);

-- Enable RLS on sabha table
ALTER TABLE public.sabha ENABLE ROW LEVEL SECURITY;

-- Apply updated_at trigger to sabha
DROP TRIGGER IF EXISTS set_updated_at_sabha ON public.sabha;
CREATE TRIGGER set_updated_at_sabha
  BEFORE UPDATE ON public.sabha
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Apply guruhari logic trigger to sabha
DROP TRIGGER IF EXISTS enforce_guruhari_logic_sabha ON public.sabha;
CREATE TRIGGER enforce_guruhari_logic_sabha
  BEFORE INSERT OR UPDATE ON public.sabha
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_guruhari_logic();

-- RLS Policies for sabha table

-- Policy: Sub admins can view all sabha
DROP POLICY IF EXISTS "Sub admins can view all sabha" ON public.sabha;
CREATE POLICY "Sub admins can view all sabha"
  ON public.sabha
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
  );

-- Policy: Admins can view all sabha
DROP POLICY IF EXISTS "Admins can view all sabha" ON public.sabha;
CREATE POLICY "Admins can view all sabha"
  ON public.sabha
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Sub admins can insert sabha
DROP POLICY IF EXISTS "Sub admins can insert sabha" ON public.sabha;
CREATE POLICY "Sub admins can insert sabha"
  ON public.sabha
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    ) AND auth.uid() = created_by
  );

-- Policy: Admins can insert sabha
DROP POLICY IF EXISTS "Admins can insert sabha" ON public.sabha;
CREATE POLICY "Admins can insert sabha"
  ON public.sabha
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    ) AND auth.uid() = created_by
  );

-- Policy: Sub admins can update sabha
DROP POLICY IF EXISTS "Sub admins can update sabha" ON public.sabha;
CREATE POLICY "Sub admins can update sabha"
  ON public.sabha
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
  );

-- Policy: Admins can update sabha
DROP POLICY IF EXISTS "Admins can update sabha" ON public.sabha;
CREATE POLICY "Admins can update sabha"
  ON public.sabha
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- Policy: Sub admins can delete sabha
DROP POLICY IF EXISTS "Sub admins can delete sabha" ON public.sabha;
CREATE POLICY "Sub admins can delete sabha"
  ON public.sabha
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'sub_admin'
    )
  );

-- Policy: Admins can delete sabha
DROP POLICY IF EXISTS "Admins can delete sabha" ON public.sabha;
CREATE POLICY "Admins can delete sabha"
  ON public.sabha
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.user_profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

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

-- Update content RLS to exclude sub_admin from viewing content
-- Sub admins should NOT see content/media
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
    -- Users can see their own content (but NOT sub_admin)
    (
      auth.uid() = user_id
      AND NOT EXISTS (
        SELECT 1 FROM public.user_profiles
        WHERE id = auth.uid() AND role = 'sub_admin'
      )
    )
    OR
    -- Users can see shared videos (that haven't expired) (but NOT sub_admin)
    (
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
    )
  );

-- Update quick_media RLS to exclude sub_admin
-- Note: This assumes quick_media table exists. If policies don't exist, they'll be skipped.
DO $$
BEGIN
  -- Try to drop and recreate quick_media policies if they exist
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'quick_media') THEN
    -- Drop existing admin policy if it exists
    DROP POLICY IF EXISTS "Admins can view all quick media" ON public.quick_media;
    
    -- Create new policy that excludes sub_admin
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
  END IF;
END $$;

