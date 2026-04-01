# Complete System Setup Summary

## 🎯 System Overview

This application now features:
- **Registration without password** (username + email only)
- **Admin approval system** (admins approve and set passwords)
- **Shared videos system** (admins share videos with users for limited time)
- **Role-based access** (admin vs user)
- **Auto-expiring shared videos**

## 📋 Setup Steps (Run in Order)

### Step 1: Database Setup

Run these SQL files in Supabase SQL Editor **in this exact order**:

1. **`SUPABASE_COMPLETE_SETUP.sql`** (if not already run)
   - Creates user_profiles and content tables
   - Sets up RLS policies
   - Creates triggers and functions

2. **`SUPABASE_PENDING_REGISTRATIONS.sql`**
   - Creates user_registrations table
   - Enables pending registration system

3. **`SUPABASE_SHARED_VIDEOS_SYSTEM.sql`**
   - Adds role column to user_profiles
   - Creates shared_videos table
   - Sets up sharing policies

4. **`SUPABASE_USER_EMAILS_FUNCTION.sql`**
   - Creates function to get user emails for admin panel

5. **`SUPABASE_USERNAME_LOGIN_FUNCTION.sql`** (optional, for username login)
   - Enables login with username

6. **`SUPABASE_SET_FIRST_USER_AS_ADMIN.sql`**
   - Set your account as admin (replace email with your email)

### Step 2: Set Up Admin Account

After creating your account, run this SQL (replace with your email):

```sql
UPDATE public.user_profiles
SET role = 'admin'
WHERE id IN (
  SELECT id FROM auth.users WHERE email = 'your-email@example.com'
);
```

### Step 3: Email Configuration (Optional but Recommended)

See `EMAIL_SETUP_GUIDE.md` for setting up automatic password emails.

## 🔐 User Roles

### Admin (`role = 'admin'`)
- ✅ Can see all videos
- ✅ Can share videos with users
- ✅ Can approve/reject registrations
- ✅ Can access admin panel
- ✅ Can manage all content

### User (`role = 'user'`)
- ✅ Can see their own videos (if they create any)
- ✅ Can see videos shared with them (until expiration)
- ❌ Cannot see all videos
- ❌ Cannot share videos
- ❌ Cannot access admin panel

## 📹 Shared Videos Explained

### What are Shared Videos?

**Shared videos** are videos that an admin explicitly shares with specific users for a limited time.

### How Sharing Works:

1. **Admin clicks "Share"** on any video
2. **Modal opens** showing:
   - List of all approved users (users with role = 'user')
   - Duration options (15 min, 30 min, 1 hour, 1 day, or custom)
3. **Admin selects users** (e.g., 2 users) and **duration** (e.g., 30 minutes)
4. **After submit**:
   - Selected users can now see the video
   - Video appears in their dashboard
   - After 30 minutes, video automatically disappears
   - Expired shares are cleaned up automatically

### Example Flow:

```
Admin shares "Video A" with:
- User 1 for 30 minutes
- User 2 for 30 minutes

Result:
- User 1 sees "Video A" for 30 minutes
- User 2 sees "Video A" for 30 minutes
- After 30 minutes, video disappears from both users
- Video is only visible to admin after expiration
```

## 🔄 Complete User Flow

### 1. User Registration
```
User → Signs up (username + email) 
    → Registration pending
    → No login access yet
```

### 2. Admin Approval
```
Admin → Views registrations in /admin
     → Clicks "Approve"
     → Sets password (e.g., "temp123")
     → Account created with role = 'user'
     → Password displayed (copy to send manually OR email sent automatically)
```

### 3. User Login
```
User → Receives password (email or manual)
    → Logs in with email + password
    → Sees dashboard
    → Can only see shared videos (if any)
```

### 4. Admin Shares Video
```
Admin → Clicks "Share" on video
     → Selects 2 users, 30 minutes
     → Submits
     → Selected users can now see video
```

### 5. Video Expiration
```
After 30 minutes:
- Video disappears from users' view
- Only admin can still see it
- Shared record remains in database (for history)
```

## 📁 Files Created/Updated

### New Files:
1. `SUPABASE_PENDING_REGISTRATIONS.sql` - Registration system
2. `SUPABASE_SHARED_VIDEOS_SYSTEM.sql` - Video sharing system
3. `SUPABASE_USER_EMAILS_FUNCTION.sql` - Get user emails function
4. `SUPABASE_SET_FIRST_USER_AS_ADMIN.sql` - Set admin helper
5. `components/ShareVideoModal.tsx` - Share video modal component
6. `app/admin/page.tsx` - Admin panel
7. `EMAIL_SETUP_GUIDE.md` - Email configuration guide
8. `SHARED_VIDEOS_SYSTEM_GUIDE.md` - Complete sharing system guide

### Updated Files:
1. `lib/api.ts` - Added registration, sharing, and user APIs
2. `app/signup/page.tsx` - Removed password, added registration flow
3. `app/dashboard/page.tsx` - Added Share modal, role-based access
4. `contexts/AuthContext.tsx` - Updated for Supabase
5. `lib/supabase.ts` - Updated env variables

## ✅ Verification Checklist

After setup, verify:

- [ ] Can register with username + email (no password)
- [ ] Registration appears in admin panel
- [ ] Admin can approve and set password
- [ ] Approved user receives credentials (email or manual)
- [ ] User can login with email + password
- [ ] Regular user only sees shared videos (not all videos)
- [ ] Admin can see all videos
- [ ] Admin can share video with selected users
- [ ] Shared users can see video for specified duration
- [ ] Video disappears after expiration
- [ ] Admin panel link only shows for admins

## 🚀 Quick Start Testing

1. **Register a test user:**
   - Go to `/signup`
   - Enter username and email
   - Submit

2. **Approve as admin:**
   - Go to `/admin`
   - Click "Approve" on registration
   - Set password: `test123`
   - Copy credentials

3. **Login as user:**
   - Go to `/login`
   - Use email + password
   - Should see empty dashboard (no videos)

4. **Share video as admin:**
   - Go to `/dashboard`
   - Click "Share" on any video
   - Select user, set 30 minutes
   - Submit

5. **Verify sharing:**
   - Login as regular user
   - Should see shared video
   - Wait 30 minutes (or manually expire)
   - Video should disappear

## 📝 Notes

- **Email Setup**: See `EMAIL_SETUP_GUIDE.md` to automate password emails
- **Admin Access**: Make sure to set your account as admin using SQL
- **Expired Shares**: RLS automatically filters expired shares, but cleanup function helps maintain database
- **Security**: All operations are protected by RLS policies

---

**System is complete and ready to use!** 🎉

