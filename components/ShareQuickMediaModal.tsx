'use client'

import { useState, useEffect } from 'react'
import { usersApi, sharedQuickMediaApi, User } from '@/lib/api'
import toast from 'react-hot-toast'

interface ShareQuickMediaModalProps {
  quickMediaId: number
  mediaName: string
  onClose: () => void
  onSuccess: () => void
}

export default function ShareQuickMediaModal({ quickMediaId, mediaName, onClose, onSuccess }: ShareQuickMediaModalProps) {
  const [users, setUsers] = useState<User[]>([])
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([])
  const [durationMinutes, setDurationMinutes] = useState<number>(30)
  const [isCustom, setIsCustom] = useState(false)
  const [customDurationInput, setCustomDurationInput] = useState<string>('30')
  const [loading, setLoading] = useState(false)
  const [fetchingUsers, setFetchingUsers] = useState(true)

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

    if (selectedUserIds.length === 0) {
      toast.error('Please select at least one user')
      return
    }

    // If custom, parse the input at submit-time so typing can be free-form (incl. empty)
    if (isCustom) {
      const parsed = Number.parseInt(customDurationInput, 10)
      if (!Number.isFinite(parsed) || parsed < 1) {
        toast.error('Duration must be at least 1 minute')
        return
      }
      setDurationMinutes(parsed)
    }

    const effectiveDuration = isCustom ? Number.parseInt(customDurationInput, 10) : durationMinutes

    if (!Number.isFinite(effectiveDuration) || effectiveDuration < 1) {
      toast.error('Duration must be at least 1 minute')
      return
    }

    setLoading(true)

    try {
      await sharedQuickMediaApi.shareQuickMedia(quickMediaId, selectedUserIds, effectiveDuration)
      toast.success(`Media shared with ${selectedUserIds.length} user(s) for ${effectiveDuration} minutes`)
      onSuccess()
      onClose()
    } catch (error: any) {
      toast.error(error.message || 'Error sharing media')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-md overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="glass-effect rounded-3xl shadow-2xl max-w-2xl w-full p-8 border border-white/10">
        <div className="flex justify-between items-start mb-6">
          <h3 className="text-3xl font-bold bg-gradient-to-r from-green-400 via-emerald-400 to-teal-400 bg-clip-text text-transparent">
            Share Media
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Media Name */}
          <div>
            <label className="block text-sm font-bold text-gray-400 mb-2">Media Name</label>
            <p className="text-xl font-bold text-white">{mediaName}</p>
          </div>

          {/* User Selection */}
          <div>
            <label className="block text-sm font-bold text-gray-400 mb-3">Select Users</label>
            {fetchingUsers ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-4 border-green-500 border-t-transparent mx-auto"></div>
                <p className="text-gray-400 mt-4">Loading users...</p>
              </div>
            ) : users.length === 0 ? (
              <p className="text-gray-400 text-center py-8">No users available to share with</p>
            ) : (
              <div className="max-h-64 overflow-y-auto space-y-2 border border-white/10 rounded-xl p-4 glass-effect">
                {users.map((user) => (
                  <label
                    key={user.id}
                    className="flex items-center space-x-3 p-3 rounded-xl hover:bg-white/5 cursor-pointer transition-colors border border-transparent hover:border-green-500/30"
                  >
                    <input
                      type="checkbox"
                      checked={selectedUserIds.includes(user.id)}
                      onChange={() => handleUserToggle(user.id)}
                      className="w-5 h-5 rounded border-white/20 bg-white/5 text-green-500 focus:ring-green-500 focus:ring-offset-0 focus:ring-2"
                    />
                    <div className="flex-1">
                      <p className="text-white font-medium">{user.username}</p>
                      <p className="text-gray-400 text-sm">{user.email}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Duration Selection */}
          <div>
            <label className="block text-sm font-bold text-gray-400 mb-3">Share Duration</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-3">
              {[15, 30, 60, 1440, 0].map((minutes) => {
                const label =
                  minutes === 0
                    ? 'Custom'
                    : minutes < 60
                    ? `${minutes}m`
                    : minutes === 60
                    ? '1h'
                    : `${minutes / 1440}d`
                const isSelected = minutes === 0 
                  ? isCustom 
                  : !isCustom && durationMinutes === minutes
                return (
                  <button
                    key={minutes}
                    type="button"
                    onClick={() => {
                      if (minutes > 0) {
                        setDurationMinutes(minutes)
                        setIsCustom(false)
                        setCustomDurationInput(String(minutes))
                      } else {
                        setIsCustom(true)
                        // If current value is a preset, set a default custom value
                        if ([15, 30, 60, 1440].includes(durationMinutes)) {
                          setDurationMinutes(120)
                          setCustomDurationInput('120')
                        }
                      }
                    }}
                    className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
                      isSelected
                        ? 'border-green-400 bg-green-500/20 text-green-300'
                        : 'border-white/20 bg-white/5 text-gray-300 hover:border-green-400/50 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
            {isCustom && (
              <div>
                <input
                  type="number"
                  min="1"
                  value={customDurationInput}
                  onChange={(e) => {
                    // Allow empty while typing; only digits are kept
                    const next = e.target.value
                    if (next === '') {
                      setCustomDurationInput('')
                      return
                    }
                    if (/^\d+$/.test(next)) setCustomDurationInput(next)
                  }}
                  onBlur={() => {
                    // Normalize empty/invalid to 1 on blur (not during typing)
                    const parsed = Number.parseInt(customDurationInput, 10)
                    const normalized = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1
                    setCustomDurationInput(String(normalized))
                    setDurationMinutes(normalized)
                  }}
                  className="w-full px-4 py-3 rounded-xl glass-effect border border-white/20 focus:ring-2 focus:ring-green-500 focus:border-green-500/50 transition-all outline-none text-white placeholder-gray-500"
                  placeholder="Enter minutes"
                />
              </div>
            )}
          </div>

          {/* Summary */}
          {selectedUserIds.length > 0 && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
              <p className="text-sm text-green-300">
                Media will be visible to <strong>{selectedUserIds.length}</strong> user(s) for{' '}
                <strong>{isCustom ? (customDurationInput || '0') : durationMinutes} minutes</strong>. After that time, access will be automatically revoked.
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
              disabled={loading || selectedUserIds.length === 0 || fetchingUsers}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold rounded-xl hover:shadow-lg hover:shadow-green-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Sharing...' : 'Share Media'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

