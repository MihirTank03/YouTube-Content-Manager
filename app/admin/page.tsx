'use client'

import { useState, useEffect } from 'react'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import { usersApi, User, contentApi, Content } from '@/lib/api'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([])
  const [content, setContent] = useState<Content[]>([])
  const [filteredContent, setFilteredContent] = useState<Content[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'users' | 'content'>('users')
  const [filters, setFilters] = useState({
    guruhariPresent: 'all' as 'all' | 'yes' | 'no',
    guruhariGoshi: 'all' as 'all' | 'yes' | 'no',
    visibility: 'all' as 'all' | 'public' | 'private' | 'unlisted',
    year: 'all' as string | 'all',
  })
  const { user, signOut } = useAuth()
  const router = useRouter()

  useEffect(() => {
    fetchUsers()
    fetchContent()
  }, [])

  useEffect(() => {
    applyFilters()
  }, [content, filters])

  const fetchUsers = async () => {
    try {
      const data = await usersApi.getAll()
      setUsers(data)
    } catch (error: any) {
      toast.error(error.message || 'Error fetching users')
    } finally {
      setLoading(false)
    }
  }

  const fetchContent = async () => {
    try {
      const data = await contentApi.getAll()
      setContent(data)
    } catch (error: any) {
      toast.error(error.message || 'Error fetching content')
    }
  }

  const applyFilters = () => {
    let filtered = [...content]

    // Filter by guruhari present
    if (filters.guruhariPresent !== 'all') {
      filtered = filtered.filter(item => item.guruhari_present === filters.guruhariPresent)
    }

    // Filter by guruhari goshi
    if (filters.guruhariGoshi !== 'all') {
      filtered = filtered.filter(item => item.guruhari_goshi === filters.guruhariGoshi)
    }

    // Filter by visibility
    if (filters.visibility !== 'all') {
      filtered = filtered.filter(item => item.visibility === filters.visibility)
    }

    // Filter by year
    if (filters.year !== 'all') {
      filtered = filtered.filter(item => {
        if (!item.video_date) return false
        const itemYear = new Date(item.video_date).getFullYear().toString()
        return itemYear === filters.year
      })
    }

    setFilteredContent(filtered)
  }

  const getAvailableYears = () => {
    const years = new Set<string>()
    content.forEach(item => {
      if (item.video_date) {
        const year = new Date(item.video_date).getFullYear().toString()
        years.add(year)
      }
    })
    return Array.from(years).sort((a, b) => parseInt(b) - parseInt(a))
  }

  const exportToExcel = () => {
    if (filteredContent.length === 0) {
      toast.error('No content to export')
      return
    }

    // Create CSV content
    const headers = [
      'ID',
      'Video Name',
      'Video Link',
      'Speaker Name',
      'Video Date',
      'Guruhari Present',
      'Guruhari Goshi',
      'Goshi Location',
      'Place Location',
      'Visibility',
      'Video Present',
      'Audio Present',
      'Created At',
      'Updated At'
    ]

    const rows = filteredContent.map(item => [
      item.id,
      item.video_name || '',
      item.video_link || '',
      item.speaker_name || '',
      item.video_date || '',
      item.guruhari_present || 'no',
      item.guruhari_goshi || 'no',
      item.goshi_location || '',
      item.place_location || '',
      item.visibility || 'private',
      item.videopresent || 'no',
      item.audiopresent || 'no',
      item.created_at || '',
      item.updated_at || ''
    ])

    // Convert to CSV
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => {
        // Escape commas and quotes in CSV
        const cellStr = String(cell || '')
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
          return `"${cellStr.replace(/"/g, '""')}"`
        }
        return cellStr
      }).join(','))
    ].join('\n')

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `content_export_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast.success(`Exported ${filteredContent.length} items to Excel`)
  }

  // Check if user is admin, redirect if not
  useEffect(() => {
    // Wait for loading to complete and user to be loaded
    if (!loading) {
      if (!user) {
        // User not logged in - redirect to login
        router.push('/login')
      } else if (user.role !== 'admin' && user.role !== 'sub_admin') {
        // User is not admin or sub_admin - redirect to dashboard
        toast.error('Access denied. Admin privileges required.')
        router.push('/dashboard')
      }
    }
  }, [user, loading, router])

  if (loading) {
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
        {/* Navbar */}
        <nav className="glass-effect border-b border-white/10 sticky top-0 z-50 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-20">
              <div className="flex items-center space-x-4">
                <div className="gradient-primary rounded-2xl p-3 shadow-lg glow-effect">
                  <svg className="h-7 w-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div>
                  <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                    Admin Panel
                  </h1>
                  <p className="text-xs text-gray-400">Manage Users & Content</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <button
                  onClick={() => router.push('/dashboard')}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 text-indigo-300 hover:from-indigo-500/30 hover:to-purple-500/30 transition-all font-medium text-sm"
                >
                  Dashboard
                </button>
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
            {/* Tabs */}
            <div className="mb-8">
              <div className="flex space-x-4 border-b border-white/10">
                <button
                  onClick={() => setActiveTab('users')}
                  className={`px-6 py-3 font-bold transition-all ${
                    activeTab === 'users'
                      ? 'border-b-2 border-purple-500 text-purple-400'
                      : 'text-gray-400 hover:text-gray-300'
                  }`}
                >
                  Users ({users.length})
                </button>
                <button
                  onClick={() => setActiveTab('content')}
                  className={`px-6 py-3 font-bold transition-all ${
                    activeTab === 'content'
                      ? 'border-b-2 border-purple-500 text-purple-400'
                      : 'text-gray-400 hover:text-gray-300'
                  }`}
                >
                  Content ({content.length})
                </button>
              </div>
            </div>

            {/* Users Tab */}
            {activeTab === 'users' && (
              <>
            <div className="mb-8">
              <h2 className="text-4xl font-bold bg-gradient-to-r from-white via-gray-100 to-gray-300 bg-clip-text text-transparent mb-2">
                Registered Users
              </h2>
              <div className="flex items-center space-x-4">
                <p className="text-gray-400">
                  {users.length} total {users.length === 1 ? 'user' : 'users'} registered
                </p>
              </div>
            </div>

            {/* Users List */}
            {users.length === 0 ? (
              <div className="text-center py-24">
                <div className="inline-block gradient-primary rounded-3xl p-6 mb-6 shadow-2xl glow-effect">
                  <svg className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-gray-200 mb-2">No Users Registered</h3>
                <p className="text-gray-400">No users have registered yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {users.map((userItem) => (
                  <div
                    key={userItem.id}
                    className="glass-effect rounded-2xl shadow-xl p-6 border border-white/10 hover:border-white/20 transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-3">
                          <h3 className="text-xl font-bold text-white">{userItem.username}</h3>
                          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-500/20 text-green-300 border border-green-500/30">
                            Active
                          </span>
                        </div>
                        <div className="space-y-2 text-sm text-gray-300">
                          <div className="flex items-center">
                            <svg className="h-4 w-4 mr-2 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                            {userItem.email}
                          </div>
                          <div className="flex items-center">
                            <svg className="h-4 w-4 mr-2 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            Registered: {new Date(userItem.created_at).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
            )}

            {/* Content Tab */}
            {activeTab === 'content' && (
              <>
                <div className="mb-8">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="text-4xl font-bold bg-gradient-to-r from-white via-gray-100 to-gray-300 bg-clip-text text-transparent mb-2">
                        Content Management
                      </h2>
                      <p className="text-gray-400">
                        {filteredContent.length} of {content.length} {content.length === 1 ? 'item' : 'items'} shown
                      </p>
                    </div>
                    <button
                      onClick={exportToExcel}
                      disabled={filteredContent.length === 0}
                      className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl shadow-2xl hover:shadow-green-500/50 transform hover:scale-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center space-x-2"
                    >
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span>Export to Excel</span>
                    </button>
                  </div>
                </div>

                {/* Filters */}
                <div className="glass-effect rounded-2xl shadow-xl p-6 border border-white/10 mb-8">
                  <h3 className="text-xl font-bold text-white mb-4">Filters</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Guruhari Present Filter */}
                    <div>
                      <label className="block text-sm font-bold text-gray-300 mb-2">
                        Guruhari Present
                      </label>
                      <select
                        value={filters.guruhariPresent}
                        onChange={(e) => setFilters({ ...filters, guruhariPresent: e.target.value as any })}
                        className="w-full px-4 py-2 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white bg-transparent"
                      >
                        <option value="all">All</option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </div>

                    {/* Guruhari Goshi Filter */}
                    <div>
                      <label className="block text-sm font-bold text-gray-300 mb-2">
                        Guruhari with Goshi
                      </label>
                      <select
                        value={filters.guruhariGoshi}
                        onChange={(e) => setFilters({ ...filters, guruhariGoshi: e.target.value as any })}
                        className="w-full px-4 py-2 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white bg-transparent"
                      >
                        <option value="all">All</option>
                        <option value="yes">Yes</option>
                        <option value="no">No</option>
                      </select>
                    </div>

                    {/* Visibility Filter */}
                    <div>
                      <label className="block text-sm font-bold text-gray-300 mb-2">
                        Visibility
                      </label>
                      <select
                        value={filters.visibility}
                        onChange={(e) => setFilters({ ...filters, visibility: e.target.value as any })}
                        className="w-full px-4 py-2 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white bg-transparent"
                      >
                        <option value="all">All</option>
                        <option value="public">Public</option>
                        <option value="private">Private</option>
                        <option value="unlisted">Unlisted</option>
                      </select>
                    </div>

                    {/* Year Filter */}
                    <div>
                      <label className="block text-sm font-bold text-gray-300 mb-2">
                        Year
                      </label>
                      <select
                        value={filters.year}
                        onChange={(e) => setFilters({ ...filters, year: e.target.value })}
                        className="w-full px-4 py-2 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white bg-transparent"
                      >
                        <option value="all">All Years</option>
                        {getAvailableYears().map(year => (
                          <option key={year} value={year}>{year}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Clear Filters Button */}
                  <div className="mt-4">
                    <button
                      onClick={() => setFilters({
                        guruhariPresent: 'all',
                        guruhariGoshi: 'all',
                        visibility: 'all',
                        year: 'all'
                      })}
                      className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
                    >
                      Clear All Filters
                    </button>
                  </div>
                </div>

                {/* Content List */}
                {filteredContent.length === 0 ? (
                  <div className="text-center py-24">
                    <div className="inline-block gradient-primary rounded-3xl p-6 mb-6 shadow-2xl glow-effect">
                      <svg className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-200 mb-2">No Content Found</h3>
                    <p className="text-gray-400">Try adjusting your filters</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredContent.map((item) => (
                      <div
                        key={item.id}
                        className="glass-effect rounded-2xl shadow-xl p-6 border border-white/10 hover:border-white/20 transition-all"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-3 flex-wrap">
                              <h3 className="text-xl font-bold text-white">{item.video_name}</h3>
                              {item.visibility && (
                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                                  item.visibility === 'public' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                                  item.visibility === 'private' ? 'bg-red-500/20 text-red-300 border border-red-500/30' :
                                  'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30'
                                }`}>
                                  {item.visibility}
                                </span>
                              )}
                              {item.guruhari_present === 'yes' && (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-green-500/20 text-green-300 border border-green-500/30">
                                  ✓ Guruhari
                                </span>
                              )}
                              {item.guruhari_goshi === 'yes' && (
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                  📍 Goshi
                                </span>
                              )}
                            </div>
                            <div className="space-y-2 text-sm text-gray-300">
                              {item.speaker_name && (
                                <div className="flex items-center">
                                  <svg className="h-4 w-4 mr-2 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                  {item.speaker_name}
                                </div>
                              )}
                              {item.video_date && (
                                <div className="flex items-center">
                                  <svg className="h-4 w-4 mr-2 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                  {new Date(item.video_date).toLocaleDateString()}
                                </div>
                              )}
                              {item.place_location && (
                                <div className="flex items-center">
                                  <svg className="h-4 w-4 mr-2 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                  </svg>
                                  {item.place_location}
                                </div>
                              )}
                              <div className="flex items-center">
                                <svg className="h-4 w-4 mr-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Created: {new Date(item.created_at).toLocaleString()}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

      </div>
    </ProtectedRoute>
  )
}

