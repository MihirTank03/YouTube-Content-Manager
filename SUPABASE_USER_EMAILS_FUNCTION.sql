-- Function to get user emails for admin panel
-- This allows admins to see user emails in the admin panel

CREATE OR REPLACE FUNCTION public.get_users_with_emails()
RETURNS TABLE (
  id UUID,
  username TEXT,
  email TEXT,
  role TEXT,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    up.id,
    up.username,
    au.email::TEXT,
    COALESCE(up.role, 'user')::TEXT as role,
    up.created_at
  FROM public.user_profiles up
  JOIN auth.users au ON up.id = au.id
  WHERE COALESCE(up.role, 'user') = 'user'
  ORDER BY up.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_users_with_emails() TO authenticated;

