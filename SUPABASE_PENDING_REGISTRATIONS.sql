-- Create pending user registrations table
-- This stores registration requests that need admin approval

CREATE TABLE IF NOT EXISTS public.user_registrations (
  id BIGSERIAL PRIMARY KEY,
  username TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  status TEXT CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  approved_at TIMESTAMPTZ,
  approved_by UUID REFERENCES auth.users(id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_registrations_status ON public.user_registrations(status);
CREATE INDEX IF NOT EXISTS idx_user_registrations_email ON public.user_registrations(email);
CREATE INDEX IF NOT EXISTS idx_user_registrations_created_at ON public.user_registrations(created_at DESC);

-- Enable RLS
ALTER TABLE public.user_registrations ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can insert (register)
DROP POLICY IF EXISTS "Anyone can register" ON public.user_registrations;
CREATE POLICY "Anyone can register"
  ON public.user_registrations
  FOR INSERT
  TO public
  WITH CHECK (true);

-- Policy: Only admins can view all registrations
-- Note: You'll need to add an 'is_admin' field to user_profiles or use a role system
-- For now, we'll allow authenticated users to view (you can restrict later)
DROP POLICY IF EXISTS "Authenticated can view registrations" ON public.user_registrations;
CREATE POLICY "Authenticated can view registrations"
  ON public.user_registrations
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Only admins can update (approve/reject)
-- For now, allowing authenticated users (restrict to admins later)
DROP POLICY IF EXISTS "Authenticated can update registrations" ON public.user_registrations;
CREATE POLICY "Authenticated can update registrations"
  ON public.user_registrations
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Add updated_at trigger
DROP TRIGGER IF EXISTS set_updated_at_user_registrations ON public.user_registrations;
CREATE TRIGGER set_updated_at_user_registrations
  BEFORE UPDATE ON public.user_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Add comment
COMMENT ON TABLE public.user_registrations IS 'Pending user registration requests awaiting admin approval';

