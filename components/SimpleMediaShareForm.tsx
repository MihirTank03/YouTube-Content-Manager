'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import { quickMediaApi } from '@/lib/api'

export default function SimpleMediaShareForm() {
  const router = useRouter()
  const { user } = useAuth()

  const [title, setTitle] = useState('')
  const [type, setType] = useState<'video' | 'audio'>('video')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <p className="text-gray-200 text-sm">
          Only admins can upload shared media.
        </p>
      </div>
    )
  }

  const uploadFile = async (
    file: File,
    mediaType: 'video' | 'audio',
    onProgress?: (percent: number) => void
  ): Promise<{ filename: string; type: string; size: number }> => {
    const apiUrl = '/api/upload'

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', apiUrl)

      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
      xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name))

      xhr.upload.onprogress = (event) => {
        if (!onProgress || !event.lengthComputable) return
        const percent = Math.round((event.loaded / event.total) * 100)
        onProgress(Math.min(Math.max(percent, 0), 100))
      }

      xhr.onload = () => {
        try {
          if (xhr.status < 200 || xhr.status >= 300) {
            let message = 'Upload failed'
            try {
              const parsed = JSON.parse(xhr.responseText || '{}')
              if (parsed.message) message = parsed.message
            } catch {
              // ignore JSON parse error
            }
            reject(new Error(message))
            return
          }

          const data = JSON.parse(xhr.responseText || '{}')
          if (!data.success) {
            reject(new Error(data.message || `Failed to upload ${mediaType} file`))
            return
          }

          if (onProgress) onProgress(100)
          resolve({
            filename: data.filename,
            type: data.type || mediaType,
            size: data.size || 0
          })
        } catch (err: any) {
          reject(new Error(err?.message || `Failed to upload ${mediaType} file`))
        }
      }

      xhr.onerror = () => reject(new Error(`Failed to upload ${mediaType} file`))

      xhr.send(file) // Send RAW file instead of FormData
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      toast.error('Please choose a media file')
      return
    }
    if (!title.trim()) {
      toast.error('Please enter a name for this media')
      return
    }

    try {
      setUploading(true)
      setUploadProgress(0)

      // Step 1: Upload file to Hostinger API
      console.log('Uploading file to API...')
      const uploadResult = await uploadFile(file, type, setUploadProgress)
      console.log('Upload successful:', uploadResult)

      // Step 2: Save metadata to Supabase database (quick_media table)
      const payload: any = {
        media_name: title.trim(),
        videopresent: type === 'video' ? 'yes' : 'no',
        audiopresent: type === 'audio' ? 'yes' : 'no',
      }

      if (type === 'video') {
        payload.video_file_name = uploadResult.filename
      } else {
        payload.audio_file_name = uploadResult.filename
      }

      console.log('Saving to database with payload:', payload)
      const savedMedia = await quickMediaApi.create(payload)
      console.log('Database save successful:', savedMedia)

      toast.success('Media uploaded and saved successfully! You can now share it from the dashboard.')
      router.push('/dashboard')
    } catch (error: any) {
      console.error('Upload/Save error:', error)
      const errorMessage = error?.message || 'Failed to upload media'
      toast.error(errorMessage)
      setUploading(false)
      setUploadProgress(0)
    }
  }

  return (
    <div className="min-h-screen gradient-bg py-8 sm:px-6 lg:px-8">
      <div className="max-w-xl mx-auto px-4">
        <div className="mb-8">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-white via-purple-200 to-indigo-200 bg-clip-text text-transparent mb-2">
            Quick Media Upload
          </h2>
          <p className="text-gray-400 text-sm">
            Upload a single video or audio file with a name. It will appear on the dashboard,
            where you can share it with users. Playback uses a protected player to discourage downloads.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 glass-effect rounded-3xl shadow-2xl p-8 border border-white/10">
          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              Media Name *
            </label>
            <input
              type="text"
              className="w-full px-4 py-3.5 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500"
              placeholder="Enter name for this video or audio"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-300 mb-2">
              Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { value: 'video', label: 'Video' },
                { value: 'audio', label: 'Audio' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value as 'video' | 'audio')}
                  className={`px-3 py-2 rounded-xl text-sm font-semibold border transition-all ${type === opt.value
                    ? 'border-purple-400 bg-purple-500/20 text-purple-200'
                    : 'border-white/20 bg-white/5 text-gray-300 hover:border-purple-400/50 hover:text-white'
                    }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="simple_media_file" className="block text-sm font-bold text-gray-300 mb-2">
              {type === 'video' ? 'Video File *' : 'Audio File *'}
            </label>
            <input
              type="file"
              id="simple_media_file"
              accept={type === 'video' ? 'video/*' : 'audio/*'}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) setFile(f)
              }}
              className="w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-purple-500/30 file:text-white hover:file:bg-purple-500/50 cursor-pointer bg-transparent"
            />
            {file && (
              <button
                type="button"
                onClick={() => {
                  setFile(null)
                  const input = document.getElementById('simple_media_file') as HTMLInputElement
                  if (input) input.value = ''
                }}
                className="mt-2 px-4 py-2 text-red-400 hover:text-red-300 transition-colors text-sm"
              >
                Remove selected file
              </button>
            )}

            {(uploading || uploadProgress > 0) && (
              <div className="mt-2">
                <div className="w-full bg-gray-800/60 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 transition-all duration-150"
                    style={{ width: `${uploadProgress || 5}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-blue-300">
                  Uploading... {uploadProgress}%
                </p>
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-4 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="px-6 py-3 border border-white/20 rounded-xl text-sm font-bold text-gray-300 glass-effect hover:bg-white/10 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-8 py-3 gradient-primary text-white font-bold rounded-xl shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none glow-effect"
            >
              {uploading ? 'Uploading...' : 'Upload & Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}


