# Sub Admin and Sabha System Setup Guide

## Overview

This guide explains how to set up and use the new `sub_admin` role and sabha management system. Sub admins can only view and manage sabha details (not media/videos).

## Features

- **Sub Admin Role**: A new user role that can only access sabha-related features
- **Sabha Management**: Sub admins can view all sabha details and add new sabha entries
- **Restricted Access**: Sub admins cannot see any media/video content, only sabha details

## Database Setup

### Step 1: Run the SQL Migration

Run the following SQL file in your Supabase SQL Editor:

```sql
-- File: SUPABASE_SUB_ADMIN_SABHA_SYSTEM.sql
```

This will:
1. Update the `user_profiles` table to allow `'sub_admin'` as a valid role
2. Create the `sabha` table with all necessary fields
3. Set up RLS (Row Level Security) policies for sub_admin access
4. Create indexes for better query performance
5. Set up triggers for automatic field updates

### Step 2: Set a User as Sub Admin

To set a user as sub_admin, run this SQL (replace with the user's email):

```sql
UPDATE public.user_profiles
SET role = 'sub_admin'
WHERE id IN (
  SELECT id FROM auth.users WHERE email = 'user-email@example.com'
);
```

## Sabha Table Structure

The `sabha` table contains the following fields:

- `id` (BIGSERIAL) - Primary key
- `sabha_name` (TEXT) - Name of the sabha (required)
- `sabha_date` (DATE) - Date of the sabha (required)
- `sabha_location` (TEXT) - Location of the sabha
- `speaker_name` (TEXT) - Name of the speaker
- `description` (TEXT) - Description of the sabha
- `guruhari_present` (TEXT) - 'yes' or 'no' (default: 'no')
- `guruhari_goshi` (TEXT) - 'yes' or 'no' (default: 'no')
- `goshi_location` (TEXT) - Location where goshi occurred
- `created_by` (UUID) - User who created the sabha
- `created_at` (TIMESTAMPTZ) - Creation timestamp
- `updated_at` (TIMESTAMPTZ) - Last update timestamp

## User Roles and Permissions

### Admin (`role = 'admin'`)
- ✅ Can see all videos/media
- ✅ Can see all sabha details
- ✅ Can share videos with users
- ✅ Can approve/reject registrations
- ✅ Can access admin panel
- ✅ Can manage all content and sabha

### Sub Admin (`role = 'sub_admin'`)
- ✅ Can see all sabha details
- ✅ Can add new sabha
- ✅ Can edit sabha
- ✅ Can delete sabha
- ❌ Cannot see any videos/media
- ❌ Cannot access admin panel
- ❌ Cannot share videos

### User (`role = 'user'`)
- ✅ Can see their own videos (if they create any)
- ✅ Can see videos shared with them (until expiration)
- ❌ Cannot see sabha details
- ❌ Cannot see all videos
- ❌ Cannot share videos

## Application Routes

### Sub Admin Routes

- `/dashboard/sabha` - View all sabha details (sub_admin dashboard)
- `/dashboard/sabha/new` - Add new sabha
- `/dashboard/sabha/edit/[id]` - Edit existing sabha

### Regular Dashboard

- `/dashboard` - Regular users see videos/media, sub_admin users are automatically redirected to `/dashboard/sabha`

## API Functions

### Sabha API (`sabhaApi`)

Located in `lib/api.ts`:

- `getAll()` - Get all sabha (sub_admin and admin only)
- `getById(id)` - Get sabha by ID
- `create(sabhaData)` - Create new sabha (sub_admin and admin only)
- `update(sabhaData)` - Update existing sabha (sub_admin and admin only)
- `delete(id)` - Delete sabha (sub_admin and admin only)

## Usage Examples

### Creating a Sabha (Sub Admin)

1. Log in as a sub_admin user
2. Navigate to `/dashboard/sabha`
3. Click "Add New Sabha"
4. Fill in the form:
   - Sabha Name (required)
   - Sabha Date (required)
   - Sabha Location (optional)
   - Speaker Name (optional)
   - Description (optional)
   - Guruhari Present (yes/no)
   - If Guruhari Present = yes:
     - Guruhari Goshi (yes/no)
     - If Guruhari Goshi = yes:
       - Goshi Location
5. Click "Create Sabha"

### Editing a Sabha

1. Navigate to `/dashboard/sabha`
2. Click "Edit" on any sabha card
3. Modify the fields as needed
4. Click "Update Sabha"

### Deleting a Sabha

1. Navigate to `/dashboard/sabha`
2. Click "Delete" on any sabha card
3. Confirm the deletion

## Security Features

### Row Level Security (RLS)

The system uses Supabase RLS policies to ensure:

1. **Sub admins can only access sabha**:
   - Cannot see content/media tables
   - Cannot see shared_videos
   - Cannot see quick_media

2. **Sub admins can manage sabha**:
   - Can view all sabha entries
   - Can create new sabha entries
   - Can update any sabha entry
   - Can delete any sabha entry

3. **Admins have full access**:
   - Can see all sabha entries
   - Can manage sabha entries
   - Can also see all content/media

## Business Logic

### Guruhari Logic

The system enforces the following business rules:

1. If `guruhari_present = 'no'`, then `guruhari_goshi` is automatically set to `'no'`
2. If `guruhari_goshi = 'no'`, then `goshi_location` is cleared (set to NULL)

This logic is enforced both:
- In the frontend (form validation)
- In the database (via triggers)

## Troubleshooting

### Issue: Sub admin cannot see sabha

**Solution**: 
1. Verify the user's role is set to `'sub_admin'` in the database
2. Check that RLS policies are correctly set up
3. Ensure the SQL migration file was run completely

### Issue: Sub admin can see videos/media

**Solution**: 
1. Check that the content API filters out sub_admin users
2. Verify RLS policies exclude sub_admin from content table
3. Check that the dashboard redirects sub_admin to `/dashboard/sabha`

### Issue: Cannot create sabha

**Solution**:
1. Verify user role is `'sub_admin'` or `'admin'`
2. Check that RLS policies allow INSERT on sabha table
3. Ensure all required fields are filled (sabha_name, sabha_date)

## Testing Checklist

- [ ] Run SQL migration file
- [ ] Set a test user as sub_admin
- [ ] Log in as sub_admin
- [ ] Verify redirect to `/dashboard/sabha` (not `/dashboard`)
- [ ] Verify cannot see videos/media
- [ ] Create a new sabha
- [ ] Edit an existing sabha
- [ ] Delete a sabha
- [ ] Verify search functionality works
- [ ] Test guruhari logic (present → goshi → location)

## Files Created/Modified

### New Files
- `SUPABASE_SUB_ADMIN_SABHA_SYSTEM.sql` - Database migration
- `app/dashboard/sabha/page.tsx` - Sabha dashboard
- `app/dashboard/sabha/new/page.tsx` - Add sabha form
- `app/dashboard/sabha/edit/[id]/page.tsx` - Edit sabha form
- `SUB_ADMIN_SABHA_SETUP.md` - This documentation

### Modified Files
- `lib/api.ts` - Added sabha API and updated role types
- `app/dashboard/page.tsx` - Added sub_admin redirect logic
- `SUPABASE_SHARED_VIDEOS_SYSTEM.sql` - (Referenced, but not modified)

## Next Steps

1. Run the SQL migration file in Supabase
2. Set up test users with sub_admin role
3. Test the sabha management functionality
4. Train sub_admin users on how to use the system

