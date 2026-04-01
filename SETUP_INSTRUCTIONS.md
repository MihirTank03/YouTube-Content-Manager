# Quick Setup Instructions

## 1. Create Environment File

Create a file named `.env.local` in the root directory with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://ypedtrklgaocawmxtfdp.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlwZWR0cmtsZ2FvY2F3bXh0ZmRwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE5MDAyNjUsImV4cCI6MjA3NzQ3NjI2NX0.AW-XsmFQOtiHD35bQalo1DIqPwTyXfgSgDIrzzQ3ggI
```

## 2. Install Dependencies

```bash
npm install
```

## 3. Set Up Supabase Database

Go to your Supabase dashboard SQL Editor and run the SQL from `SUPABASE_SETUP.md` to create:
- The `video_content` table
- Row Level Security (RLS) policies
- The `media_files` storage bucket and policies

## 4. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Next Steps

1. Sign up for a new account
2. Start adding video content!
3. See `README.md` for full documentation

