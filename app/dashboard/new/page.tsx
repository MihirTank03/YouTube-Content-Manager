import ProtectedRoute from '@/components/ProtectedRoute'
import VideoForm from '@/components/VideoForm'

export default function NewVideoPage() {
  return (
    <ProtectedRoute>
      <VideoForm />
    </ProtectedRoute>
  )
}

