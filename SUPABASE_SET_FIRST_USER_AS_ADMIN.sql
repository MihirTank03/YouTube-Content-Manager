-- Set the first user (your account) as admin
-- Run this after creating your first user account

-- Option 1: Set by email (replace with your email)
UPDATE public.user_profiles
SET role = 'admin'
WHERE id IN (
  SELECT id FROM auth.users WHERE email = 'your-email@example.com'
);

-- Option 2: Set the oldest user as admin
UPDATE public.user_profiles
SET role = 'admin'
WHERE id = (
  SELECT id FROM public.user_profiles
  ORDER BY created_at ASC
  LIMIT 1
);

-- Verify admin was set
SELECT id, username, email, role 
FROM public.user_profiles 
WHERE role = 'admin';

