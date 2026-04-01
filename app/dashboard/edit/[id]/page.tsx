'use client'

import { useParams } from 'next/navigation'
import ProtectedRoute from '@/components/ProtectedRoute'
import VideoForm from '@/components/VideoForm'

export default function EditVideoPage() {
  const params = useParams()
  const id = params.id as string
  
  return (
    <ProtectedRoute>
      <VideoForm videoId={id} />
    </ProtectedRoute>
  )
}

