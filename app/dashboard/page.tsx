'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import { contentApi, quickMediaApi, Content, QuickMedia } from '@/lib/api'
import toast from 'react-hot-toast'
import Link from 'next/link'
import ShareVideoModal from '@/components/ShareVideoModal'
import MediaPlayer from '@/components/MediaPlayer'

type MediaItem = (Content & { type: 'content' }) | (QuickMedia & { type: 'quick_media' })

export default function DashboardPage() {
  const [videos, setVideos] = useState<Content[]>([])
  const [quickMedia, setQuickMedia] = useState<QuickMedia[]>([])
  const [allMedia, setAllMedia] = useState<MediaItem[]>([])
  const [filteredMedia, setFilteredMedia] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(false)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchDate, setSearchDate] = useState('')
  const [shareVideoId, setShareVideoId] = useState<number | null>(null)
  const [videoDetailsId, setVideoDetailsId] = useState<number | null>(null)
  const { user, signOut, loading: authLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    // Wait for auth to finish loading before fetching videos
    if (authLoading) return

    // If auth finished and no user, stop loading here.
    if (!user) {
      setLoading(false)
      return
    }

    setLoading(true)
    fetchContent()
  }, [authLoading, user])

  // Combine content and quick media
  useEffect(() => {
    const contentItems: MediaItem[] = videos.map(v => ({ ...v, type: 'content' as const }))
    const quickItems: MediaItem[] = quickMedia.map(m => ({ ...m, type: 'quick_media' as const }))

    const combined = [...contentItems, ...quickItems]

    // Sort by created_at descending
    combined.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    setAllMedia(combined)
  }, [videos, quickMedia])

  // Filter media based on search query and date
  useEffect(() => {
    if (!searchQuery.trim() && !searchDate) {
      setFilteredMedia(allMedia)
      return
    }

    const query = searchQuery.toLowerCase().trim()
    const filtered = allMedia.filter((item) => {
      // Logic:
      // If searchDate Is Present: ONLY show 'content' type that matches date. Hide all 'quick_media'.
      // If searchDate Is Empty: Show both 'content' and 'quick_media' (subject to text search).

      if (searchDate) {
        // If date filter is active, Quick Media is HIDDEN
        if (item.type === 'quick_media') return false

        // For content, check date match
        const itemDate = (item as Content).video_date ? new Date((item as Content).video_date!).toISOString().split('T')[0] : ''
        if (itemDate !== searchDate) return false
      }

      // Text Search Logic
      if (item.type === 'content') {
        const contentItem = item as Content
        const videoName = contentItem.video_name?.toLowerCase() || ''
        const speakerName = contentItem.speaker_name?.toLowerCase() || ''
        const placeLocation = contentItem.place_location?.toLowerCase() || ''
        const goshiLocation = contentItem.goshi_location?.toLowerCase() || ''

        return !query ||
          videoName.includes(query) ||
          speakerName.includes(query) ||
          placeLocation.includes(query) ||
          goshiLocation.includes(query)
      } else {
        // Quick Media Search
        const quickMediaItem = item as QuickMedia
        const mediaName = quickMediaItem.media_name?.toLowerCase() || ''
        return !query || mediaName.includes(query)
      }
    })
    setFilteredMedia(filtered)
  }, [searchQuery, searchDate, allMedia])

  const fetchContent = async () => {
    try {
      const [contentData, quickMediaData] = await Promise.all([
        contentApi.getAll(),
        quickMediaApi.getAll()
      ])
      setVideos(contentData)
      setQuickMedia(quickMediaData)
    } catch (error: any) {
      toast.error(error.message || 'Error fetching content')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    // Note: We need to know if it's content or quick media to delete
    // But since this ID comes from the modal which is set by the button click
    // We need to store the type too or infer it. 
    // To keep it simple, we'll try to find it in videos first, if not then quick media.

    try {
      const isVideo = videos.some(v => v.id === id)

      if (isVideo) {
        await contentApi.delete(id)
        setVideos(videos.filter((v) => v.id !== id))
      } else {
        await quickMediaApi.delete(id)
        setQuickMedia(quickMedia.filter(m => m.id !== id))
      }

      toast.success('Content deleted successfully')
      setDeleteId(null)
    } catch (error: any) {
      toast.error(error.message || 'Error deleting content')
    }
  }

  const handleShare = async (id: number) => {
    // Determine type by checking if ID exists in videos
    // const isVideo = videos.some(v => v.id === id)

    // Check if user is admin - if yes, show share modal, else copy link
    if (user?.role === 'admin') {
      // Admin can share both types now
      setShareVideoId(id)
    } else {
      // Regular users: copy share link
      try {
        const shareUrl = `${window.location.origin}/video/${id}`
        await navigator.clipboard.writeText(shareUrl)
        toast.success('Share link copied to clipboard!')
      } catch (error) {
        toast.error('Failed to copy link')
      }
    }
  }

  const handleShareSuccess = () => {
    // Refresh videos to show updated shared status
    fetchContent()
  }

  // Show loading while auth is loading or videos are loading
  if (authLoading || loading) {
    return (
      <ProtectedRoute>
        <div className="flex items-center justify-center min-h-screen gradient-bg">
          <div className="gradient-primary rounded-full p-4 glow-effect">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-white border-t-transparent"></div>
          </div>
        </div>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen gradient-bg">
        {/* Modern Navbar */}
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
                  <p className="text-xs text-gray-400">Your Creative Library</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                {user?.role === 'admin' && (
                  <>
                    <Link
                      href="/admin"
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-300 hover:from-amber-500/30 hover:to-orange-500/30 transition-all font-medium text-sm flex items-center space-x-2"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      <span>Admin Panel</span>
                    </Link>
                    <Link
                      href="/admin/media-upload"
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 text-green-300 hover:from-green-500/30 hover:to-emerald-500/30 transition-all font-medium text-sm flex items-center space-x-2"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      <span>Quick Upload</span>
                    </Link>
                  </>
                )}
                {user?.role === 'sub_admin' && (
                  <div className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border border-blue-500/30 text-blue-300 font-medium text-sm">
                    Sub Admin
                  </div>
                )}
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium text-gray-300">{user?.username || user?.email}</p>
                  <p className="text-xs text-gray-500">Welcome back</p>
                </div>
                <button
                  onClick={signOut}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-500/20 to-pink-500/20 border border-red-500/30 text-red-300 hover:from-red-500/30 hover:to-pink-500/30 transition-all font-medium text-sm"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </nav>

        <div className="max-w-7xl mx-auto py-8 sm:px-6 lg:px-8">
          <div className="px-4 sm:px-0">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10 space-y-4 sm:space-y-0">
              <div>
                <h2 className="text-4xl font-bold bg-gradient-to-r from-white via-gray-100 to-gray-300 bg-clip-text text-transparent mb-2">
                  Your Video Library
                </h2>
                <p className="text-gray-400 flex items-center space-x-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-full gradient-primary text-white text-xs font-bold">
                    {searchQuery || searchDate ? filteredMedia.length : allMedia.length}
                  </span>
                  <span>
                    {(searchQuery || searchDate)
                      ? `${filteredMedia.length} of ${allMedia.length} ${allMedia.length === 1 ? 'item' : 'items'} found`
                      : `${allMedia.length} ${allMedia.length === 1 ? 'item' : 'items'} in your collection`
                    }
                  </span>
                </p>
              </div>
              {(user?.role === 'admin' || user?.role === 'sub_admin') && (
                <Link
                  href="/dashboard/new"
                  className="group gradient-primary text-white font-bold py-4 px-8 rounded-2xl shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all duration-300 flex items-center space-x-3 glow-effect"
                >
                  <svg className="h-6 w-6 group-hover:rotate-90 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>Add New Video</span>
                </Link>
              )}
            </div>

            {/* Search Bar */}
            {(videos.length > 0 || quickMedia.length > 0) && (
              <div className="mb-8 grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-3 relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="Search by video name, speaker name, or location..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500 text-sm"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-white transition-colors"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <input
                    type="date"
                    value={searchDate}
                    onChange={(e) => setSearchDate(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 rounded-2xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500 text-sm [color-scheme:dark]"
                  />
                  {searchDate && (
                    <button
                      onClick={() => setSearchDate('')}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-white transition-colors"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Media Grid */}
            {allMedia.length === 0 ? (
              <div className="text-center py-24">
                <div className="inline-block gradient-primary rounded-3xl p-6 mb-6 shadow-2xl glow-effect animate-pulse">
                  <svg className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                {(user?.role === 'admin' || user?.role === 'sub_admin') ? (
                  <>
                    <h3 className="text-2xl font-bold text-gray-200 mb-2">Start Your Collection</h3>
                    <p className="text-gray-400 mb-8 max-w-md mx-auto">Create your first video entry and build an amazing content library</p>
                    <Link
                      href="/dashboard/new"
                      className="inline-block gradient-primary text-white font-bold py-4 px-8 rounded-2xl shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all duration-300 glow-effect"
                    >
                      Create Your First Video
                    </Link>
                  </>
                ) : (
                  <>
                    <h3 className="text-2xl font-bold text-gray-200 mb-2">No Videos Shared With You</h3>
                    <p className="text-gray-400 mb-2 max-w-md mx-auto">
                      An admin has not shared any videos with your account yet.
                    </p>
                    <p className="text-gray-500 text-sm max-w-md mx-auto">
                      Once an admin shares a video with you, it will appear here for the time they specify.
                    </p>
                  </>
                )}
              </div>
            ) : filteredMedia.length === 0 && (searchQuery || searchDate) ? (
              <div className="text-center py-24">
                <div className="inline-block gradient-primary rounded-3xl p-6 mb-6 shadow-2xl glow-effect">
                  <svg className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-gray-200 mb-2">No Results Found</h3>
                <p className="text-gray-400 mb-8 max-w-md mx-auto">
                  No videos match your search "{searchQuery}". Try searching with different keywords or clearing filters.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('')
                    setSearchDate('')
                  }}
                  className="inline-block gradient-primary text-white font-bold py-4 px-8 rounded-2xl shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all duration-300 glow-effect"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredMedia.map((item, index) => {
                  const isQuickMedia = item.type === 'quick_media'
                  const displayName = isQuickMedia ? (item as QuickMedia).media_name : (item as Content).video_name

                  return (
                    <div
                      key={`${item.type}-${item.id}`}
                      className="group glass-effect rounded-3xl shadow-2xl hover:shadow-purple-500/20 transition-all duration-500 overflow-hidden card-hover border border-white/10"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      {/* Card Header with Gradient */}
                      <div className={`h-2 ${isQuickMedia ? 'bg-gradient-to-r from-green-400 to-emerald-500' : 'gradient-primary'}`}></div>


                      <div className="p-6">
                        {/* Title */}
                        <div className="mb-4">
                          <h3 className="text-xl font-bold text-white line-clamp-2 group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:from-indigo-400 group-hover:to-pink-400 group-hover:bg-clip-text transition-all">
                            {displayName}
                          </h3>
                        </div>

                        {/* Badges */}
                        <div className="flex flex-wrap gap-2 mb-4">
                          {isQuickMedia && (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-green-500/20 text-green-300 border border-green-500/30">
                              ⚡ Quick Upload
                            </span>
                          )}
                          {item.videopresent === 'yes' && (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                              🎥 Video
                            </span>
                          )}
                          {item.audiopresent === 'yes' && (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                              🎵 Audio
                            </span>
                          )}
                          {item.type === 'content' && item.guruhari_present === 'yes' && (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-green-500/20 text-green-300 border border-green-500/30">
                              ✓ Guruhari
                            </span>
                          )}
                          {item.type === 'content' && item.guruhari_goshi === 'yes' && (
                            <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                              📍 {(item as Content).goshi_location || 'Goshi'}
                            </span>
                          )}
                        </div>

                        {/* Media Players */}
                        {item.videopresent === 'yes' && item.video_file_name && (
                          <div className="mb-4">
                            <MediaPlayer
                              filename={item.video_file_name}
                              type="video"
                              className="w-full"
                            />
                          </div>
                        )}

                        {item.audiopresent === 'yes' && item.audio_file_name && (
                          <div className="mb-4">
                            <MediaPlayer
                              filename={item.audio_file_name}
                              type="audio"
                              className="w-full"
                            />
                          </div>
                        )}

                        {/* Details */}
                        <div className="space-y-2 mb-4">
                          {item.type === 'content' && (item as Content).speaker_name && (
                            <div className="flex items-center text-sm text-gray-300">
                              <svg className="h-4 w-4 mr-2 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                              </svg>
                              <span className="truncate">{(item as Content).speaker_name}</span>
                            </div>
                          )}

                          {item.type === 'content' && (item as Content).video_date && (
                            <div className="flex items-center text-sm text-gray-300">
                              <svg className="h-4 w-4 mr-2 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span>{new Date((item as Content).video_date!).toLocaleDateString()}</span>
                            </div>
                          )}

                          {item.type === 'content' && (item as Content).video_link && (
                            <a
                              href={(item as Content).video_link || ''}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center text-sm text-indigo-400 hover:text-indigo-300 font-medium truncate transition-colors"
                            >
                              <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                              </svg>
                              View Link
                            </a>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex space-x-2 pt-4 border-t border-white/10">
                          {user?.role === 'admin' ? (
                            <>
                              <button
                                onClick={() => handleShare(item.id)}
                                className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 text-white text-sm font-bold py-2.5 px-3 rounded-xl hover:shadow-lg hover:shadow-green-500/50 transform hover:scale-105 transition-all"
                              >
                                Share
                              </button>
                              <Link
                                href={`/dashboard/edit/${item.id}`}
                                className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-bold py-2.5 px-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transform hover:scale-105 transition-all text-center"
                              >
                                Edit
                              </Link>
                              <button
                                onClick={() => setDeleteId(item.id)}
                                className="flex-1 bg-gradient-to-r from-red-500 to-pink-600 text-white text-sm font-bold py-2.5 px-3 rounded-xl hover:shadow-lg hover:shadow-red-500/50 transform hover:scale-105 transition-all"
                              >
                                Delete
                              </button>
                            </>
                          ) : user?.role === 'sub_admin' ? (
                            <>
                              {/* Sub admin can edit and delete any content, but NOT share */}
                              <Link
                                href={`/dashboard/edit/${item.id}`}
                                className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-bold py-2.5 px-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transform hover:scale-105 transition-all text-center"
                              >
                                Edit
                              </Link>
                              <button
                                onClick={() => setDeleteId(item.id)}
                                className="flex-1 bg-gradient-to-r from-red-500 to-pink-600 text-white text-sm font-bold py-2.5 px-3 rounded-xl hover:shadow-lg hover:shadow-red-500/50 transform hover:scale-105 transition-all"
                              >
                                Delete
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => setVideoDetailsId(item.id)}
                              className="w-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-bold py-2.5 px-3 rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transform hover:scale-105 transition-all"
                            >
                              Details
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {deleteId && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-md overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="glass-effect rounded-3xl shadow-2xl max-w-md w-full p-8 transform transition-all border border-white/10">
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-r from-red-500/20 to-pink-500/20 border-2 border-red-500/50 mb-6">
                  <svg className="h-8 w-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-white mb-3">Delete Video</h3>
                <p className="text-gray-400 mb-8 leading-relaxed">
                  Are you sure you want to delete this video? This action cannot be undone.
                </p>
                <div className="flex justify-center space-x-4">
                  <button
                    onClick={() => setDeleteId(null)}
                    className="px-6 py-3 bg-gray-700/50 text-gray-300 font-bold rounded-xl hover:bg-gray-700 transition-all border border-gray-600/50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleDelete(deleteId)}
                    className="px-6 py-3 bg-gradient-to-r from-red-500 to-pink-600 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-red-500/50 transition-all glow-effect"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Share Video Modal */}
        {shareVideoId && (
          <ShareVideoModal
            videoId={shareVideoId}
            videoName={allMedia.find(v => v.id === shareVideoId)?.type === 'quick_media'
              ? (allMedia.find(v => v.id === shareVideoId) as QuickMedia).media_name
              : (allMedia.find(v => v.id === shareVideoId) as Content).video_name || ''}
            type={allMedia.find(v => v.id === shareVideoId)?.type || 'content'}
            onClose={() => setShareVideoId(null)}
            onSuccess={handleShareSuccess}
          />
        )}

        {/* Video Details Modal */}
        {videoDetailsId && (() => {
          const item = allMedia.find(v => v.id === videoDetailsId)
          if (!item) return null

          // Handle generic detail display for both types
          // (Note: The original quick view modal was heavily tied to 'videos' state)
          // We'll adapt it to work with 'allMedia' and 'MediaItem' logic.

          const isQuickMedia = item.type === 'quick_media'
          const displayName = isQuickMedia ? (item as QuickMedia).media_name : (item as Content).video_name

          return (
            <div className="fixed inset-0 bg-black/70 backdrop-blur-md overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
              <div className="glass-effect rounded-3xl shadow-2xl max-w-2xl w-full p-8 border border-white/10">
                <div className="flex justify-between items-start mb-6">
                  <h3 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                    Video Details
                  </h3>
                  <button
                    onClick={() => setVideoDetailsId(null)}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <div className="space-y-6">
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-bold text-gray-400 mb-2">Video Name</label>
                    <p className="text-xl font-bold text-white">{displayName}</p>
                  </div>

                  {/* Badges */}
                  <div>
                    <label className="block text-sm font-bold text-gray-400 mb-2">Media Type</label>
                    <div className="flex flex-wrap gap-2">
                      {isQuickMedia && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-green-500/20 text-green-300 border border-green-500/30">
                          ⚡ Quick Upload
                        </span>
                      )}
                      {item.videopresent === 'yes' && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          🎥 Video Available
                        </span>
                      )}
                      {item.audiopresent === 'yes' && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          🎵 Audio Available
                        </span>
                      )}
                      {item.type === 'content' && item.guruhari_present === 'yes' && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-green-500/20 text-green-300 border border-green-500/30">
                          ✓ Guruhari Present
                        </span>
                      )}
                      {item.type === 'content' && item.guruhari_goshi === 'yes' && (
                        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                          📍 {(item as Content).goshi_location || 'Goshi'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Media Players */}
                  {item.videopresent === 'yes' && item.video_file_name && (
                    <div>
                      <label className="block text-sm font-bold text-gray-400 mb-2">Video Player</label>
                      <MediaPlayer
                        filename={item.video_file_name}
                        type="video"
                        className="w-full"
                      />
                    </div>
                  )}

                  {item.audiopresent === 'yes' && item.audio_file_name && (
                    <div>
                      <label className="block text-sm font-bold text-gray-400 mb-2">Audio Player</label>
                      <MediaPlayer
                        filename={item.audio_file_name}
                        type="audio"
                        className="w-full"
                      />
                    </div>
                  )}

                  {/* Video Link */}
                  {item.type === 'content' && (item as Content).video_link && (
                    <div>
                      <label className="block text-sm font-bold text-gray-400 mb-2">Video Link</label>
                      <a
                        href={(item as Content).video_link || ''}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-indigo-400 hover:text-indigo-300 font-medium break-all transition-colors"
                      >
                        {(item as Content).video_link}
                      </a>
                    </div>
                  )}

                  {/* Speaker Name */}
                  {item.type === 'content' && (item as Content).speaker_name && (
                    <div>
                      <label className="block text-sm font-bold text-gray-400 mb-2">Speaker Name</label>
                      <p className="text-white">{(item as Content).speaker_name}</p>
                    </div>
                  )}

                  {/* Video Date */}
                  {item.type === 'content' && (item as Content).video_date && (
                    <div>
                      <label className="block text-sm font-bold text-gray-400 mb-2">Video Date</label>
                      <p className="text-white">{new Date((item as Content).video_date!).toLocaleDateString()}</p>
                    </div>
                  )}

                  {/* Goshi Location */}
                  {item.type === 'content' && (item as Content).guruhari_goshi === 'yes' && (item as Content).goshi_location && (
                    <div>
                      <label className="block text-sm font-bold text-gray-400 mb-2">Goshi Location</label>
                      <p className="text-white">{(item as Content).goshi_location}</p>
                    </div>
                  )}

                  {/* Place Location */}
                  {item.type === 'content' && (item as Content).place_location && (
                    <div>
                      <label className="block text-sm font-bold text-gray-400 mb-2">Place Location</label>
                      <p className="text-white">{(item as Content).place_location}</p>
                    </div>
                  )}

                  {/* Created Date */}
                  <div>
                    <label className="block text-sm font-bold text-gray-400 mb-2">Created On</label>
                    <p className="text-white">{new Date(item.created_at).toLocaleString()}</p>
                  </div>
                </div>

                <div className="mt-8 pt-6 border-t border-white/10">
                  <button
                    onClick={() => setVideoDetailsId(null)}
                    className="w-full px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-purple-500/50 transition-all"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )
        })()}
      </div>
    </ProtectedRoute>
  )
}
