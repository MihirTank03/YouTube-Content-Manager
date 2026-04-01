# Shared Videos System - Complete Guide

## Overview

The shared videos system allows admins to share specific videos with selected users for a limited time. After the time expires, the video is automatically removed from those users' view.

## Features

1. **Admin-only sharing**: Only admins can share videos
2. **Time-limited access**: Videos are shared for a specific duration (minutes/hours/days)
3. **Automatic expiration**: Videos automatically become inaccessible after the time limit
4. **User role-based access**: Regular users can only see videos shared with them or their own videos

## Database Setup

### Required SQL Files

Run these SQL files in Supabase SQL Editor (in order):

1. **`SUPABASE_PENDING_REGISTRATIONS.sql`** - Creates registration system
2. **`SUPABASE_SHARED_VIDEOS_SYSTEM.sql`** - Creates shared videos tables and policies
3. **`SUPABASE_USER_EMAILS_FUNCTION.sql`** - Creates function to get user emails for admin

### Key Tables

- `user_profiles` - Now includes `role` column ('admin' or 'user')
- `shared_videos` - Stores video sharing relationships with expiration times
- `user_registrations` - Pending registration requests

## How It Works

### 1. User Registration Flow

1. User visits `/signup` and enters **username + email** (no password)
2. Registration request is created with status "pending"
3. Admin views requests in `/admin` panel
4. Admin approves and sets password
5. User account is created with role = "user"
6. Password is sent to user's email (see EMAIL_SETUP_GUIDE.md)

### 2. Video Sharing Flow (Admin)

1. Admin views videos in `/dashboard`
2. Admin clicks **"Share"** button on any video
3. Modal opens showing:
   - List of all approved users (role = 'user')
   - Duration selector (15 min, 30 min, 1 hour, 1 day, or custom)
4. Admin selects users and duration
5. Clicks "Share Video"
6. Selected users can now see the video for the specified duration
7. After expiration, video is automatically hidden from those users

### 3. User View (Regular Users)

- Users can only see:
  - Videos they created themselves
  - Videos shared with them (that haven't expired)
- Users **cannot** see:
  - Videos created by other users (unless shared)
  - Videos that have expired
  - All videos (admin-only view)

### 4. Admin View

- Admins can see:
  - All videos (created by anyone)
  - All users in admin panel
  - Share videos with any user
  - Approve/reject registrations

## Setting Up Admin Role

To make the first user an admin, run this SQL in Supabase:

```sql
-- Update your user to admin (replace 'your-email@example.com' with your email)
UPDATE public.user_profiles
SET role = 'admin'
WHERE id IN (
  SELECT id FROM auth.users WHERE email = 'your-email@example.com'
);
```

Or set role during profile creation if you're the first user.

## Automatic Cleanup

The system includes a function `cleanup_expired_shared_videos()` that removes expired shares. You can:

1. **Run manually**:
   ```sql
   SELECT public.cleanup_expired_shared_videos();
   ```

2. **Set up cron job** (Supabase Cron):
   - Go to Database → Cron Jobs
   - Create job to run daily/hourly:
   ```sql
   SELECT cron.schedule(
     'cleanup-expired-shares',
     '0 * * * *', -- Every hour
     $$SELECT public.cleanup_expired_shared_videos();$$
   );
   ```

3. **Or let RLS handle it**: The RLS policies already filter out expired shares, so cleanup is optional but recommended for database maintenance.

## API Functions

### `sharedVideoApi.shareVideo(contentId, userIds[], durationMinutes)`
- Admin only
- Shares video with selected users
- Sets expiration time

### `sharedVideoApi.getSharedVideos()`
- Get all active shared videos (not expired)

### `usersApi.getAll()`
- Admin only
- Get list of all approved users (role = 'user')
- Includes emails via database function

## Testing Checklist

- [ ] Run all SQL setup files
- [ ] Set first user as admin
- [ ] Test user registration (username + email only)
- [ ] Test admin approval (set password)
- [ ] Test share video (select users + duration)
- [ ] Verify shared users can see video
- [ ] Wait for expiration or manually expire
- [ ] Verify video disappears after expiration
- [ ] Test regular users can only see shared videos, not all videos

## UI Components

1. **ShareVideoModal** - Modal for selecting users and duration
2. **Dashboard** - Shows videos (filtered by role)
3. **Admin Panel** - View and approve registrations

## Permissions

### Regular Users (role = 'user')
- ✅ View their own videos
- ✅ View shared videos (not expired)
- ❌ View all videos
- ❌ Share videos
- ❌ Access admin panel

### Admins (role = 'admin')
- ✅ View all videos
- ✅ Share videos with users
- ✅ Access admin panel
- ✅ Approve/reject registrations
- ✅ Manage all content

---

**System is ready!** Run the SQL files and test the sharing functionality.

