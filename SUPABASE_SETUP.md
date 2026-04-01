# Supabase Setup Guide

This document provides detailed instructions for setting up your Supabase project for the YouTube Content Manager application.

## Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Sign up or log in
3. Create a new project
4. Wait for the project to finish initializing

## Step 2: Get API Credentials

1. Go to **Project Settings** → **API**
2. Copy the following:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Step 3: Create Database Table

1. Go to **SQL Editor** in your Supabase dashboard
2. Run the following SQL:

```sql
-- Create the video_content table
CREATE TABLE video_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT now(),
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  video_name TEXT NOT NULL,
  video_link TEXT,
  speaker_name TEXT,
  video_date DATE,
  media_type TEXT CHECK (media_type IN ('video', 'audio')) NOT NULL,
  media_url TEXT,
  guruhari_present BOOLEAN DEFAULT false,
  location_lat NUMERIC,
  location_lng NUMERIC
);
```

## Step 4: Enable Row Level Security (RLS)

1. In the SQL Editor, run:

```sql
-- Enable RLS
ALTER TABLE video_content ENABLE ROW LEVEL SECURITY;
```

## Step 5: Create RLS Policies

Run the following policies in the SQL Editor:

```sql
-- Policy 1: Users can only SELECT their own records
CREATE POLICY "Allow users to read their own content"
  ON video_content FOR SELECT
  USING (auth.uid() = user_id);

-- Policy 2: Users can only INSERT their own records
CREATE POLICY "Allow users to insert their own content"
  ON video_content FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy 3: Users can only UPDATE their own records
CREATE POLICY "Allow users to update their own content"
  ON video_content FOR UPDATE
  USING (auth.uid() = user_id);

-- Policy 4: Users can only DELETE their own records
CREATE POLICY "Allow users to delete their own content"
  ON video_content FOR DELETE
  USING (auth.uid() = user_id);
```

## Step 6: Create Storage Bucket

1. Go to **Storage** in your Supabase dashboard
2. Click **New bucket**
3. Name it: `media_files`
4. Set it to **Private** (important!)
5. Click **Create bucket**

## Step 7: Create Storage Policies

1. Go to **Storage** → **Policies** → Select `media_files` bucket
2. Click **New Policy**
3. Create the following policies:

### Policy 1: Allow Uploads

```sql
CREATE POLICY "Allow authenticated uploads"
  ON STORAGE.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'media_files');
```

### Policy 2: Allow Reads

```sql
CREATE POLICY "Allow users to read their own files"
  ON STORAGE.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'media_files');
```

### Policy 3: Allow Deletes

```sql
CREATE POLICY "Allow users to delete their own files"
  ON STORAGE.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'media_files');
```

Alternatively, you can use the **SQL Editor** and run all three policies at once.

## Step 8: Verify Setup

1. Check that the `video_content` table exists in **Table Editor**
2. Verify RLS is enabled (should see a shield icon)
3. Verify the `media_files` bucket exists in **Storage**
4. Check that storage policies are created

## Step 9: Configure Authentication (Optional)

1. Go to **Authentication** → **Settings**
2. Configure email templates if desired
3. Set up redirect URLs for password reset (e.g., `http://localhost:3000/reset-password`)

## Troubleshooting

### Common Issues

1. **RLS blocking queries**: Make sure you're logged in and policies are correctly set
2. **Storage upload fails**: Verify bucket is private and policies allow INSERT
3. **Can't read files**: Check that SELECT policy is enabled
4. **Foreign key errors**: Ensure `user_id` references `auth.users(id)`

### Testing Queries

Test your setup in the SQL Editor:

```sql
-- Check if table exists
SELECT * FROM video_content LIMIT 1;

-- Check RLS policies
SELECT * FROM pg_policies WHERE tablename = 'video_content';

-- Check storage policies
SELECT * FROM storage.policies WHERE bucket_id = 'media_files';
```

Your Supabase setup is now complete! 🎉

