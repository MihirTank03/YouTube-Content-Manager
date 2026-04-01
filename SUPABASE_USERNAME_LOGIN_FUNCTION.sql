-- Database function to get email from username for login
-- Run this in Supabase SQL Editor to enable username-based login

CREATE OR REPLACE FUNCTION public.get_email_from_username(username_input TEXT)
RETURNS TABLE(email TEXT) AS $$
BEGIN
  RETURN QUERY
  SELECT au.email::TEXT
  FROM public.user_profiles up
  JOIN auth.users au ON up.id = au.id
  WHERE up.username = username_input
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users and anon
GRANT EXECUTE ON FUNCTION public.get_email_from_username(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_email_from_username(TEXT) TO anon;

