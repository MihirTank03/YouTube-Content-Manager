import { redirect } from 'next/navigation'

export default function Home() {
  // Always send users to the login page first.
  // After successful login, LoginPage will redirect to /dashboard.
  redirect('/login')
}

