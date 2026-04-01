# Environment Variables Setup Guide

## Current Configuration

Your `.env.local` file should contain the following Supabase authentication credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://quxofrismsiiktbfvxba.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1eG9mcmlzbXNpaWt0YmZ2eGJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ3MjE0NDUsImV4cCI6MjA4MDI5NzQ0NX0.ZV6W10DCslsS0HdxhGpMpwOjQdxbViUHBLrxYuPf4Us
```

## How to Update Your .env.local File

### Option 1: Manual Edit (Recommended)

1. Open `.env.local` in your project root directory
2. Ensure it contains exactly these two lines (no extra spaces, no quotes):

```env
NEXT_PUBLIC_SUPABASE_URL=https://quxofrismsiiktbfvxba.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1eG9mcmlzbXNpaWt0YmZ2eGJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ3MjE0NDUsImV4cCI6MjA4MDI5NzQ0NX0.ZV6W10DCslsS0HdxhGpMpwOjQdxbViUHBLrxYuPf4Us
```

### Option 2: Using Terminal

Run this command to update the file:

```bash
cat > .env.local << 'EOF'
NEXT_PUBLIC_SUPABASE_URL=https://quxofrismsiiktbfvxba.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF1eG9mcmlzbXNpaWt0YmZ2eGJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ3MjE0NDUsImV4cCI6MjA4MDI5NzQ0NX0.ZV6W10DCslsS0HdxhGpMpwOjQdxbViUHBLrxYuPf4Us
EOF
```

## Environment Variables Explained

### `NEXT_PUBLIC_SUPABASE_URL`
- **Type:** Public environment variable (accessible in browser)
- **Purpose:** Your Supabase project URL
- **Format:** `https://[project-ref].supabase.co`
- **Where to find:** Supabase Dashboard → Project Settings → API → Project URL

### `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Type:** Public environment variable (accessible in browser)
- **Purpose:** Your Supabase anonymous/public API key
- **Format:** JWT token (long string starting with `eyJ...`)
- **Where to find:** Supabase Dashboard → Project Settings → API → anon public key
- **Security:** This is safe to expose in frontend code (RLS policies protect your data)

## Important Notes

1. **No Quotes:** Don't wrap values in quotes (unless the value itself contains spaces)
2. **No Spaces:** No spaces around the `=` sign
3. **No Trailing Slash:** Don't add trailing slash to the URL
4. **Restart Server:** After changing `.env.local`, restart your Next.js dev server:
   ```bash
   npm run dev
   ```

## Verifying Your Setup

After updating `.env.local`, verify it's working:

1. **Check if file exists:**
   ```bash
   cat .env.local
   ```

2. **Test in your code:**
   ```typescript
   console.log('Supabase URL:', process.env.NEXT_PUBLIC_SUPABASE_URL)
   console.log('Supabase Key:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'Set' : 'Missing')
   ```

3. **Test Supabase connection:**
   ```typescript
   import { supabase } from '@/lib/supabase'
   
   // Test connection
   const { data, error } = await supabase.from('content').select('count')
   console.log('Connection:', error ? 'Failed' : 'Success')
   ```

## Getting New Credentials

If you need to change to a different Supabase project:

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Go to **Project Settings** → **API**
4. Copy:
   - **Project URL** → Replace `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → Replace `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Update `.env.local` with new values
6. Restart your development server

## Troubleshooting

### "Missing env.NEXT_PUBLIC_SUPABASE_URL"
- **Solution:** Make sure `.env.local` exists in the project root
- **Solution:** Restart your Next.js dev server after creating/updating the file

### "Invalid API key"
- **Solution:** Verify you copied the full key (it's a long string)
- **Solution:** Check for extra spaces or quotes in `.env.local`

### Changes not taking effect
- **Solution:** Restart your dev server: `npm run dev`
- **Solution:** Clear Next.js cache: `rm -rf .next`

## Current Project Reference

- **Project URL:** `https://quxofrismsiiktbfvxba.supabase.co`
- **Project Ref:** `quxofrismsiiktbfvxba`

---

**Your Supabase authentication is now configured!** ✅

