# Sub Admin System Setup Guide

## Overview

This guide explains how to set up and use the new `sub_admin` role. Sub admins can see **ALL content** and add/edit it, but **cannot share** videos with anyone. The content table is used for both videos and sabha entries.

## Features

- **Sub Admin Role**: A new user role that can see and manage all content
- **Full Content Access**: Sub admins can see ALL content (not just their own)
- **Content Management**: Sub admins can add, edit, and delete any content
- **No Sharing**: Sub admins cannot share videos with other users
- **Direct Database Assignment**: Sub admins are assigned directly from the database
- **Content Table for Sabha**: Sabha entries are stored in the content table (no separate sabha table)

## Database Setup

### Step 1: Run the SQL Migration

Run the following SQL file in your Supabase SQL Editor:

```sql
-- File: SUPABASE_SUB_ADMIN_SYSTEM.sql
```

This will:
1. Update the `user_profiles` table to allow `'sub_admin'` as a valid role
2. Set up RLS (Row Level Security) policies for sub_admin access
3. Allow sub_admin to SELECT, INSERT, UPDATE, DELETE all content
4. Prevent sub_admin from sharing videos
5. Remove sabha table (if it exists) - use content table instead

### Step 2: Set a User as Sub Admin

To set a user as sub_admin directly from the database, run this SQL (replace with the user's email):

```sql
UPDATE public.user_profiles
SET role = 'sub_admin'
WHERE id IN (
  SELECT id FROM auth.users WHERE email = 'user-email@example.com'
);
```

Or set by user ID:

```sql
UPDATE public.user_profiles
SET role = 'sub_admin'
WHERE id = 'user-uuid-here';
```

## User Roles and Permissions

### Admin (`role = 'admin'`)
- ✅ Can see all videos/content
- ✅ Can share videos with users
- ✅ Can approve/reject registrations
- ✅ Can access admin panel
- ✅ Can manage all content

### Sub Admin (`role = 'sub_admin'`)
- ✅ Can see **ALL content** (all videos, all sabha entries)
- ✅ Can add content/videos
- ✅ Can edit **ANY content** (not just their own)
- ✅ Can delete **ANY content** (not just their own)
- ❌ Cannot share videos with anyone
- ❌ Cannot access admin panel

### User (`role = 'user'`)
- ✅ Can see their own videos (if they create any)
- ✅ Can see videos shared with them (until expiration)
- ❌ Cannot see all videos
- ❌ Cannot share videos

## Content Table Usage

The `content` table is used for both:
- **Videos**: Regular video content entries
- **Sabha**: Sabha entries (stored in the same content table)

Both are managed through the same dashboard and forms. Sub admins can see and manage all entries regardless of type.

## Application Routes

### Sub Admin Routes

- `/dashboard` - View ALL content (videos and sabha entries)
- `/dashboard/new` - Add new video/content/sabha
- `/dashboard/edit/[id]` - Edit any content

### Restrictions

- Share button is hidden for sub_admin users
- Sub admins cannot access `/admin` panel
- Sub admins cannot share videos (API blocked)

## API Functions

### Content API (`contentApi`)

- `getAll()` - Sub admins see **ALL content** ✅
- `getById(id)` - Sub admins can get any content ✅
- `create(contentData)` - Sub admins can create content ✅
- `update(contentData)` - Sub admins can update **ANY content** ✅
- `delete(id)` - Sub admins can delete **ANY content** ✅

### Sharing API (`sharedVideoApi`)

- `shareVideo()` - **BLOCKED** for sub_admin ❌
- Sub admins cannot share videos with anyone

## Security Features

### Row Level Security (RLS)

The system uses Supabase RLS policies to ensure:

1. **Sub admins can see ALL content**:
   - Can see content created by anyone
   - Cannot see shared_videos (but doesn't need to - sees all directly)
   - Can see all quick_media

2. **Sub admins can manage ALL content**:
   - Can create new content entries
   - Can update any content entries (not just their own)
   - Can delete any content entries (not just their own)

3. **Sub admins cannot share**:
   - Cannot insert into shared_videos table
   - Share button is hidden in UI

4. **Admins have full access**:
   - Can see all content
   - Can share content
   - Can manage all content

## Usage Examples

### Viewing All Content (Sub Admin)

1. Log in as a sub_admin user
2. Navigate to `/dashboard`
3. See ALL content entries (videos and sabha) from all users
4. No share button visible

### Creating Content (Sub Admin)

1. Navigate to `/dashboard`
2. Click "Add New Video"
3. Fill in the form and submit
4. Content will be created and visible to all admins and sub_admins

### Editing Any Content (Sub Admin)

1. Navigate to `/dashboard`
2. Click "Edit" on ANY content entry
3. Modify the fields as needed
4. Click "Update"
5. Can edit content created by anyone

### Deleting Any Content (Sub Admin)

1. Navigate to `/dashboard`
2. Click "Delete" on ANY content entry
3. Confirm the deletion
4. Can delete content created by anyone

## Troubleshooting

### Issue: Sub admin cannot see all content

**Solution**: 
1. Verify the user's role is set to `'sub_admin'` in the database
2. Check that RLS policies allow SELECT for sub_admin on all content
3. Ensure the SQL migration file was run completely

### Issue: Sub admin can see content but cannot edit

**Solution**: 
1. Check RLS policies - sub_admin should have UPDATE permission on all content
2. Verify the content API allows updates for sub_admin
3. Check database policies are active

### Issue: Sub admin can share videos

**Solution**:
1. Verify RLS policy on `shared_videos` table excludes sub_admin
2. Check that share button is hidden in UI (should be automatic)
3. Verify API throws error when sub_admin tries to share

### Issue: Cannot create content as sub_admin

**Solution**:
1. Verify user role is `'sub_admin'` in database
2. Check RLS policies allow INSERT for sub_admin
3. Ensure `user_id` matches `auth.uid()` when creating

## Testing Checklist

- [ ] Run SQL migration file (`SUPABASE_SUB_ADMIN_SYSTEM.sql`)
- [ ] Set a test user as sub_admin in database
- [ ] Log in as sub_admin
- [ ] Verify can see ALL content (not just own)
- [ ] Verify cannot see share button
- [ ] Create a new video/content
- [ ] Edit content created by another user
- [ ] Delete content created by another user
- [ ] Verify cannot share videos (button hidden, API blocked)
- [ ] Verify cannot access `/admin` panel

## Files Created/Modified

### New Files
- `SUPABASE_SUB_ADMIN_SYSTEM.sql` - Database migration
- `SUB_ADMIN_SETUP.md` - This documentation

### Modified Files
- `lib/api.ts` - Updated to allow sub_admin to see/edit all content, prevent sharing
- `app/dashboard/page.tsx` - Shows all content for sub_admin, hides share button
- `components/VideoForm.tsx` - Allow sub_admin to create/edit videos

### Removed Files
- `app/dashboard/sabha/page.tsx` - Removed (use content table instead)
- `app/dashboard/sabha/new/page.tsx` - Removed
- `app/dashboard/sabha/edit/[id]/page.tsx` - Removed
- Sabha API code from `lib/api.ts` - Removed

## Key Differences from Previous Implementation

1. **No Sabha Table**: Sabha entries are stored in the content table
2. **All Content Access**: Sub admin can see and edit ALL content (not just their own)
3. **No Sharing**: Share functionality completely removed for sub_admin
4. **Direct Database Assignment**: Sub admins are set directly in database, not through UI

## Next Steps

1. Run the SQL migration file in Supabase
2. Set up test users with sub_admin role directly in database
3. Test the content creation and management functionality
4. Verify sharing is blocked for sub_admin users
5. Use content table for both videos and sabha entries
