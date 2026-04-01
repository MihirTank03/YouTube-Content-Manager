# Troubleshooting Guide

## Common Issues and Solutions

### 1. "new row violates row-level security policy" Error

**Problem:** When trying to create a new video, you get an RLS policy violation error.

**Solution:**

1. **Make sure the code fix is applied** - The `VideoForm.tsx` component now explicitly sets `user_id` when inserting new videos.

2. **Verify RLS Policies in Supabase:**
   - Go to your Supabase dashboard
   - Navigate to **Authentication** → **Policies**
   - Select the `video_content` table
   - Make sure you have all 4 policies created:
     - Allow users to read their own content (SELECT)
     - Allow users to insert their own content (INSERT)
     - Allow users to update their own content (UPDATE)
     - Allow users to delete their own content (DELETE)

3. **Recreate Policies if needed:**
   - Go to **SQL Editor** in Supabase
   - Run the SQL from `FIX_RLS_POLICIES.sql` file
   - This will drop and recreate all policies correctly

4. **Check User Authentication:**
   - Make sure you're logged in
   - Check browser console for any auth errors
   - Try logging out and logging back in

5. **Verify Table Schema:**
   - The `video_content` table should have a `user_id` column
   - It should reference `auth.users(id)`
   - It should be `NOT NULL`

### 2. Storage Upload Errors

**Problem:** Files can't be uploaded to Supabase Storage.

**Solutions:**
- Verify the `media_files` bucket exists and is set to **Private**
- Check storage policies are set correctly
- Ensure you're authenticated when uploading
- Check file size limits (Supabase has default limits)

### 3. Map Not Loading

**Problem:** The location map doesn't show up.

**Solutions:**
- Check browser console for errors
- Ensure Leaflet CSS is loading properly
- Try clearing browser cache
- Check if you're behind a firewall blocking map tiles

### 4. Address Search Not Working

**Problem:** Address autocomplete doesn't show suggestions.

**Solutions:**
- Check browser console for network errors
- OpenStreetMap Nominatim might be rate-limiting (try waiting a moment)
- Check internet connection
- Verify the geocoding API is accessible

### 5. Authentication Issues

**Problem:** Can't log in or getting redirected.

**Solutions:**
- Check `.env.local` file has correct Supabase credentials
- Verify Supabase project is active (not paused)
- Clear browser cookies and try again
- Check if email confirmation is required in Supabase settings

### 6. Build/Compile Errors

**Problem:** `npm run dev` fails with errors.

**Solutions:**
- Delete `node_modules` and `package-lock.json`
- Run `npm install` again
- Check Node.js version (should be 18+)
- Clear Next.js cache: `rm -rf .next`

### Quick Diagnostic Queries

Run these in Supabase SQL Editor to check your setup:

```sql
-- Check if RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' AND tablename = 'video_content';

-- Check existing policies
SELECT * FROM pg_policies WHERE tablename = 'video_content';

-- Check table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'video_content';

-- Test current user ID (run this after logging in)
SELECT auth.uid() as current_user_id;
```

### Still Having Issues?

1. Check Supabase logs in the dashboard
2. Check browser console for JavaScript errors
3. Verify all environment variables are set correctly
4. Make sure you're using the latest code from the repository
5. Try creating a test user and see if the issue persists

