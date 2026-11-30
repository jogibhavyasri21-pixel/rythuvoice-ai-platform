import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import FarmDashboard from '@/components/farm-dashboard'

export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  return (
    <FarmDashboard
      currentUser={{ name: session.user.name, email: session.user.email }}
    />
  )
}
