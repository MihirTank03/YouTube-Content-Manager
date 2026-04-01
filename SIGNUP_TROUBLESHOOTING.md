# Signup Troubleshooting Guide

## 400 Error on Signup

If you're getting a `400` error from Supabase signup endpoint, here are the common causes and solutions:

### 1. Email Confirmation Required

**Problem:** Supabase is configured to require email confirmation before users can login.

**Solution:** 
- **Option A (Recommended for development):** Disable email confirmation
  1. Go to Supabase Dashboard → Authentication → Settings
  2. Find "Email Auth" section
  3. **Uncheck** "Enable email confirmations"
  4. Save changes

- **Option B:** Keep email confirmation enabled
  - Users will receive a confirmation email
  - They need to click the link before they can login
  - The signup will succeed, but they can't login until confirmed

### 2. Password Requirements

**Problem:** Password doesn't meet Supabase's requirements.

**Solution:**
- Minimum 6 characters (we already enforce this)
- Avoid common passwords
- Use a mix of letters and numbers

### 3. Email Already Exists

**Problem:** An account with this email already exists.

**Solution:**
- Try logging in instead
- Or use a different email address

### 4. Invalid Email Format

**Problem:** Email address is not in a valid format.

**Solution:**
- Ensure email contains `@` and a valid domain
- Examples: `user@example.com`, `test@gmail.com`

### 5. Supabase Project Issues

**Problem:** Supabase project might be paused or misconfigured.

**Solution:**
1. Check Supabase Dashboard → Settings → General
2. Ensure project is **Active** (not paused)
3. Check API keys are correct in `.env.local`

### 6. CORS or Network Issues

**Problem:** Network request is being blocked.

**Solution:**
- Check browser console for CORS errors
- Verify Supabase URL in `.env.local` is correct
- Ensure no ad blockers or security software is blocking requests

## Quick Fix for Development

For quick development without email confirmation:

1. **Disable Email Confirmation:**
   - Supabase Dashboard → Authentication → Settings
   - Disable "Enable email confirmations"
   - Save

2. **Test Signup:**
   - Try creating a new account
   - Should work immediately after this change

## Testing the Signup

After fixing the issue, test with:
- Valid email: `test@example.com`
- Password: `test123` (minimum 6 characters)
- Username: `testuser`

## Error Messages

The improved error handling now shows:
- ✅ "An account with this email already exists" - Email already in use
- ✅ "Password must be at least 6 characters" - Password too short
- ✅ "Please enter a valid email address" - Invalid email format
- ✅ "Username is required" - Empty username

## Still Having Issues?

1. Check Supabase Dashboard → Logs for detailed error messages
2. Check browser console for full error details
3. Verify `.env.local` has correct Supabase credentials
4. Ensure database tables and triggers are set up (from `SUPABASE_COMPLETE_SETUP.sql`)

