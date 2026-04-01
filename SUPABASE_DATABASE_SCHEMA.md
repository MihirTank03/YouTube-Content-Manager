# Supabase Database Schema Documentation

## Overview

This document provides a complete reference for the Supabase database schema, policies, and setup for the YouTube Content Manager application.

## Database Tables

### 1. `user_profiles` Table

Extends Supabase `auth.users` with additional profile information.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | UUID | PRIMARY KEY, REFERENCES auth.users(id) | User ID from Supabase Auth |
| `username` | TEXT | UNIQUE, NOT NULL | User's unique username |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Profile creation timestamp |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Last update timestamp |

**Indexes:**
- `idx_user_profiles_username` on `username` (for fast username lookups)

**RLS Policies:**
- ✅ Users can view their own profile
- ✅ Users can update their own profile
- ✅ Users can insert their own profile (backup for manual inserts)

**Auto-creation:**
- Profile is automatically created when a user signs up via Supabase Auth
- Username is extracted from `raw_user_meta_data->>'username'` or defaults to email prefix

---

### 2. `content` Table

Stores all video content entries with metadata.

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | BIGSERIAL | PRIMARY KEY | Auto-incrementing content ID |
| `user_id` | UUID | REFERENCES auth.users(id), NOT NULL | Owner of the content |
| `video_name` | TEXT | NOT NULL | Name/title of the video |
| `video_link` | TEXT | | URL to the video (YouTube, Vimeo, etc.) |
| `speaker_name` | TEXT | | Name of the speaker/presenter |
| `video_date` | DATE | | Date when video was recorded |
| `guruhari_present` | TEXT | CHECK ('yes'/'no'), DEFAULT 'no' | Whether Guruhari is present |
| `guruhari_goshi` | TEXT | CHECK ('yes'/'no'), DEFAULT 'no' | Whether Guruhari Goshi occurred |
| `goshi_location` | TEXT | | Location where Goshi occurred |
| `place_location` | TEXT | | General venue/location of recording |
| `audiopresent` | TEXT | CHECK ('yes'/'no'), DEFAULT 'no' | Whether audio file exists |
| `videopresent` | TEXT | CHECK ('yes'/'no'), DEFAULT 'no' | Whether video file exists |
| `audio_file_name` | TEXT | | Name of uploaded audio file |
| `video_file_name` | TEXT | | Name of uploaded video file |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | Last update timestamp |

**Indexes:**
- `idx_content_user_id` on `user_id` (for user content queries)
- `idx_content_created_at` on `created_at DESC` (for sorting by newest)
- `idx_content_video_date` on `video_date DESC` (for date-based sorting)
- `idx_content_guruhari_present` on `guruhari_present` (for filtering)
- `idx_content_guruhari_goshi` on `guruhari_goshi` (for filtering)

**RLS Policies:**
- ✅ Users can SELECT their own content
- ✅ Public can view any content (for shareable video pages)
- ✅ Users can INSERT their own content
- ✅ Users can UPDATE their own content
- ✅ Users can DELETE their own content

**Business Logic (Trigger):**
- If `guruhari_present = 'no'`, then `guruhari_goshi` is automatically set to `'no'`
- If `guruhari_goshi = 'no'`, then `goshi_location` is cleared (set to NULL)

---

## Database Functions

### 1. `handle_updated_at()`
Automatically updates the `updated_at` timestamp on row updates.

**Triggers:**
- Applied to `user_profiles` table
- Applied to `content` table

### 2. `enforce_guruhari_logic()`
Enforces business logic for Guruhari fields.

**Rules:**
- If `guruhari_present = 'no'`, automatically sets `guruhari_goshi = 'no'`
- Clears `goshi_location` when `guruhari_goshi = 'no'`

**Triggers:**
- Applied to `content` table (BEFORE INSERT OR UPDATE)

### 3. `handle_new_user()`
Automatically creates a user profile when a new user signs up.

**Behavior:**
- Creates profile in `user_profiles` table
- Sets username from `raw_user_meta_data->>'username'` or email prefix

**Triggers:**
- Applied to `auth.users` table (AFTER INSERT)

### 4. `get_user_profile_with_stats(UUID)`
Helper function to get user profile with content statistics.

**Returns:**
- User ID
- Username
- Email
- Created at timestamp
- Total content count

**Permissions:**
- Executable by authenticated users

---

## Database Views

### `content_with_user`
A convenient view that joins content with user profile information.

**Columns:**
- All columns from `content` table
- `username` from `user_profiles`
- `user_email` from `auth.users`

**Permissions:**
- SELECT access for authenticated and anonymous users

---

## Storage Bucket

### `media_files`
Storage bucket for audio and video file uploads.

**Configuration:**
- **Type:** Private (not publicly accessible)
- **File Size Limit:** 50MB (configurable)
- **Allowed MIME Types:** 
  - `video/mp4`, `video/webm`
  - `audio/mpeg`, `audio/wav`, `audio/mp3`

**Storage Policies:**
1. ✅ Authenticated users can upload files
2. ✅ Users can view their own uploaded files (by user_id folder structure)
3. ✅ Users can update their own files
4. ✅ Users can delete their own files
5. ⚠️ Public access (optional, commented out by default)

**Recommended Folder Structure:**
```
media_files/
  {user_id}/
    audio/
      {audio_file_name}
    video/
      {video_file_name}
```

---

## Row Level Security (RLS)

### Overview
RLS is enabled on all tables to ensure users can only access their own data (except for public content viewing).

### User Profiles Policies

| Policy | Operation | Condition |
|--------|-----------|-----------|
| View own profile | SELECT | `auth.uid() = id` |
| Update own profile | UPDATE | `auth.uid() = id` |
| Insert own profile | INSERT | `auth.uid() = id` |

### Content Policies

| Policy | Operation | Condition |
|--------|-----------|-----------|
| View own content | SELECT | `auth.uid() = user_id` |
| View all content (public) | SELECT | `true` (for shareable links) |
| Insert own content | INSERT | `auth.uid() = user_id` |
| Update own content | UPDATE | `auth.uid() = user_id` |
| Delete own content | DELETE | `auth.uid() = user_id` |

### Storage Policies

| Policy | Operation | Condition |
|--------|-----------|-----------|
| Upload media | INSERT | Authenticated user, bucket = 'media_files' |
| View own media | SELECT | Authenticated user, folder matches user_id |
| Update own media | UPDATE | Authenticated user, folder matches user_id |
| Delete own media | DELETE | Authenticated user, folder matches user_id |

---

## Business Rules

### 1. Guruhari Logic
- **Rule:** If `guruhari_present = 'no'`, then `guruhari_goshi` must be `'no'`
- **Enforcement:** Database trigger (`enforce_guruhari_logic`)
- **Side Effect:** `goshi_location` is cleared when `guruhari_goshi = 'no'`

### 2. Content Ownership
- Users can only modify their own content
- Public users can view all content (for shareable video pages)
- Content must be associated with an authenticated user

### 3. Username Uniqueness
- Usernames must be unique across all users
- Username is required for user profiles

---

## Data Flow

### User Registration
1. User signs up via Supabase Auth (email + password)
2. `handle_new_user()` trigger fires
3. Profile created in `user_profiles` table
4. Username extracted from metadata or email prefix

### Content Creation
1. User creates content via frontend
2. `user_id` automatically set from `auth.uid()`
3. `enforce_guruhari_logic()` trigger validates business rules
4. Content saved with timestamps
5. File uploads stored in `media_files/{user_id}/` bucket

### Content Viewing
1. Public users can view all content (shareable links)
2. Authenticated users see their own content in dashboard
3. Content fetched with user profile info via `content_with_user` view

---

## Migration from PHP Backend

### ID Changes
- **Old:** Numeric IDs (`INTEGER`)
- **New:** UUID for users, BIGSERIAL for content

### Authentication
- **Old:** Custom JWT tokens stored in localStorage
- **New:** Supabase Auth with automatic session management

### API Changes
- **Old:** REST API endpoints (`/user_api.php`, `/content_api.php`)
- **New:** Direct Supabase client calls

### Data Mapping

| PHP Backend | Supabase |
|------------|----------|
| `users.id` (INT) | `user_profiles.id` (UUID) |
| `users.username` | `user_profiles.username` |
| `users.email` | `auth.users.email` |
| `content.id` (INT) | `content.id` (BIGSERIAL) |
| `content.*` | `content.*` (same fields) |

---

## Testing Queries

### Check User Profile
```sql
SELECT * FROM public.user_profiles 
WHERE id = auth.uid();
```

### Get User's Content
```sql
SELECT * FROM public.content 
WHERE user_id = auth.uid() 
ORDER BY created_at DESC;
```

### Get Content with User Info
```sql
SELECT * FROM public.content_with_user 
WHERE id = 1;
```

### Check RLS Policies
```sql
SELECT * FROM pg_policies 
WHERE schemaname = 'public';
```

### Test Business Logic
```sql
-- This should automatically set guruhari_goshi to 'no'
INSERT INTO public.content (user_id, video_name, guruhari_present, guruhari_goshi)
VALUES (auth.uid(), 'Test Video', 'no', 'yes');

-- Check result
SELECT guruhari_present, guruhari_goshi FROM public.content WHERE video_name = 'Test Video';
```

---

## Security Considerations

1. **Always use RLS:** Never disable RLS on tables containing user data
2. **Validate inputs:** Client-side validation is not enough; triggers enforce server-side rules
3. **File uploads:** Validate file types and sizes before upload
4. **Public access:** Content is publicly viewable; be careful with sensitive information
5. **Username privacy:** Consider if usernames should be publicly visible

---

## Troubleshooting

### Issue: RLS blocking queries
**Solution:** Ensure user is authenticated and policies allow the operation

### Issue: Trigger not firing
**Solution:** Check trigger exists: `SELECT * FROM information_schema.triggers WHERE event_object_table = 'content';`

### Issue: Storage upload fails
**Solution:** 
1. Verify bucket exists
2. Check storage policies are created
3. Ensure folder structure matches policy expectations

### Issue: Username already exists
**Solution:** Usernames must be unique; check existing usernames before creating profile

---

## Performance Optimization

1. **Indexes:** All foreign keys and frequently queried columns are indexed
2. **Views:** Use `content_with_user` view instead of manual joins
3. **Pagination:** Use `LIMIT` and `OFFSET` for large content lists
4. **Selective queries:** Only select needed columns, not `SELECT *`

---

## Future Enhancements

Potential improvements:
1. Add full-text search on video names and speaker names
2. Add location-based queries (using PostGIS)
3. Add content categories/tags
4. Add favorites/bookmarks functionality
5. Add content sharing permissions (private/public/per-user)
6. Add content versioning/audit trail

