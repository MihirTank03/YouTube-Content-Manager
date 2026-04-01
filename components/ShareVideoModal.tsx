'use client'

import { useState, useEffect } from 'react'
import { usersApi, sharedVideoApi, sharedQuickMediaApi, generatedLinkApi, User } from '@/lib/api'
import toast from 'react-hot-toast'

interface ShareVideoModalProps {
  videoId: number
  videoName: string
  type: 'content' | 'quick_media'
  onClose: () => void
  onSuccess: () => void
}

export default function ShareVideoModal({ videoId, videoName, type, onClose, onSuccess }: ShareVideoModalProps) {
  const [users, setUsers] = useState<User[]>([])
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [durationMinutes, setDurationMinutes] = useState<number | string>(30)
  const [loading, setLoading] = useState(false)
  const [fetchingUsers, setFetchingUsers] = useState(true)
  const [mode, setMode] = useState<'share' | 'link'>('share')
  const [generatedLink, setGeneratedLink] = useState<string | null>(null)

  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      const data = await usersApi.getAll()
      setUsers(data)
    } catch (error: any) {
      toast.error(error.message || 'Error fetching users')
    } finally {
      setFetchingUsers(false)
    }
  }

  const handleUserToggle = (userId: string) => {
    setSelectedUserIds(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (mode === 'share') {
      if (selectedUserIds.length === 0) {
        toast.error('Please select at least one user')
        return
      }
    }

    const duration = Number(durationMinutes)
    if (!duration || duration < 1) {
      toast.error('Duration must be at least 1 minute')
      return
    }

    setLoading(true)

    try {
      if (mode === 'share') {
        if (type === 'content') {
          await sharedVideoApi.shareVideo(videoId, selectedUserIds, duration)
        } else {
          await sharedQuickMediaApi.shareQuickMedia(videoId, selectedUserIds, duration)
        }
        toast.success(`${type === 'content' ? 'Video' : 'Media'} shared with ${selectedUserIds.length} user(s) for ${duration} minutes`)
        onSuccess()
        onClose()
      } else {
        // Generate Link Mode
        if (type !== 'content' && type !== 'quick_media') {
          toast.error('Link generation is not supported for this item')
          return;
        }
        const token = await generatedLinkApi.createLink(videoId, duration, type)
        const link = `${window.location.origin}/watch/${token}`
        setGeneratedLink(link)
        toast.success('Link generated successfully')
      }
    } catch (error: any) {
      toast.error(error.message || 'Error sharing media')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async () => {
    if (generatedLink) {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(generatedLink)
          toast.success('Link copied to clipboard')
        } catch (err) {
          console.error('Clipboard API failed', err)
          fallbackCopy(generatedLink)
        }
      } else {
        fallbackCopy(generatedLink)
      }
    }
  }

  const fallbackCopy = (text: string) => {
    const textArea = document.createElement("textarea")
    textArea.value = text

    // Avoid scrolling to bottom
    textArea.style.top = "0"
    textArea.style.left = "0"
    textArea.style.position = "fixed"
    textArea.style.opacity = "0"

    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()

    try {
      const successful = document.execCommand('copy')
      if (successful) {
        toast.success('Link copied to clipboard')
      } else {
        toast.error('Failed to copy link')
      }
    } catch (err) {
      toast.error('Unable to copy link')
    }

    document.body.removeChild(textArea)
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4">
      <div className="glass-effect rounded-3xl shadow-2xl max-w-2xl w-full p-8 border border-white/10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-2xl font-bold text-white mb-2">Share Video</h3>
            <p className="text-gray-400 text-sm">{videoName}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex space-x-4 mb-6 border-b border-white/10">
          <button
            className={`pb-2 px-4 transition-colors ${mode === 'share' ? 'border-b-2 border-purple-500 text-white font-bold' : 'text-gray-400 hover:text-white'}`}
            onClick={() => setMode('share')}
          >
            Share with Users
          </button>
          <button
            className={`pb-2 px-4 transition-colors ${mode === 'link' ? 'border-b-2 border-purple-500 text-white font-bold' : 'text-gray-400 hover:text-white'}`}
            onClick={() => setMode('link')}
          >
            Generate Link
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* User Selection */}
          {mode === 'share' && (
            <div>
              <label className="block text-sm font-bold text-gray-300 mb-3">
                Select Users ({selectedUserIds.length} selected)
              </label>
              {fetchingUsers ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-4 border-purple-500 border-t-transparent mx-auto"></div>
                  <p className="text-gray-400 mt-2">Loading users...</p>
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-8 bg-gray-800/50 rounded-xl border border-gray-700/50">
                  <p className="text-gray-400">No approved users available</p>
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2 bg-gray-900/50 rounded-xl p-4 border border-white/10">
                  {users.map((user) => (
                    <label
                      key={user.id}
                      className="flex items-center p-3 rounded-xl hover:bg-white/5 cursor-pointer transition-colors border border-transparent hover:border-white/10"
                    >
                      <input
                        type="checkbox"
                        checked={selectedUserIds.includes(user.id)}
                        onChange={() => handleUserToggle(user.id)}
                        className="h-5 w-5 rounded border-white/30 bg-transparent text-indigo-500 focus:ring-indigo-500 cursor-pointer accent-indigo-500"
                      />
                      <div className="ml-3 flex-1">
                        <p className="text-white font-medium">{user.username}</p>
                        {user.email && (
                          <p className="text-xs text-gray-400">{user.email}</p>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Generated Link Display */}
          {mode === 'link' && generatedLink && (
            <div className="bg-gray-900/50 p-4 rounded-xl border border-white/10">
              <label className="block text-sm font-bold text-gray-300 mb-2">Generated Link</label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  readOnly
                  value={generatedLink}
                  className="flex-1 bg-black/30 border border-white/20 rounded-lg px-3 py-2 text-white text-sm"
                />
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg text-sm transition-colors"
                >
                  Copy
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                This link will work on the <strong className="text-white">first device</strong> it is opened on.
                Subsequent attempts on other devices will fail.
              </p>
            </div>
          )}

          {/* Duration Selection */}
          <div>
            <label htmlFor="duration" className="block text-sm font-bold text-gray-300 mb-2">
              Share Duration (minutes)
            </label>
            <input
              id="duration"
              type="number"
              min="1"
              max="10080" // 7 days
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-full px-4 py-3 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-purple-500 focus:border-purple-500/50 transition-all outline-none text-white placeholder-gray-500"
              required
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDurationMinutes(15)}
                className="px-3 py-1 text-xs rounded-lg bg-gray-700/50 text-gray-300 hover:bg-gray-700 transition-colors"
              >
                15 min
              </button>
              <button
                type="button"
                onClick={() => setDurationMinutes(30)}
                className="px-3 py-1 text-xs rounded-lg bg-gray-700/50 text-gray-300 hover:bg-gray-700 transition-colors"
              >
                30 min
              </button>
              <button
                type="button"
                onClick={() => setDurationMinutes(60)}
                className="px-3 py-1 text-xs rounded-lg bg-gray-700/50 text-gray-300 hover:bg-gray-700 transition-colors"
              >
                1 hour
              </button>
              <button
                type="button"
                onClick={() => setDurationMinutes(1440)}
                className="px-3 py-1 text-xs rounded-lg bg-gray-700/50 text-gray-300 hover:bg-gray-700 transition-colors"
              >
                1 day
              </button>
            </div>
          </div>

          {/* Summary */}
          {mode === 'share' && selectedUserIds.length > 0 && (
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
              <p className="text-sm text-blue-300">
                Video will be visible to <strong>{selectedUserIds.length}</strong> user(s) for{' '}
                <strong>{durationMinutes} minutes</strong>. After that time, access will be automatically revoked.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end space-x-4 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 bg-gray-700/50 text-gray-300 font-bold rounded-xl hover:bg-gray-700 transition-all border border-gray-600/50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || (mode === 'share' && (selectedUserIds.length === 0 || fetchingUsers))}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-green-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing...' : (mode === 'share' ? 'Share Video' : 'Generate Link')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
