# Email Setup Guide for Password Sending

## Overview

When an admin approves a user registration, the system needs to send the password to the user's email automatically.

## Option 1: Supabase Email Templates (Recommended)

### Setup Steps:

1. **Go to Supabase Dashboard** → **Authentication** → **Email Templates**

2. **Customize Welcome Email** or create a new template:
   - Template Type: "Welcome"
   - Subject: `Your Account Has Been Approved`
   - Body:
   ```
   Hello {{ .Username }},

   Your account has been approved by an administrator.

   Your login credentials:
   Email: {{ .Email }}
   Password: {{ .Password }}

   Please login at: {{ .SiteURL }}/login

   Note: For security reasons, please change your password after first login.
   ```

3. **Update the approval function** to trigger email:
   - Supabase automatically sends welcome email when user signs up
   - You can customize the template with password via metadata

### Update Code:

Modify `lib/api.ts` in the `approval` function to use email metadata:

```typescript
await supabase.auth.signUp({
  email: registration.email,
  password: password,
  options: {
    data: {
      username: registration.username,
      temporary_password: password, // This can be included in email
    },
    emailRedirectTo: `${window.location.origin}/login`,
  },
})
```

## Option 2: Supabase Edge Function (More Control)

### Create Edge Function:

1. **Create new Edge Function** in Supabase:
   ```bash
   supabase functions new send-approval-email
   ```

2. **Function Code** (`supabase/functions/send-approval-email/index.ts`):
   ```typescript
   import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
   import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

   serve(async (req) => {
     const { email, username, password } = await req.json()
     
     // Use Resend, SendGrid, or other email service
     // Example with Resend:
     const resend = new Resend(Deno.env.get('RESEND_API_KEY'))
     
     await resend.emails.send({
       from: 'noreply@yourapp.com',
       to: email,
       subject: 'Your Account Has Been Approved',
       html: `
         <h2>Welcome ${username}!</h2>
         <p>Your account has been approved.</p>
         <p><strong>Email:</strong> ${email}</p>
         <p><strong>Password:</strong> ${password}</p>
         <p><a href="${Deno.env.get('SITE_URL')}/login">Login here</a></p>
       `
     })
     
     return new Response(JSON.stringify({ success: true }), {
       headers: { 'Content-Type': 'application/json' }
     })
   })
   ```

3. **Call from approval function**:
   ```typescript
   await supabase.functions.invoke('send-approval-email', {
     body: { email: registration.email, username: registration.username, password }
   })
   ```

## Option 3: External Email Service (Resend, SendGrid, etc.)

### Using Resend:

1. **Install Resend**:
   ```bash
   npm install resend
   ```

2. **Create API Route** (`app/api/send-email/route.ts`):
   ```typescript
   import { Resend } from 'resend'
   
   const resend = new Resend(process.env.RESEND_API_KEY)
   
   export async function POST(request: Request) {
     const { email, username, password } = await request.json()
     
     await resend.emails.send({
       from: 'onboarding@resend.dev',
       to: email,
       subject: 'Your Account Has Been Approved',
       html: `<p>Username: ${username}<br>Password: ${password}</p>`
     })
     
     return Response.json({ success: true })
   }
   ```

3. **Call from approval function**:
   ```typescript
   await fetch('/api/send-email', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ email, username, password })
   })
   ```

## Quick Setup (Simplest)

For now, the password is logged to console. To implement email:

1. Add environment variable for email service API key
2. Update the approval function in `lib/api.ts` to send email
3. Use one of the options above

## Security Note

⚠️ **Important**: Never log passwords in production! Always use secure email delivery.

## Testing

After setup, test by:
1. Admin approves a user
2. Check user's email inbox
3. Verify password is included
4. User can login with received credentials

