// Supabase API Client - Direct Supabase integration
import { supabase } from './supabase'

export interface User {
  id: string // UUID from Supabase
  username: string
  email: string
  role: 'admin' | 'user' | 'sub_admin'
  created_at: string
}

export interface UserRegistration {
  id: number
  username: string
  email: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  updated_at: string
  approved_at: string | null
  approved_by: string | null
}

export interface Content {
  id: number // BIGSERIAL from database
  user_id: string // UUID
  video_name: string
  video_link: string | null
  speaker_name: string | null
  video_date: string | null
  // Optional: person who shared or is expected to share this video
  exp_sharing_person?: string | null
  // Visibility: private / unlisted / public
  visibility?: 'private' | 'unlisted' | 'public' | null
  guruhari_present: 'yes' | 'no'
  guruhari_goshi: 'yes' | 'no'
  goshi_location: string | null
  place_location: string | null
  audiopresent: 'yes' | 'no'
  videopresent: 'yes' | 'no'
  audio_file_name: string | null
  video_file_name: string | null
  created_at: string
  updated_at: string
}

export interface ContentInsert {
  video_name: string
  video_link?: string
  speaker_name?: string
  video_date?: string
  // Optional: person who shared or is expected to share this video
  exp_sharing_person?: string
  // Visibility: private / unlisted / public
  visibility?: 'private' | 'unlisted' | 'public'
  guruhari_present?: 'yes' | 'no'
  guruhari_goshi?: 'yes' | 'no'
  goshi_location?: string
  place_location?: string
  audiopresent?: 'yes' | 'no'
  videopresent?: 'yes' | 'no'
  audio_file_name?: string
  video_file_name?: string
}

export interface ContentUpdate extends Partial<ContentInsert> {
  id?: number
}

export interface SharedVideo {
  id: number
  content_id: number
  user_id: string
  shared_by: string
  expires_at: string
  created_at: string
}

export interface QuickMedia {
  id: number
  user_id: string
  media_name: string
  video_file_name: string | null
  audio_file_name: string | null
  videopresent: 'yes' | 'no'
  audiopresent: 'yes' | 'no'
  created_at: string
  updated_at: string
}

export interface QuickMediaInsert {
  media_name: string
  video_file_name?: string
  audio_file_name?: string
  videopresent?: 'yes' | 'no'
  audiopresent?: 'yes' | 'no'
}

export interface SharedQuickMedia {
  id: number
  quick_media_id: number
  user_id: string
  shared_by: string
  expires_at: string
  created_at: string
}

// Legacy type for backward compatibility
export type VideoContent = Content
export type VideoContentInsert = ContentInsert
export type VideoContentUpdate = ContentUpdate

// Helper function to get user profile from Supabase
async function getUserProfile(userId?: string): Promise<User | null> {
  try {
    // Get current authenticated user if no userId provided
    const { data: { user: authUser }, error: authError } = await supabase.auth.getUser()
    if (authError || !authUser) return null

    const targetUserId = userId || authUser.id

    // Get profile from database
    const { data: profile, error: profileError } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', targetUserId)
      .single()

    if (profileError || !profile) return null

    return {
      id: profile.id,
      username: profile.username,
      email: authUser.email || '',
      role: profile.role || 'user',
      created_at: profile.created_at,
    }
  } catch (error) {
    return null
  }
}

// User API using Supabase
export const userApi = {
  async getAll(): Promise<User[]> {
    // Note: Can only get current user, or requires admin access
    const currentUser = await this.getCurrentUser()
    return currentUser ? [currentUser] : []
  },

  async getById(id: string): Promise<User> {
    const profile = await getUserProfile(id)
    if (!profile) throw new Error('User not found')
    return profile
  },

  async create(userData: { username: string; email: string }): Promise<{ message: string }> {
    // Validate input
    if (!userData.email || !userData.email.includes('@')) {
      throw new Error('Please enter a valid email address')
    }
    if (!userData.username || userData.username.trim().length === 0) {
      throw new Error('Username is required')
    }

    const email = userData.email.trim().toLowerCase()
    const username = userData.username.trim()
    const password = email // Password is same as email

    // Create user account directly (automatic registration)
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          username: username,
        },
        emailRedirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/login`,
      },
    })

    if (authError) {
      if (authError.message.includes('already registered') || authError.message.includes('already exists')) {
        throw new Error('An account with this email already exists.')
      }
      throw new Error(authError.message || 'Failed to create account')
    }

    if (!authData.user) {
      throw new Error('Failed to create account')
    }

    // Wait for profile to be created by trigger
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Update profile username and set role to 'user'
    const { error: profileError } = await supabase
      .from('user_profiles')
      .update({
        username: username,
        role: 'user'
      })
      .eq('id', authData.user.id)

    if (profileError) {
      console.warn('Failed to update profile:', profileError.message)
      // Continue anyway - profile might have been created by trigger
    }

    // Record registration in user_registrations table for admin to see
    const { error: regError } = await supabase
      .from('user_registrations')
      .insert({
        username: username,
        email: email,
        status: 'approved', // Auto-approved
        approved_at: new Date().toISOString(),
      })

    if (regError) {
      // Ignore errors - this is just for tracking
      console.warn('Failed to record registration:', regError.message)
    }

    return {
      message: 'Account created successfully! You can now login with your email as both email and password.',
    }
  },

  async login(username: string, password: string): Promise<{ user: User; token?: string }> {
    // First, try to find user by username to get their email
    let email = username

    // If username doesn't contain @, try to find email from profile
    if (!username.includes('@')) {
      try {
        const { data: emailData, error: emailError } = await supabase
          .rpc('get_email_from_username', { username_input: username })

        if (!emailError && emailData && emailData.length > 0 && emailData[0].email) {
          email = emailData[0].email
        } else {
          // Fallback: try username as email (for backward compatibility)
          email = username
        }
      } catch (error) {
        // If function doesn't exist, fallback to using username as email
        email = username
      }
    }

    // Sign in with Supabase Auth using email
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError) {
      throw new Error(authError.message || 'Invalid email or password')
    }

    if (!authData.user) throw new Error('Login failed')

    // Get user profile
    const profile = await getUserProfile(authData.user.id)
    if (!profile) throw new Error('Failed to load user profile')

    return {
      user: profile,
      token: authData.session?.access_token,
    }
  },

  async update(userData: { id: string; username?: string; email?: string; password?: string }): Promise<User> {
    // Update username in profile if provided
    if (userData.username) {
      const { error: profileError } = await supabase
        .from('user_profiles')
        .update({ username: userData.username })
        .eq('id', userData.id)

      if (profileError) throw new Error(profileError.message)
    }

    // Update email in auth if provided
    if (userData.email) {
      const { error: emailError } = await supabase.auth.updateUser({
        email: userData.email,
      })
      if (emailError) throw new Error(emailError.message)
    }

    // Update password if provided
    if (userData.password) {
      const { error: passwordError } = await supabase.auth.updateUser({
        password: userData.password,
      })
      if (passwordError) throw new Error(passwordError.message)
    }

    const profile = await getUserProfile(userData.id)
    if (!profile) throw new Error('User not found')
    return profile
  },

  async delete(id: string): Promise<void> {
    // Note: User deletion requires admin access (server-side function)
    // Client-side can only sign out
    const { data: { user } } = await supabase.auth.getUser()
    if (user?.id !== id) {
      throw new Error('You can only delete your own account')
    }

    // Sign out
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error(error.message)

    // Note: Actual user deletion should be done via a server function or admin API
  },

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error(error.message)
  },

  getCurrentUser: async (): Promise<User | null> => {
    return await getUserProfile()
  },
}

// Registration API (for admin)
export const registrationApi = {
  async getAll(): Promise<UserRegistration[]> {
    const { data, error } = await supabase
      .from('user_registrations')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data || []
  },

  async getPending(): Promise<UserRegistration[]> {
    const { data, error } = await supabase
      .from('user_registrations')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data || []
  },

  async approve(id: number): Promise<void> {
    // Get and save admin's session FIRST, before any operations
    const { data: { session: adminSession } } = await supabase.auth.getSession()
    if (!adminSession) throw new Error('Admin session not found. Please log in again.')

    // Get current admin user
    const { data: { user: adminUser } } = await supabase.auth.getUser()
    if (!adminUser) throw new Error('Admin must be authenticated')

    // Save admin's session tokens and user ID to restore it later
    const adminAccessToken = adminSession.access_token
    const adminRefreshToken = adminSession.refresh_token
    const adminEmail = adminUser.email
    const adminUserId = adminUser.id // Save admin ID before any operations

    // Helper function to restore admin session
    const restoreAdminSession = async () => {
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
          access_token: adminAccessToken,
          refresh_token: adminRefreshToken,
        })

        if (sessionError) {
          console.error('Failed to restore admin session:', sessionError)
          // Try to refresh the session
          const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession()
          if (refreshError) {
            console.error('Failed to refresh admin session:', refreshError)
            throw new Error('Session restoration failed. Please refresh the page and log in again.')
          }
        }

        // Verify session was restored correctly
        const { data: { user: restoredUser } } = await supabase.auth.getUser()
        if (!restoredUser || restoredUser.id !== adminUserId) {
          console.error('Session restoration verification failed')
          throw new Error('Session restoration failed. Please refresh the page and log in again.')
        }

        // Small delay to ensure session is fully restored
        await new Promise(resolve => setTimeout(resolve, 100))
      } catch (error: any) {
        console.error('Error restoring admin session:', error)
        throw new Error('Session restoration failed. Please refresh the page and log in again.')
      }
    }

    try {
      // Get registration
      const { data: registration, error: regError } = await supabase
        .from('user_registrations')
        .select('*')
        .eq('id', id)
        .single()

      if (regError || !registration) {
        throw new Error('Registration not found')
      }

      if (registration.status !== 'pending') {
        throw new Error('Registration is not pending')
      }

      // Use email as password (as requested)
      const password = registration.email as string
      let newUserId: string | null = null

      // Try to create user in Supabase Auth
      // Note: signUp() will automatically sign in the new user, logging out the admin
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: registration.email.toLowerCase(),
        password: password,
        options: {
          data: {
            username: registration.username,
          },
          emailRedirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/login`,
        },
      })

      if (authError) {
        // Check if error is because user already exists
        if (authError.message.includes('already registered') ||
          authError.message.includes('already exists') ||
          authError.message.includes('User already registered')) {
          // User already exists - mark registration as approved without creating new account
          // Restore session first before continuing
          await restoreAdminSession()
          console.log(`User ${registration.email} already exists. Registration will be marked as approved.`)
          // Continue to update registration status - don't throw error
        } else {
          // Restore session before throwing error
          await restoreAdminSession()
          throw new Error(authError.message || 'Failed to create user account')
        }
      } else if (authData.user) {
        // User was created successfully
        newUserId = authData.user.id

        // Immediately restore admin's session after user creation
        await restoreAdminSession()

        // Wait for profile to be created by trigger
        await new Promise(resolve => setTimeout(resolve, 1000))

        // Update profile username and set role to 'user'
        const { error: profileError } = await supabase
          .from('user_profiles')
          .update({
            username: registration.username,
            role: 'user'
          })
          .eq('id', newUserId)

        if (profileError) {
          console.warn('Failed to update profile:', profileError.message)
          // Continue anyway - profile might have been created by trigger
        }
      } else {
        // No user created and no error - this shouldn't happen
        await restoreAdminSession()
        throw new Error('Failed to create user account - no user returned')
      }

      // If user already existed, restore session now (if not already restored)
      if (!newUserId) {
        await restoreAdminSession()
      }

      // Update registration status (using admin context - restored session)
      // Use saved adminUserId instead of adminUser.id since context may have changed
      const { error: updateError } = await supabase
        .from('user_registrations')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          approved_by: adminUserId,
        })
        .eq('id', id)

      if (updateError) {
        throw new Error(updateError.message || 'Failed to update registration status')
      }

      // Log success
      console.log(`✅ User approved: ${registration.email}`)
      console.log(`📧 Password: ${registration.email} - Send this to user manually or configure email automation`)

    } catch (error: any) {
      // Always restore admin session on error
      await restoreAdminSession()
      throw error
    }
  },

  async reject(id: number): Promise<void> {
    // Get current admin user
    const { data: { user: adminUser } } = await supabase.auth.getUser()
    if (!adminUser) throw new Error('Admin must be authenticated')

    const { error } = await supabase
      .from('user_registrations')
      .update({
        status: 'rejected',
        approved_by: adminUser.id,
      })
      .eq('id', id)

    if (error) throw new Error(error.message || 'Failed to reject registration')
  },
}

// Shared Videos API
export const sharedVideoApi = {
  async shareVideo(contentId: number, userIds: string[], durationMinutes: number): Promise<void> {
    // Get current user (must be admin, NOT sub_admin)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User must be authenticated')

    // Check if user is admin (sub_admin cannot share)
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      throw new Error('Only admins can share videos. Sub admins cannot share content.')
    }

    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + durationMinutes)

    // First, delete any existing shares for these users and content (to avoid conflicts)
    for (const userId of userIds) {
      await supabase
        .from('shared_videos')
        .delete()
        .eq('content_id', contentId)
        .eq('user_id', userId)
    }

    // Then insert new shares
    const shares = userIds.map(userId => ({
      content_id: contentId,
      user_id: userId,
      shared_by: user.id,
      expires_at: expiresAt.toISOString(),
    }))

    const { error } = await supabase
      .from('shared_videos')
      .insert(shares)

    if (error) throw new Error(error.message || 'Failed to share video')
  },

  async getSharedVideos(): Promise<SharedVideo[]> {
    const { data, error } = await supabase
      .from('shared_videos')
      .select('*')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return data || []
  },

  async removeShare(id: number): Promise<void> {
    const { error } = await supabase
      .from('shared_videos')
      .delete()
      .eq('id', id)

    if (error) throw new Error(error.message)
  },
}

// Users API (for admin to get list of approved users)
export const usersApi = {
  async getAll(): Promise<User[]> {
    // Use database function to get users with emails
    try {
      const { data, error } = await supabase.rpc('get_users_with_emails')

      if (error) {
        // Fallback to user_profiles if function doesn't exist
        const { data: profiles, error: profileError } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('role', 'user')
          .order('created_at', { ascending: false })

        if (profileError) throw new Error(profileError.message)

        return profiles.map(profile => ({
          id: profile.id,
          username: profile.username,
          email: '', // Email not available without function
          role: profile.role || 'user',
          created_at: profile.created_at,
        }))
      }

      return data || []
    } catch (error: any) {
      throw new Error(error.message || 'Failed to fetch users')
    }
  },
}

// Content API using Supabase
export const contentApi = {
  async getAll(filters?: { guruhari_present?: 'yes' | 'no'; guruhari_goshi?: 'yes' | 'no' }): Promise<Content[]> {
    // Get current user to check role
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User must be authenticated')

    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const isAdmin = profile?.role === 'admin'
    const isSubAdmin = profile?.role === 'sub_admin'

    // Admins and Sub admins can see all content
    if (isAdmin || isSubAdmin) {
      let adminQuery = supabase
        .from('content')
        .select('*')
        .order('created_at', { ascending: false })

      if (filters?.guruhari_present) {
        adminQuery = adminQuery.eq('guruhari_present', filters.guruhari_present)
      }

      if (filters?.guruhari_goshi) {
        adminQuery = adminQuery.eq('guruhari_goshi', filters.guruhari_goshi)
      }

      const { data, error } = await adminQuery
      if (error) throw new Error(error.message)
      return data || []
    }

    // Non-admin users should ONLY see videos explicitly shared with them.
    // We join content with shared_videos where:
    // - shared_videos.user_id = current user
    // - shared_videos.expires_at > now()
    const nowIso = new Date().toISOString()

    let query = supabase
      .from('content')
      .select('*, shared_videos!inner(user_id, expires_at)')
      .eq('shared_videos.user_id', user.id)
      .gt('shared_videos.expires_at', nowIso)
      .order('created_at', { ascending: false })

    if (filters?.guruhari_present) {
      query = query.eq('guruhari_present', filters.guruhari_present)
    }

    if (filters?.guruhari_goshi) {
      query = query.eq('guruhari_goshi', filters.guruhari_goshi)
    }

    const { data, error } = await query

    if (error) throw new Error(error.message)
    // Strip shared_videos nested field and return plain Content[]
    return (data || []).map((row: any) => {
      const { shared_videos, ...content } = row
      return content as Content
    })
  },

  async getById(id: number): Promise<Content> {
    const { data, error } = await supabase
      .from('content')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw new Error(error.message || 'Content not found')
    if (!data) throw new Error('Content not found')
    return data
  },

  async create(contentData: ContentInsert): Promise<Content> {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User must be authenticated')

    // Check if user is admin or sub_admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const isAdmin = profile?.role === 'admin'
    const isSubAdmin = profile?.role === 'sub_admin'

    // Only admin and sub_admin can create content
    if (!isAdmin && !isSubAdmin) {
      throw new Error('Only admins and sub admins can create content')
    }

    const { data, error } = await supabase
      .from('content')
      .insert({
        ...contentData,
        user_id: user.id,
        guruhari_present: contentData.guruhari_present || 'no',
        guruhari_goshi: contentData.guruhari_goshi || 'no',
        audiopresent: contentData.audiopresent || 'no',
        videopresent: contentData.videopresent || 'no',
      })
      .select()
      .single()

    if (error) throw new Error(error.message || 'Failed to create content')
    if (!data) throw new Error('Failed to create content')
    return data
  },

  async update(contentData: ContentUpdate): Promise<Content> {
    if (!contentData.id) throw new Error('Content ID is required for update')

    const { id, ...updateData } = contentData

    // Get current user to check if admin or sub_admin
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User must be authenticated')

    // Check if user is admin or sub_admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const isAdmin = profile?.role === 'admin'
    const isSubAdmin = profile?.role === 'sub_admin'

    // Sub admin can update any content (no restriction)

    // Perform the update and get the updated row
    const { data, error } = await supabase
      .from('content')
      .update(updateData)
      .eq('id', id)
      .select()
      .maybeSingle()

    if (error) {
      // Provide more detailed error message
      if (error.code === 'PGRST116' || error.message.includes('permission') || error.message.includes('policy')) {
        throw new Error('Permission denied. Please ensure policies are set up correctly in the database.')
      }
      throw new Error(error.message || 'Failed to update content')
    }

    if (!data) {
      if (isAdmin) {
        throw new Error('Content not found. If you are an admin, please run SUPABASE_ADMIN_CONTENT_POLICIES.sql in your Supabase SQL Editor.')
      }
      throw new Error('Content not found or you do not have permission to update it')
    }

    return data
  },

  async delete(id: number): Promise<void> {
    // Sub admin can delete any content (RLS handles permissions)
    const { error } = await supabase
      .from('content')
      .delete()
      .eq('id', id)

    if (error) throw new Error(error.message || 'Failed to delete content')
  },
}

export interface GeneratedLink {
  id: number
  token: string
  content_id: number
  created_by: string
  device_id: string | null
  expires_at: string
  created_at: string
}

export const generatedLinkApi = {
  async createLink(id: number, durationMinutes: number, type: 'content' | 'quick_media' = 'content'): Promise<string> {
    // Get current user (must be admin/sub_admin)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User must be authenticated')

    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + durationMinutes)

    const insertData: any = {
      created_by: user.id,
      expires_at: expiresAt.toISOString(),
    }

    if (type === 'content') {
      insertData.content_id = id
    } else {
      insertData.quick_media_id = id
    }

    const { data, error } = await supabase
      .from('generated_links')
      .insert(insertData)
      .select('token')
      .single()

    if (error) throw new Error(error.message || 'Failed to generate link')

    // Return the full URL (assuming client-side construction, but API returns token)
    return data.token
  },

  async validateAndLockLink(token: string, deviceId: string): Promise<{
    isValid: boolean;
    error?: string;
    contentId?: number;
    quickMediaId?: number;
    videoLink?: string;
    videoName?: string;
    videoFileName?: string;
    audioFileName?: string;
    videopresent?: string;
    audiopresent?: string;
    speakerName?: string;
    videoDate?: string;
    guruhariPresent?: string;
    guruhariGoshi?: string;
    goshiLocation?: string;
    placeLocation?: string;
    createdAt?: string;
  }> {
    const { data, error } = await supabase
      .rpc('validate_and_lock_link', {
        token_input: token,
        device_id_input: deviceId
      })

    if (error) {
      console.error('Validation error:', error)
      return { isValid: false, error: 'Failed to validate link' }
    }

    if (!data || data.length === 0) {
      return { isValid: false, error: 'Invalid link' }
    }

    const result = data[0]

    if (!result.is_valid) {
      return { isValid: false, error: result.error_message }
    }

    return {
      isValid: true,
      contentId: result.content_id,
      quickMediaId: result.quick_media_id,
      videoLink: result.video_link,
      videoName: result.video_name,
      videoFileName: result.video_file_name,
      audioFileName: result.audio_file_name,
      videopresent: result.videopresent,
      audiopresent: result.audiopresent,
      speakerName: result.speaker_name,
      videoDate: result.video_date,
      guruhariPresent: result.guruhari_present,
      guruhariGoshi: result.guruhari_goshi,
      goshiLocation: result.goshi_location,
      placeLocation: result.place_location,
      createdAt: result.created_at
    }
  }
}

export const quickMediaApi = {
  async getAll(): Promise<QuickMedia[]> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User must be authenticated')

    // Check if user is admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const isAdmin = profile?.role === 'admin'
    const isSubAdmin = profile?.role === 'sub_admin'

    let query = supabase
      .from('quick_media')
      .select('*')
      .order('created_at', { ascending: false })

    // Sub admins can see all quick media (like admin)
    if (!isAdmin && !isSubAdmin) {
      // Regular users: only show own media or shared media
      // Get shared quick media IDs for this user
      const { data: sharedMedia } = await supabase
        .from('shared_quick_media')
        .select('quick_media_id')
        .eq('user_id', user.id)
        .gt('expires_at', new Date().toISOString())

      const sharedIds = sharedMedia?.map(s => s.quick_media_id) || []

      // Show own media OR shared media
      if (sharedIds.length > 0) {
        query = query.or(`user_id.eq.${user.id},id.in.(${sharedIds.join(',')})`)
      } else {
        query = query.eq('user_id', user.id)
      }
    }

    const { data, error } = await query

    if (error) throw new Error(error.message || 'Failed to fetch quick media')
    return (data || []) as QuickMedia[]
  },

  async create(mediaData: QuickMediaInsert): Promise<QuickMedia> {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User must be authenticated')

    // Check if user is admin or sub_admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const isAdmin = profile?.role === 'admin'
    const isSubAdmin = profile?.role === 'sub_admin'

    if (!isAdmin && !isSubAdmin) {
      throw new Error('Only admins and sub admins can create quick media')
    }

    const { data, error } = await supabase
      .from('quick_media')
      .insert({
        ...mediaData,
        user_id: user.id,
        videopresent: mediaData.videopresent || 'no',
        audiopresent: mediaData.audiopresent || 'no',
      })
      .select()
      .single()

    if (error) {
      console.error('Quick media insert error:', error)
      throw new Error(error.message || 'Failed to create quick media')
    }
    if (!data) throw new Error('Failed to create quick media')
    return data as QuickMedia
  },

  async delete(id: number): Promise<void> {
    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User must be authenticated')

    // Check if user is admin or sub_admin
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    const isAdmin = profile?.role === 'admin'
    const isSubAdmin = profile?.role === 'sub_admin'

    if (!isAdmin && !isSubAdmin) {
      throw new Error('Only admins and sub admins can delete quick media')
    }

    // Sub admin can delete any quick media (RLS handles permissions)

    const { error } = await supabase
      .from('quick_media')
      .delete()
      .eq('id', id)

    if (error) throw new Error(error.message || 'Failed to delete quick media')
  },
}

// Shared Quick Media API
export const sharedQuickMediaApi = {
  async shareQuickMedia(quickMediaId: number, userIds: string[], durationMinutes: number): Promise<void> {
    // Get current user (must be admin)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('User must be authenticated')

    // Check if user is admin (sub_admin cannot share)
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'admin') {
      throw new Error('Only admins can share quick media. Sub admins cannot share content.')
    }

    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + durationMinutes)

    // First, delete any existing shares for these users and quick media (to avoid conflicts)
    for (const userId of userIds) {
      await supabase
        .from('shared_quick_media')
        .delete()
        .eq('quick_media_id', quickMediaId)
        .eq('user_id', userId)
    }

    // Then insert new shares
    const shares = userIds.map(userId => ({
      quick_media_id: quickMediaId,
      user_id: userId,
      shared_by: user.id,
      expires_at: expiresAt.toISOString(),
    }))

    const { error } = await supabase
      .from('shared_quick_media')
      .insert(shares)

    if (error) throw new Error(error.message || 'Failed to share quick media')
  },

  async getSharedQuickMedia(): Promise<SharedQuickMedia[]> {
    const { data, error } = await supabase
      .from('shared_quick_media')
      .select('*')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })

    if (error) throw new Error(error.message)
    return (data || []) as SharedQuickMedia[]
  },

  async removeShare(id: number): Promise<void> {
    const { error } = await supabase
      .from('shared_quick_media')
      .delete()
      .eq('id', id)

    if (error) throw new Error(error.message)
  },
}

