import ProtectedRoute from '@/components/ProtectedRoute'
import SimpleMediaShareForm from '@/components/SimpleMediaShareForm'

export default function AdminMediaUploadPage() {
  return (
    <ProtectedRoute>
      <SimpleMediaShareForm />
    </ProtectedRoute>
  )
}


