# Supabase Quick Setup Guide

## Prerequisites
- Supabase account (sign up at [supabase.com](https://supabase.com))
- New Supabase project created

## Step-by-Step Setup

### Step 1: Run the SQL Script

1. Open your Supabase Dashboard
2. Go to **SQL Editor**
3. Click **New Query**
4. Copy and paste the entire contents of `SUPABASE_COMPLETE_SETUP.sql`
5. Click **Run** (or press `Ctrl+Enter`)
6. Wait for all statements to execute successfully

**Expected Output:** 
- ✅ Tables created: `user_profiles`, `content`
- ✅ Triggers created: `handle_updated_at`, `enforce_guruhari_logic`, `handle_new_user`
- ✅ RLS policies created for all tables
- ✅ Functions and views created

### Step 2: Create Storage Bucket

1. Go to **Storage** in your Supabase Dashboard
2. Click **New Bucket**
3. Configure:
   - **Name:** `media_files`
   - **Public:** ❌ Unchecked (Private bucket)
   - **File size limit:** 50 MB (or your preference)
   - **Allowed MIME types:** (optional) `video/mp4,video/webm,audio/mpeg,audio/wav,audio/mp3`
4. Click **Create Bucket**

**Note:** The storage policies from the SQL script will automatically apply to this bucket.

### Step 3: Get API Credentials

1. Go to **Project Settings** → **API**
2. Copy the following values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)

### Step 4: Configure Environment Variables

Create or update `.env.local` in your project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Step 5: Verify Setup

Run these queries in the SQL Editor to verify:

#### Check Tables
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('user_profiles', 'content');
```

#### Check RLS is Enabled
```sql
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('user_profiles', 'content');
```

#### Check Policies
```sql
SELECT policyname, cmd 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename IN ('user_profiles', 'content');
```

#### Check Storage Bucket
- Go to **Storage** → Verify `media_files` bucket exists
- Go to **Storage** → **Policies** → Verify policies are listed

### Step 6: Test Authentication (Optional)

1. Go to **Authentication** → **Users**
2. Click **Add user** → **Create new user**
3. Enter email and password
4. Check that a profile is automatically created in `user_profiles` table

### Step 7: Test Content Creation (Optional)

Run this in SQL Editor (replace `USER_ID` with a real UUID from auth.users):

```sql
-- Get your user ID first
SELECT id FROM auth.users LIMIT 1;

-- Then insert test content (replace USER_ID with actual UUID)
INSERT INTO public.content (user_id, video_name, video_link)
VALUES ('USER_ID', 'Test Video', 'https://youtube.com/watch?v=test');
```

## What Gets Created

### Tables
- ✅ `user_profiles` - User profile information
- ✅ `content` - Video content entries

### Functions
- ✅ `handle_updated_at()` - Auto-update timestamps
- ✅ `enforce_guruhari_logic()` - Business rule enforcement
- ✅ `handle_new_user()` - Auto-create profiles
- ✅ `get_user_profile_with_stats()` - Helper function

### Views
- ✅ `content_with_user` - Content joined with user info

### Triggers
- ✅ Auto-update `updated_at` on both tables
- ✅ Enforce Guruhari business logic
- ✅ Auto-create user profiles

### RLS Policies
- ✅ 3 policies for `user_profiles`
- ✅ 5 policies for `content`
- ✅ 4 policies for storage

## Troubleshooting

### Error: "relation already exists"
**Solution:** Drop existing tables first or modify the SQL to use `CREATE TABLE IF NOT EXISTS` (already included).

### Error: "permission denied for table"
**Solution:** Ensure you're running the SQL as a superuser (default in Supabase Dashboard).

### Error: "bucket does not exist"
**Solution:** Create the storage bucket manually first (Step 2), then policies will work.

### RLS blocking all queries
**Solution:** 
1. Check policies exist: `SELECT * FROM pg_policies WHERE tablename = 'content';`
2. Ensure user is authenticated
3. Check policy conditions match your use case

### Storage upload fails
**Solution:**
1. Verify bucket exists and is named exactly `media_files`
2. Check storage policies are created
3. Ensure user is authenticated
4. Verify folder structure matches policy expectations

## Next Steps

1. ✅ Update your Next.js code to use Supabase client
2. ✅ Replace API calls with Supabase queries
3. ✅ Update authentication to use Supabase Auth
4. ✅ Test all CRUD operations
5. ✅ Deploy and verify in production

## Support

- Full schema documentation: See `SUPABASE_DATABASE_SCHEMA.md`
- Complete SQL script: See `SUPABASE_COMPLETE_SETUP.sql`
- Supabase Docs: https://supabase.com/docs

---

**Setup Complete!** 🎉

Your Supabase database is now ready for the YouTube Content Manager application.

