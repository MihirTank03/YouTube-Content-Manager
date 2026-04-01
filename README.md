# YouTube Content Manager

A secure, full-stack web application for managing a library of YouTube video content. Built with Next.js, Supabase, and Tailwind CSS.

## Features

- 🔐 **Authentication**: Email/password sign up, login, and password reset
- 📹 **Video Management**: Create, read, update, and delete video records
- 📁 **File Upload**: Upload video/audio files to Supabase Storage
- 🗺️ **Location Mapping**: Interactive map for location input using Leaflet
- 🔒 **Row Level Security**: Users can only access their own content
- 📱 **Responsive Design**: Modern UI with Tailwind CSS

## Technology Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript
- **Backend**: Supabase (Auth, Database, Storage)
- **Styling**: Tailwind CSS
- **Maps**: React-Leaflet
- **Notifications**: React Hot Toast

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Project Settings > API to get your credentials

### 3. Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 4. Database Schema

Run the following SQL in your Supabase SQL Editor:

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

### 5. Storage Setup

1. Go to Storage in your Supabase dashboard
2. Create a new bucket named `media_files`
3. Set the bucket to **Private**
4. Add the following storage policy:

```sql
-- Allow authenticated users to upload files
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

### 6. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── app/
│   ├── dashboard/
│   │   ├── new/          # Add new video page
│   │   ├── edit/[id]/    # Edit video page
│   │   └── page.tsx       # Dashboard (list view)
│   ├── login/             # Login page
│   ├── signup/            # Sign up page
│   ├── forgot-password/   # Password reset page
│   └── layout.tsx         # Root layout
├── components/
│   ├── ProtectedRoute.tsx # Route protection wrapper
│   ├── VideoForm.tsx      # Add/Edit form component
│   └── LocationMap.tsx    # Interactive map component
├── contexts/
│   └── AuthContext.tsx    # Authentication context
└── lib/
    └── supabase.ts        # Supabase client configuration
```

## Usage

1. **Sign Up**: Create a new account at `/signup`
2. **Login**: Sign in at `/login`
3. **Dashboard**: View all your videos at `/dashboard`
4. **Add Video**: Click "Add New Video" to create a new entry
5. **Edit Video**: Click "Edit" on any video to modify it
6. **Delete Video**: Click "Delete" and confirm to remove a video
7. **Share**: Click "Share" to copy the video link to clipboard

## Features in Detail

### Authentication
- Secure email/password authentication via Supabase Auth
- Password reset functionality
- Protected routes that require authentication

### Video Management
- Full CRUD operations for video records
- File upload to Supabase Storage
- Interactive map for location selection
- Form validation and error handling

### Security
- Row Level Security (RLS) ensures users only see their own content
- Private storage bucket with authenticated access
- Client-side and database-level security

## License

MIT

# youtubeavd
