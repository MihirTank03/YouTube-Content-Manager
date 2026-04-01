'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { contentApi, Content } from '@/lib/api'
import toast from 'react-hot-toast'
import { useAuth } from '@/contexts/AuthContext'
import dynamic from 'next/dynamic'

const LocationMap = dynamic(() => import('./LocationMap'), {
  ssr: false,
})

interface VideoFormProps {
  videoId?: string
}

export default function VideoForm({ videoId }: VideoFormProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [uploadingVideo, setUploadingVideo] = useState(false)
  const [uploadingAudio, setUploadingAudio] = useState(false)
  const [videoUploadProgress, setVideoUploadProgress] = useState(0)
  const [audioUploadProgress, setAudioUploadProgress] = useState(0)
  const [uploadingCsv, setUploadingCsv] = useState(false)
  const [csvUploadProgress, setCsvUploadProgress] = useState(0)
  const [csvFailedRows, setCsvFailedRows] = useState<{ row: number; reason: string }[]>([])
  const [csvDuplicateLinks, setCsvDuplicateLinks] = useState<{ row: number; link: string }[]>([])
  const [showCsvSummary, setShowCsvSummary] = useState(false)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [uploadedVideoFileName, setUploadedVideoFileName] = useState<string | null>(null)
  const [uploadedAudioFileName, setUploadedAudioFileName] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    video_name: '',
    video_link: '',
    speaker_name: '',
    exp_sharing_person: '',
    video_date: '',
    visibility: 'private' as 'private' | 'unlisted' | 'public',
    guruhari_present: 'no' as 'yes' | 'no',
    guruhari_goshi: 'no' as 'yes' | 'no',
    goshi_location: '',
    place_location: '',
    place_location_lat: null as number | null,
    place_location_lng: null as number | null,
  })
  useEffect(() => {
    // Only admins and sub_admins can create or edit videos
    if (user && user.role !== 'admin' && user.role !== 'sub_admin') {
      toast.error('Only admins and sub admins can add or edit videos')
      router.push('/dashboard')
      return
    }

    if (videoId) {
      fetchVideo()
    }
  }, [videoId, user, router])

  const fetchVideo = async () => {
    try {
      const data = await contentApi.getById(parseInt(videoId!))

      if (data) {
        setFormData({
          video_name: data.video_name || '',
          video_link: data.video_link || '',
          speaker_name: data.speaker_name || '',
          exp_sharing_person: data.exp_sharing_person || '',
          video_date: data.video_date || '',
          visibility: (data.visibility as 'private' | 'unlisted' | 'public') || 'private',
          guruhari_present: (data.guruhari_present as 'yes' | 'no') || 'no',
          guruhari_goshi: (data.guruhari_goshi as 'yes' | 'no') || 'no',
          goshi_location: data.goshi_location || '',
          place_location: data.place_location || '',
          place_location_lat: null,
          place_location_lng: null,
        })
        setUploadedVideoFileName(data.video_file_name || null)
        setUploadedAudioFileName(data.audio_file_name || null)
      }
    } catch (error: any) {
      toast.error(error.message || 'Error fetching video')
    }
  }

  const uploadFile = async (
    file: File,
    type: 'video' | 'audio',
    onProgress?: (percent: number) => void
  ): Promise<{ filename: string; type: string }> => {
    // Use XHR so we can track upload progress (1-100%)
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()

      xhr.open('POST', '/api/upload')

      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
      xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name))

      xhr.upload.onprogress = (event) => {
        if (!onProgress || !event.lengthComputable) return
        const percent = Math.round((event.loaded / event.total) * 100)
        onProgress(Math.min(Math.max(percent, 0), 100))
      }

      xhr.onload = () => {
        try {
          const status = xhr.status
          if (status < 200 || status >= 300) {
            let message = 'Upload failed'
            try {
              const parsed = JSON.parse(xhr.responseText || '{}')
              if (parsed.message) message = parsed.message
            } catch {
              // ignore parse error
            }
            reject(new Error(message))
            return
          }

          const data = JSON.parse(xhr.responseText || '{}')
          if (!data.success) {
            reject(new Error(data.message || `Failed to upload ${type} file`))
            return
          }

          // Ensure we end at 100%
          if (onProgress) onProgress(100)
          resolve({ filename: data.filename, type: data.type })
        } catch (err: any) {
          reject(new Error(err?.message || `Failed to upload ${type} file`))
        }
      }

      xhr.onerror = () => {
        reject(new Error(`Failed to upload ${type} file`))
      }

      xhr.send(file)
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()

    // Prevent multiple submissions
    if (loading || uploadingVideo || uploadingAudio) {
      return
    }

    // Validate required fields
    if (!formData.video_name.trim()) {
      toast.error('Video name is required')
      return
    }

    setLoading(true)

    try {
      // Business logic: If guruhari_present is "no", guruhari_goshi must be "no"
      if (formData.guruhari_present === 'no') {
        formData.guruhari_goshi = 'no'
      }

      let videoFileName = uploadedVideoFileName
      let audioFileName = uploadedAudioFileName
      let videopresent: 'yes' | 'no' = uploadedVideoFileName ? 'yes' : 'no'
      let audiopresent: 'yes' | 'no' = uploadedAudioFileName ? 'yes' : 'no'

      // Upload video file if selected
      if (videoFile) {
        setUploadingVideo(true)
        setVideoUploadProgress(0)
        try {
          const uploadResult = await uploadFile(videoFile, 'video', (p) => setVideoUploadProgress(p))
          videoFileName = uploadResult.filename
          videopresent = 'yes'
          setUploadedVideoFileName(videoFileName)
          toast.success('Video file uploaded successfully!')
        } catch (error: any) {
          toast.error(error.message || 'Failed to upload video file')
          setLoading(false)
          setUploadingVideo(false)
          return
        } finally {
          setUploadingVideo(false)
          setVideoUploadProgress(0)
        }
      }

      // Upload audio file if selected
      if (audioFile) {
        setUploadingAudio(true)
        setAudioUploadProgress(0)
        try {
          const uploadResult = await uploadFile(audioFile, 'audio', (p) => setAudioUploadProgress(p))
          audioFileName = uploadResult.filename
          audiopresent = 'yes'
          setUploadedAudioFileName(audioFileName)
          toast.success('Audio file uploaded successfully!')
        } catch (error: any) {
          toast.error(error.message || 'Failed to upload audio file')
          setLoading(false)
          setUploadingAudio(false)
          return
        } finally {
          setUploadingAudio(false)
          setAudioUploadProgress(0)
        }
      }

      const contentData = {
        video_name: formData.video_name,
        video_link: formData.video_link,
        speaker_name: formData.speaker_name || undefined,
        exp_sharing_person: formData.exp_sharing_person || undefined,
        video_date: formData.video_date || undefined,
        visibility: formData.visibility,
        guruhari_present: formData.guruhari_present,
        guruhari_goshi: formData.guruhari_goshi,
        goshi_location: formData.goshi_location || undefined,
        place_location: formData.place_location || undefined,
        videopresent,
        audiopresent,
        video_file_name: videoFileName || undefined,
        audio_file_name: audioFileName || undefined,
      }

      if (videoId) {
        // Update existing content
        await contentApi.update({
          id: parseInt(videoId),
          ...contentData,
        })
        toast.success('Video updated successfully!')
      } else {
        // Create new content
        await contentApi.create(contentData)
        toast.success('Video created successfully!')
      }

      // Reset form state
      setVideoFile(null)
      setAudioFile(null)
      setUploadedVideoFileName(null)
      setUploadedAudioFileName(null)

      // Small delay before navigation to ensure state is updated
      setTimeout(() => {
        router.push('/dashboard')
      }, 500)
    } catch (error: any) {
      console.error('Error saving video:', error)
      const errorMessage = error?.message || error?.toString() || 'Error saving video'
      toast.error(errorMessage)
    } finally {
      // Always reset loading states
      setLoading(false)
      setUploadingVideo(false)
      setUploadingAudio(false)
      setVideoUploadProgress(0)
      setAudioUploadProgress(0)
    }
  }

  const handleCsvUpload = async () => {
    if (!csvFile) {
      toast.error('Please select a CSV file first')
      return
    }

    setUploadingCsv(true)
    setCsvUploadProgress(0)
    setCsvFailedRows([])
    setCsvDuplicateLinks([])
    try {
      const text = await csvFile.text()
      const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0)

      if (lines.length < 2) {
        toast.error('CSV file is empty or missing data rows')
        return
      }

      const headerLine = lines[0]
      const headers = headerLine.split(',').map((h) => h.trim().toLowerCase())

      const requiredHeaders = ['video_name', 'video_link']
      const missing = requiredHeaders.filter((h) => !headers.includes(h))
      if (missing.length > 0) {
        toast.error(`CSV missing required columns: ${missing.join(', ')}`)
        return
      }

      const normalize = (val: string) => val.replace(/^"+|"+$/g, '').trim()
      const getValue = (rowParts: string[], name: string) => {
        const idx = headers.indexOf(name)
        if (idx === -1) return ''
        return normalize(rowParts[idx] || '')
      }

      let createdCount = 0
      const failedRows: { row: number; reason: string }[] = []
      const duplicateLinks: { row: number; link: string }[] = []
      const seenLinks = new Set<string>()

      const totalRows = lines.length - 1

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i]
        if (!line.trim()) continue

        const parts = line.split(',')

        const video_name = getValue(parts, 'video_name')
        const video_link = getValue(parts, 'video_link')
        if (!video_name || !video_link) {
          failedRows.push({ row: i + 1, reason: 'Missing video_name or video_link' })
          continue
        }

        // Skip duplicate links within this CSV upload
        if (seenLinks.has(video_link)) {
          duplicateLinks.push({ row: i + 1, link: video_link })
          continue
        }
        seenLinks.add(video_link)

        const speaker_name = getValue(parts, 'speaker_name')
        const rawDate = getValue(parts, 'video_date')
        const video_date = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : undefined
        const exp_sharing_person = getValue(parts, 'exp_sharing_person')
        const visibilityRaw = (getValue(parts, 'visibility') || '').toLowerCase()
        const visibility: 'private' | 'unlisted' | 'public' =
          visibilityRaw === 'unlisted' || visibilityRaw === 'public' ? (visibilityRaw as any) : 'private'
        const guruhari_present = (getValue(parts, 'guruhari_present') || 'no').toLowerCase() === 'yes' ? 'yes' : 'no'
        const guruhari_goshi = (getValue(parts, 'guruhari_goshi') || 'no').toLowerCase() === 'yes' ? 'yes' : 'no'
        const goshi_location = getValue(parts, 'goshi_location')
        const place_location = getValue(parts, 'place_location')

        try {
          await contentApi.create({
            video_name,
            video_link,
            speaker_name: speaker_name || undefined,
            video_date: video_date || undefined,
            exp_sharing_person: exp_sharing_person || undefined,
            visibility,
            guruhari_present,
            guruhari_goshi,
            goshi_location: goshi_location || undefined,
            place_location: place_location || undefined,
          })
          createdCount++
        } catch (error: any) {
          console.error(`Error creating content from CSV row ${i + 1}:`, error)
          failedRows.push({ row: i + 1, reason: error.message || 'Unknown error' })
        }

        const progress = Math.round((i / totalRows) * 100)
        setCsvUploadProgress(Math.min(Math.max(progress, 1), 100))
      }

      if (createdCount > 0) {
        toast.success(`Successfully created ${createdCount} videos from CSV`)
      }

      setCsvFailedRows(failedRows)
      setCsvDuplicateLinks(duplicateLinks)

      if (duplicateLinks.length > 0) {
        toast.error(`Skipped ${duplicateLinks.length} duplicate link(s)`)
      }

      if (failedRows.length > 0) {
        toast.error(`Failed ${failedRows.length} row(s). See summary popup.`)
      }

      if (createdCount > 0 || duplicateLinks.length > 0 || failedRows.length > 0) {
        setShowCsvSummary(true)
      }
    } catch (error: any) {
      console.error('CSV upload error:', error)
      toast.error(error.message || 'Failed to process CSV file')
    } finally {
      setUploadingCsv(false)
    }
  }

  return (
    <>
      <div className="min-h-screen gradient-bg py-8 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto px-4">
          <div className="mb-8">
            <h2 className="text-4xl font-bold bg-gradient-to-r from-white via-purple-200 to-indigo-200 bg-clip-text text-transparent mb-2">
              {videoId ? 'Edit Video' : 'Add New Video'}
            </h2>
            <p className="text-gray-400 text-sm">Fill in the details below to {videoId ? 'update' : 'create'} your video entry</p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-6 glass-effect rounded-3xl shadow-2xl p-8 border border-white/10"
            noValidate
          >
            <div>
              <label htmlFor="video_name" className="block text-sm font-bold text-gray-300 mb-2">
                Video Name *
              </label>
              <input
                type="text"
                id="video_name"
                required
                className="w-full px-4 py-3.5 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500"
                placeholder="Enter video name"
                value={formData.video_name}
                onChange={(e) => setFormData({ ...formData, video_name: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="video_link" className="block text-sm font-bold text-gray-300 mb-2">
                Video Link (URL) *
              </label>
              <input
                type="url"
                id="video_link"
                required
                className="w-full px-4 py-3.5 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500"
                placeholder="Enter video URL (e.g., https://youtube.com/watch?v=... or https://...)"
                value={formData.video_link}
                onChange={(e) => setFormData({ ...formData, video_link: e.target.value })}
              />
              <p className="mt-2 text-xs text-gray-400">
                Paste the URL to your video (YouTube, Vimeo, etc.)
              </p>
            </div>

            <div>
              <label htmlFor="speaker_name" className="block text-sm font-bold text-gray-300 mb-2">
                Speaker Name
              </label>
              <input
                type="text"
                id="speaker_name"
                className="w-full px-4 py-3.5 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500"
                placeholder="Speaker name"
                value={formData.speaker_name}
                onChange={(e) => setFormData({ ...formData, speaker_name: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="exp_sharing_person" className="block text-sm font-bold text-gray-300 mb-2">
                Exp. Sharing Person
              </label>
              <input
                type="text"
                id="exp_sharing_person"
                className="w-full px-4 py-3.5 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500"
                placeholder="Enter expected sharing person name"
                value={formData.exp_sharing_person}
                onChange={(e) => setFormData({ ...formData, exp_sharing_person: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="video_date" className="block text-sm font-bold text-gray-300 mb-2">
                Video Date
              </label>
              <input
                type="date"
                id="video_date"
                className="w-full px-4 py-3.5 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white"
                value={formData.video_date}
                onChange={(e) => setFormData({ ...formData, video_date: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-300 mb-2">
                Visibility
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { value: 'private', label: 'Private' },
                  { value: 'unlisted', label: 'Unlisted' },
                  { value: 'public', label: 'Public' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormData({ ...formData, visibility: opt.value as 'private' | 'unlisted' | 'public' })}
                    className={`px-3 py-2 rounded-xl text-sm font-semibold border transition-all ${formData.visibility === opt.value
                      ? 'border-purple-400 bg-purple-500/20 text-purple-200'
                      : 'border-white/20 bg-white/5 text-gray-300 hover:border-purple-400/50 hover:text-white'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center p-5 rounded-xl glass-effect border border-white/20">
                <label className="flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.guruhari_present === 'yes'}
                    onChange={(e) => {
                      const newValue = e.target.checked ? 'yes' : 'no'
                      setFormData({
                        ...formData,
                        guruhari_present: newValue,
                        // If guruhari_present is "no", guruhari_goshi must be "no"
                        guruhari_goshi: newValue === 'no' ? 'no' : formData.guruhari_goshi
                      })
                    }}
                    className="h-5 w-5 rounded border-white/30 bg-transparent text-indigo-500 focus:ring-indigo-500 cursor-pointer accent-indigo-500"
                  />
                  <span className="ml-3 font-bold text-gray-300">Guruhari Present</span>
                </label>
              </div>

              {formData.guruhari_present === 'yes' && (
                <>
                  <div className="flex items-center p-5 rounded-xl glass-effect border border-white/20">
                    <label className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.guruhari_goshi === 'yes'}
                        onChange={(e) => setFormData({ ...formData, guruhari_goshi: e.target.checked ? 'yes' : 'no' })}
                        className="h-5 w-5 rounded border-white/30 bg-transparent text-indigo-500 focus:ring-indigo-500 cursor-pointer accent-indigo-500"
                      />
                      <span className="ml-3 font-bold text-gray-300">Guruhari Goshi</span>
                    </label>
                  </div>

                  {formData.guruhari_goshi === 'yes' && (
                    <div>
                      <label htmlFor="goshi_location" className="block text-sm font-bold text-gray-300 mb-2">
                        Goshi Location
                      </label>
                      <input
                        type="text"
                        id="goshi_location"
                        className="w-full px-4 py-3.5 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500"
                        placeholder="Enter goshi location"
                        value={formData.goshi_location}
                        onChange={(e) => setFormData({ ...formData, goshi_location: e.target.value })}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            <div>
              <label htmlFor="place_location" className="block text-sm font-bold text-gray-300 mb-2">
                Place Location
              </label>
              <input
                type="text"
                id="place_location"
                className="w-full px-4 py-3.5 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500 mb-3"
                placeholder="Enter place location or use map below"
                value={formData.place_location}
                onChange={(e) => setFormData({ ...formData, place_location: e.target.value })}
              />
              <div className="border border-white/20 rounded-xl overflow-hidden shadow-lg">
                <LocationMap
                  latitude={formData.place_location_lat}
                  longitude={formData.place_location_lng}
                  onLocationChange={(lat, lng, address) => {
                    setFormData({
                      ...formData,
                      place_location_lat: lat,
                      place_location_lng: lng,
                      place_location: address || formData.place_location
                    })
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-gray-400">
                Search for an address or click on the map to set the place location
              </p>
            </div>

            {/* File Upload Section */}
            <div className="space-y-4 pt-6 border-t border-white/10">
              <h3 className="text-lg font-bold text-gray-300 mb-4">Upload Media Files</h3>

              {/* Video File Upload */}
              <div>
                <label htmlFor="video_file" className="block text-sm font-bold text-gray-300 mb-2">
                  Video File
                </label>
                <input
                  type="file"
                  id="video_file"
                  accept="video/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      setVideoFile(file)
                      setUploadedVideoFileName(null) // Clear previous upload
                    }
                  }}
                  className="w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-purple-500/30 file:text-white hover:file:bg-purple-500/50 cursor-pointer bg-transparent"
                />
                {videoFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setVideoFile(null)
                      const input = document.getElementById('video_file') as HTMLInputElement
                      if (input) input.value = ''
                    }}
                    className="mt-2 px-4 py-2 text-red-400 hover:text-red-300 transition-colors text-sm"
                  >
                    Remove selected video
                  </button>
                )}
                {(uploadingVideo || videoUploadProgress > 0) && (
                  <div className="mt-2">
                    <div className="w-full bg-gray-800/60 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-2 rounded-full bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 transition-all duration-150"
                        style={{ width: `${videoUploadProgress || 5}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-blue-300">
                      Uploading video... {videoUploadProgress}%
                    </p>
                  </div>
                )}
                {uploadedVideoFileName && !videoFile && (
                  <p className="mt-2 text-sm text-green-400">✓ Video file: {uploadedVideoFileName}</p>
                )}
              </div>

              {/* Audio File Upload */}
              <div>
                <label htmlFor="audio_file" className="block text-sm font-bold text-gray-300 mb-2">
                  Audio File
                </label>
                <input
                  type="file"
                  id="audio_file"
                  accept="audio/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      setAudioFile(file)
                      setUploadedAudioFileName(null) // Clear previous upload
                    }
                  }}
                  className="w-full text-sm text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-purple-500/30 file:text-white hover:file:bg-purple-500/50 cursor-pointer bg-transparent"
                />
                {audioFile && (
                  <button
                    type="button"
                    onClick={() => {
                      setAudioFile(null)
                      const input = document.getElementById('audio_file') as HTMLInputElement
                      if (input) input.value = ''
                    }}
                    className="mt-2 px-4 py-2 text-red-400 hover:text-red-300 transition-colors text-sm"
                  >
                    Remove selected audio
                  </button>
                )}
                {(uploadingAudio || audioUploadProgress > 0) && (
                  <div className="mt-2">
                    <div className="w-full bg-gray-800/60 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-2 rounded-full bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 transition-all duration-150"
                        style={{ width: `${audioUploadProgress || 5}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-blue-300">
                      Uploading audio... {audioUploadProgress}%
                    </p>
                  </div>
                )}
                {uploadedAudioFileName && !audioFile && (
                  <p className="mt-2 text-sm text-green-400">✓ Audio file: {uploadedAudioFileName}</p>
                )}
              </div>
            </div>

            {/* Bulk Upload via CSV */}
            {!videoId && (
              <div className="space-y-4 pt-6 border-t border-white/10">
                <h3 className="text-lg font-bold text-gray-300 mb-2">Bulk Upload via CSV</h3>
                <p className="text-xs text-gray-400 mb-2">
                  Upload a CSV file to create multiple videos at once. At minimum, each row must include
                  <span className="font-semibold text-gray-200"> video_name</span> and
                  <span className="font-semibold text-gray-200"> video_link</span>. Optional columns:
                  speaker_name, video_date (YYYY-MM-DD), exp_sharing_person, guruhari_present (yes/no),
                  guruhari_goshi (yes/no), goshi_location, place_location, visibility (private/unlisted/public).
                </p>
                <div className="flex items-center space-x-4">
                  <input
                    type="file"
                    id="csv_file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        setCsvFile(file)
                      }
                    }}
                    className="hidden"
                  />
                  <label
                    htmlFor="csv_file"
                    className="flex-1 px-4 py-3 rounded-xl glass-effect border border-white/20 hover:border-purple-500/50 transition-all cursor-pointer text-center text-gray-300 hover:text-white"
                  >
                    {csvFile ? csvFile.name : 'Choose CSV File'}
                  </label>
                  {csvFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setCsvFile(null)
                        const input = document.getElementById('csv_file') as HTMLInputElement
                        if (input) input.value = ''
                      }}
                      className="px-4 py-2 text-red-400 hover:text-red-300 transition-colors"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleCsvUpload}
                  disabled={uploadingCsv || !csvFile}
                  className="px-6 py-3 gradient-primary text-white font-bold rounded-xl shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none glow-effect"
                >
                  {uploadingCsv ? 'Processing CSV...' : 'Upload CSV & Create Videos'}
                </button>

                {(uploadingCsv || csvUploadProgress > 0) && (
                  <div className="mt-2">
                    <div className="w-full bg-gray-800/60 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-2 rounded-full bg-gradient-to-r from-green-400 via-blue-400 to-purple-400 transition-all duration-150"
                        style={{ width: `${csvUploadProgress || 5}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-green-300">
                      Processing CSV... {csvUploadProgress}%
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end space-x-4 pt-6 border-t border-white/10">
              <button
                type="button"
                onClick={() => router.push('/dashboard')}
                className="px-6 py-3 border border-white/20 rounded-xl text-sm font-bold text-gray-300 glass-effect hover:bg-white/10 transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading || uploadingVideo || uploadingAudio}
                className="px-8 py-3 gradient-primary text-white font-bold rounded-xl shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none glow-effect"
              >
                {loading || uploadingVideo || uploadingAudio ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {uploadingVideo ? 'Uploading Video...' : uploadingAudio ? 'Uploading Audio...' : videoId ? 'Updating...' : 'Creating...'}
                  </span>
                ) : videoId ? (
                  'Update Video'
                ) : (
                  'Create Video'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* CSV upload summary popup */}
      {showCsvSummary && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-effect rounded-3xl shadow-2xl max-w-2xl w-full p-6 border border-white/10">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-xl font-bold text-white">CSV Upload Summary</h3>
              <button
                onClick={() => setShowCsvSummary(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
              {csvDuplicateLinks.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-amber-300 mb-1">
                    Duplicate links (skipped)
                  </h4>
                  <ul className="text-xs text-gray-200 space-y-1">
                    {csvDuplicateLinks.map((d) => (
                      <li key={`dup-${d.row}`}>
                        <span className="font-mono text-gray-400">Row {d.row}:</span>{' '}
                        <span className="break-all">{d.link}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {csvFailedRows.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-red-300 mb-1">
                    Failed rows (not uploaded)
                  </h4>
                  <ul className="text-xs text-gray-200 space-y-1">
                    {csvFailedRows.map((f, idx) => (
                      <li key={`fail-${f.row}-${idx}`}>
                        <span className="font-mono text-gray-400">Row {f.row}:</span>{' '}
                        <span className="text-red-200">{f.reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {csvDuplicateLinks.length === 0 && csvFailedRows.length === 0 && (
                <p className="text-sm text-gray-200">All rows were uploaded successfully.</p>
              )}
            </div>

            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setShowCsvSummary(false)}
                className="px-5 py-2 rounded-xl bg-white/10 border border-white/20 text-sm font-semibold text-gray-100 hover:bg-white/20 transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

