'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { contentApi, Content } from '@/lib/api'
import toast from 'react-hot-toast'
import Link from 'next/link'

export default function PublicVideoPage() {
  const params = useParams()
  const videoId = params.id as string
  const [video, setVideo] = useState<Content | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (videoId) {
      fetchVideo()
    }
  }, [videoId])

  const fetchVideo = async () => {
    try {
      const data = await contentApi.getById(parseInt(videoId))
      setVideo(data)
    } catch (error: any) {
      toast.error(error.message || 'Video not found')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen gradient-bg">
        <div className="gradient-primary rounded-full p-4 glow-effect">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-white border-t-transparent"></div>
        </div>
      </div>
    )
  }

  if (!video) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center py-12 px-4">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-4">Video Not Found</h1>
          <p className="text-gray-400 mb-8">The video you're looking for doesn't exist.</p>
          <Link
            href="/login"
            className="inline-block gradient-primary text-white font-bold py-3 px-6 rounded-xl shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all glow-effect"
          >
            Go to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <nav className="glass-effect border-b border-white/10 sticky top-0 z-50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-4">
              <div className="gradient-primary rounded-2xl p-3 shadow-lg glow-effect">
                <svg className="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Content Manager
                </h1>
                <p className="text-xs text-gray-400">Video Details</p>
              </div>
            </div>
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 text-indigo-300 hover:from-indigo-500/30 hover:to-purple-500/30 transition-all font-medium text-sm"
            >
              Login
            </Link>
          </div>
        </div>
      </nav>

      {/* Video Content */}
      <div className="max-w-4xl mx-auto py-8 sm:px-6 lg:px-8">
        <div className="px-4 sm:px-0">
          <div className="glass-effect rounded-3xl shadow-2xl p-8 border border-white/10">
            {/* Video Header */}
            <div className="mb-6">
              <h2 className="text-3xl font-bold bg-gradient-to-r from-white via-gray-100 to-gray-300 bg-clip-text text-transparent mb-4">
                {video.video_name}
              </h2>
              
              {/* Badges */}
              <div className="flex flex-wrap gap-2 mb-4">
                {video.videopresent === 'yes' && (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    🎥 Video
                  </span>
                )}
                {video.audiopresent === 'yes' && (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    🎵 Audio
                  </span>
                )}
                {video.guruhari_present === 'yes' && (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-green-500/20 text-green-300 border border-green-500/30">
                    ✓ Guruhari
                  </span>
                )}
                {video.guruhari_goshi === 'yes' && (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    📍 {video.goshi_location || 'Goshi'}
                  </span>
                )}
              </div>
            </div>

            {/* Video Details */}
            <div className="space-y-4 mb-6">
              {video.speaker_name && (
                <div className="flex items-center text-gray-300">
                  <svg className="h-5 w-5 mr-3 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="font-medium">Speaker:</span>
                  <span className="ml-2">{video.speaker_name}</span>
                </div>
              )}

              {video.video_date && (
                <div className="flex items-center text-gray-300">
                  <svg className="h-5 w-5 mr-3 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span className="font-medium">Date:</span>
                  <span className="ml-2">{new Date(video.video_date).toLocaleDateString()}</span>
                </div>
              )}

              {video.place_location && (
                <div className="flex items-center text-gray-300">
                  <svg className="h-5 w-5 mr-3 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="font-medium">Location:</span>
                  <span className="ml-2">{video.place_location}</span>
                </div>
              )}

              {video.goshi_location && (
                <div className="flex items-center text-gray-300">
                  <svg className="h-5 w-5 mr-3 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="font-medium">Goshi Location:</span>
                  <span className="ml-2">{video.goshi_location}</span>
                </div>
              )}
            </div>

            {/* Video Link */}
            {video.video_link && (
              <div className="mb-6">
                <a
                  href={video.video_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-6 py-3 gradient-primary text-white font-bold rounded-xl shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all glow-effect"
                >
                  <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Watch Video
                </a>
              </div>
            )}

            {/* Created Date */}
            <div className="pt-6 border-t border-white/10">
              <p className="text-xs text-gray-500">
                Created: {new Date(video.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

