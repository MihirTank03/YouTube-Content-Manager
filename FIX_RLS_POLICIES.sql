-- Fix RLS Policies for video_content table
-- Run this in your Supabase SQL Editor if you're getting RLS errors

-- First, drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Allow users to read their own content" ON video_content;
DROP POLICY IF EXISTS "Allow users to insert their own content" ON video_content;
DROP POLICY IF EXISTS "Allow users to update their own content" ON video_content;
DROP POLICY IF EXISTS "Allow users to delete their own content" ON video_content;

-- Recreate the policies with correct syntax

-- Policy 1: Users can only SELECT their own records
CREATE POLICY "Allow users to read their own content"
  ON video_content FOR SELECT
  USING (auth.uid() = user_id);

-- Policy 2: Users can only INSERT their own records
-- This checks that the user_id in the inserted row matches the authenticated user
CREATE POLICY "Allow users to insert their own content"
  ON video_content FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy 3: Users can only UPDATE their own records
CREATE POLICY "Allow users to update their own content"
  ON video_content FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy 4: Users can only DELETE their own records
CREATE POLICY "Allow users to delete their own content"
  ON video_content FOR DELETE
  USING (auth.uid() = user_id);

-- Verify policies are created
SELECT * FROM pg_policies WHERE tablename = 'video_content';

