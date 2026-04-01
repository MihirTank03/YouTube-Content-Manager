# 🚀 Quick Start Guide

## Step-by-Step Instructions to Run the Project

### Step 1: Install Dependencies

Open your terminal in the project directory and run:

```bash
npm install
```

This will install all required packages (Next.js, React, Supabase, Tailwind CSS, Leaflet, etc.)

### Step 2: Create Environment File

Create a file named `.env.local` in the root directory (same level as `package.json`).

**On Windows:**
```powershell
New-Item -Path ".env.local" -ItemType File
```

Then add your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://ypedtrklgaocawmxtfdp.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlwZWR0cmtsZ2FvY2F3bXh0ZmRwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5MDAyNjUsImV4cCI6MjA3NzQ3NjI2NX0.AW-XsmFQOtiHD35bQalo1DIqPwTyXfgSgDIrzzQ3ggI
```

**Important:** Make sure there are no spaces around the `=` sign and no quotes around the values.

### Step 3: Set Up Supabase Database

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Select your project (`ypedtrklgaocawmxtfdp`)
3. Click on **SQL Editor** in the left sidebar
4. Click **New Query**
5. Copy and paste the SQL from `SUPABASE_SETUP.md` (or see below)
6. Click **Run** (or press Ctrl+Enter)

**Required SQL:**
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

-- Enable Row Level Security
ALTER TABLE video_content ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Allow users to read their own content"
  ON video_content FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Allow users to insert their own content"
  ON video_content FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Allow users to update their own content"
  ON video_content FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Allow users to delete their own content"
  ON video_content FOR DELETE
  USING (auth.uid() = user_id);
```

### Step 4: Set Up Storage Bucket

1. In Supabase dashboard, go to **Storage**
2. Click **New bucket**
3. Name it: `media_files`
4. Set it to **Private**
5. Click **Create bucket**
6. Go to **Policies** tab and add the following policies:

```sql
-- Allow authenticated uploads
CREATE POLICY "Allow authenticated uploads"
  ON STORAGE.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'media_files');

-- Allow users to read their own files
CREATE POLICY "Allow users to read their own files"
  ON STORAGE.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'media_files');

-- Allow users to delete their own files
CREATE POLICY "Allow users to delete their own files"
  ON STORAGE.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'media_files');
```

### Step 5: Run the Development Server

In your terminal, run:

```bash
npm run dev
```

You should see:
```
✓ Ready in 2.5s
○ Local:        http://localhost:3000
```

### Step 6: Open in Browser

Open your browser and go to:
```
http://localhost:3000
```

### Step 7: Create Your First Account

1. Click **"Sign up"** or go to `/signup`
2. Enter your email and password
3. Check your email for verification (if email confirmation is enabled)
4. Sign in at `/login`
5. You'll be redirected to the dashboard

## 🎉 You're All Set!

Now you can:
- Add new videos with the "Add New Video" button
- Upload video/audio files
- Set locations on the map
- Edit and delete your videos
- Share video links

## Troubleshooting

### Port 3000 Already in Use
```bash
# Use a different port
npm run dev -- -p 3001
```

### Module Not Found Errors
```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Supabase Connection Errors
- Verify `.env.local` file exists and has correct values
- Make sure there are no extra spaces or quotes
- Restart the dev server after creating `.env.local`

### Database Errors
- Make sure you ran all the SQL scripts in Supabase
- Verify RLS policies are created correctly
- Check that the `video_content` table exists

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

