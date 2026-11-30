import FarmDashboard from '@/components/farm-dashboard'

export default function DemoPage() {
  return <FarmDashboard currentUser={{ name: 'Guest farmer', email: 'Demo session · Not saved' }} demoMode />
}
