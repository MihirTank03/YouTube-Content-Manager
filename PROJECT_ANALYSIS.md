# Project Analysis Summary

## Project Overview

**YouTube Content Manager** - A full-stack web application for managing a library of YouTube video content with user authentication, content CRUD operations, location mapping, and file upload capabilities.

## Current Architecture

### Frontend
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **State Management:** React Context API (AuthContext)
- **Maps:** React-Leaflet
- **Notifications:** React Hot Toast

### Current Backend (PHP)
- REST API endpoints (`/user_api.php`, `/content_api.php`)
- Custom JWT token authentication
- Numeric ID system
- LocalStorage-based session management

### Target Backend (Supabase)
- Supabase Auth (email/password)
- Supabase Database (PostgreSQL)
- Supabase Storage (for media files)
- UUID/BIGSERIAL ID system
- Server-side session management

## Data Models

### User Model
```typescript
{
  id: number,              // → UUID in Supabase
  username: string,        // → user_profiles.username
  email: string,           // → auth.users.email
  created_at: string       // → user_profiles.created_at
}
```

### Content Model
```typescript
{
  id: number,                        // → BIGSERIAL in Supabase
  video_name: string,                // → content.video_name
  video_link: string,                // → content.video_link
  speaker_name: string,              // → content.speaker_name
  video_date: string,                // → content.video_date
  guruhari_present: 'yes' | 'no',    // → content.guruhari_present
  guruhari_goshi: 'yes' | 'no',      // → content.guruhari_goshi
  goshi_location: string,            // → content.goshi_location
  place_location: string,            // → content.place_location
  audiopresent: 'yes' | 'no',        // → content.audiopresent
  videopresent: 'yes' | 'no',        // → content.videopresent
  audio_file_name: string,           // → content.audio_file_name
  video_file_name: string,           // → content.video_file_name
  created_at: string,                // → content.created_at
  updated_at: string                 // → content.updated_at
}
```

## Features Analysis

### ✅ Implemented Features

1. **Authentication**
   - User signup (username, email, password)
   - User login (username, password)
   - Password reset (UI exists, backend not implemented)
   - Session management via localStorage

2. **Content Management**
   - Create new video entries
   - View all user's videos (dashboard)
   - Edit existing videos
   - Delete videos
   - Share videos (public URLs)

3. **Location Features**
   - Interactive map for location selection (Leaflet)
   - Place location tracking
   - Goshi location tracking (conditional)

4. **UI/UX**
   - Modern gradient-based design
   - Responsive layout
   - Loading states
   - Error handling with toast notifications
   - Protected routes

### ⚠️ Partially Implemented

1. **File Upload**
   - Fields exist (`audio_file_name`, `video_file_name`)
   - UI components may exist but upload functionality needs Supabase Storage integration

2. **Password Reset**
   - UI pages exist (`forgot-password`, `reset-password`)
   - Backend not implemented (returns error message)

### 🔄 Business Rules

1. **Guruhari Logic**
   - If `guruhari_present = 'no'`, then `guruhari_goshi` must be `'no'`
   - Enforced in frontend (VideoForm.tsx)
   - **Will be enforced in database via trigger**

2. **Content Ownership**
   - Users can only see/edit their own content
   - **Enforced via RLS policies**

3. **Public Access**
   - Videos can be shared via public URLs (`/video/[id]`)
   - **Allowed via public SELECT policy**

## API Endpoints (Current PHP Backend)

### User API (`/user_api.php`)
- `GET /user_api.php` - Get all users
- `GET /user_api.php?id={id}` - Get user by ID
- `POST /user_api.php` - Create user / Login (with action parameter)
- `PUT /user_api.php` - Update user
- `DELETE /user_api.php?id={id}` - Delete user

### Content API (`/content_api.php`)
- `GET /content_api.php` - Get all content (with optional filters)
- `GET /content_api.php?id={id}` - Get content by ID
- `POST /content_api.php` - Create content
- `PUT /content_api.php` - Update content
- `DELETE /content_api.php?id={id}` - Delete content

### Supabase Equivalents

All these operations will be replaced with:
- Direct Supabase client calls
- Supabase Auth methods
- Supabase Database queries
- Supabase Storage operations

## Database Schema Requirements

### Required Tables

1. **user_profiles**
   - Extends Supabase `auth.users`
   - Stores username
   - Links to auth.users via UUID

2. **content**
   - Stores all video content
   - Links to auth.users via user_id
   - All fields from Content interface
   - Timestamps for created_at and updated_at

### Required Policies

1. **User Profiles**
   - Users can view/update their own profile
   - Users can insert their own profile

2. **Content**
   - Users can CRUD their own content
   - Public can view all content (for shareable links)

3. **Storage**
   - Users can upload their own files
   - Users can view/update/delete their own files

### Required Triggers

1. **Auto-update timestamps** (`updated_at`)
2. **Enforce Guruhari business logic**
3. **Auto-create user profiles** on signup

## Security Considerations

### Current State
- JWT tokens stored in localStorage (vulnerable to XSS)
- No server-side validation of business rules
- Custom authentication (may have security flaws)

### Target State (Supabase)
- Secure session management via HTTP-only cookies (optional)
- Server-side RLS policies enforce access control
- Database triggers enforce business rules
- Supabase Auth handles secure password hashing

## Migration Checklist

### Database Setup
- [x] Create `user_profiles` table
- [x] Create `content` table
- [x] Set up RLS policies
- [x] Create triggers for business logic
- [x] Create storage bucket
- [x] Set up storage policies

### Code Migration
- [ ] Install Supabase client library
- [ ] Replace `lib/api.ts` with Supabase calls
- [ ] Update `AuthContext.tsx` to use Supabase Auth
- [ ] Update all API calls throughout the app
- [ ] Implement file upload with Supabase Storage
- [ ] Implement password reset with Supabase Auth
- [ ] Update ID types from `number` to `UUID`/`bigint`

### Testing
- [ ] Test user registration
- [ ] Test user login
- [ ] Test content CRUD operations
- [ ] Test file uploads
- [ ] Test RLS policies
- [ ] Test business logic triggers
- [ ] Test public video sharing

## File Structure

```
youtubecontent/
├── app/
│   ├── dashboard/
│   │   ├── page.tsx              # Main dashboard (list videos)
│   │   ├── new/page.tsx          # Create new video
│   │   └── edit/[id]/page.tsx    # Edit video
│   ├── video/[id]/page.tsx       # Public video view
│   ├── login/page.tsx            # Login page
│   ├── signup/page.tsx           # Signup page
│   ├── forgot-password/page.tsx  # Password reset request
│   └── reset-password/page.tsx   # Password reset form
├── components/
│   ├── VideoForm.tsx             # Video create/edit form
│   ├── LocationMap.tsx           # Map component
│   └── ProtectedRoute.tsx        # Route protection
├── contexts/
│   └── AuthContext.tsx           # Auth state management
├── lib/
│   └── api.ts                    # API client (needs migration)
└── SUPABASE_COMPLETE_SETUP.sql   # Complete database setup
```

## Key Files Created

1. **SUPABASE_COMPLETE_SETUP.sql**
   - Complete SQL script with all tables, policies, triggers, functions
   - Ready to run in Supabase SQL Editor

2. **SUPABASE_DATABASE_SCHEMA.md**
   - Comprehensive documentation of database schema
   - Explains all tables, policies, functions
   - Includes testing queries and troubleshooting

3. **SUPABASE_QUICK_SETUP.md**
   - Step-by-step setup guide
   - Quick reference for common tasks
   - Troubleshooting tips

4. **PROJECT_ANALYSIS.md** (this file)
   - High-level project overview
   - Migration checklist
   - Architecture analysis

## Next Steps

1. **Run the SQL script** in Supabase Dashboard
2. **Create storage bucket** manually
3. **Update environment variables**
4. **Install Supabase client:** `npm install @supabase/supabase-js`
5. **Migrate API calls** to Supabase
6. **Update authentication** to use Supabase Auth
7. **Test all functionality**
8. **Deploy to production**

---

**Analysis Complete!** ✅

All database structures, policies, and requirements have been documented and SQL scripts created.

