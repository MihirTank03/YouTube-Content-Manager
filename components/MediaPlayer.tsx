'use client'

import { useState, useRef, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import Watermark from './Watermark'

interface MediaPlayerProps {
  filename: string
  type: 'video' | 'audio'
  className?: string
  generatedToken?: string
  deviceId?: string
}

export default function MediaPlayer({ filename, type, className = '', generatedToken, deviceId }: MediaPlayerProps) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Refs for MSE management to avoid closure staleness
  const mseRef = useRef<MediaSource | null>(null)
  const sourceBufferRef = useRef<SourceBuffer | null>(null)
  const currentSecRef = useRef(0)
  const isFetchingRef = useRef(false)
  const abortControllerRef = useRef<AbortController | null>(null)
  const totalDurationRef = useRef<number>(0)

  // Custom UI State
  const [currentTime, setCurrentTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const togglePlay = () => {
    if (mediaRef.current) {
      if (mediaRef.current.paused) {
        mediaRef.current.play()
      } else {
        mediaRef.current.pause()
      }
    }
  }

  // Get a fresh session token
  useEffect(() => {
    if (generatedToken) return
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getSession()
      if (cancelled) return
      setAccessToken(data.session?.access_token ?? null)
    })()
    return () => { cancelled = true }
  }, [generatedToken])

  // Standard Streaming via Range Requests
  useEffect(() => {
    if (!filename || (!accessToken && !generatedToken)) return

    const mediaElement = mediaRef.current
    if (!mediaElement) return

    const streamUrl = `/api/stream?filename=${encodeURIComponent(filename)}` +
      (generatedToken ? `&token=${generatedToken}` : `&token=${accessToken}`)

    const maxPlayedTimeRef = { current: 0 }

    // Natively assign the streaming API
    mediaElement.src = streamUrl
    setLoading(false)

    const onPlayStateChange = () => setIsPlaying(!mediaElement.paused)

    // Seek Blocking Logic
    const onSeeking = () => {
      const targetTime = maxPlayedTimeRef.current
      const diff = mediaElement.currentTime - targetTime
      if (Math.abs(diff) > 2 && mediaElement.currentTime > targetTime) {
        mediaElement.currentTime = targetTime
      }
    }

    const onTimeUpdate = () => {
      if (mediaElement.currentTime > maxPlayedTimeRef.current) {
        maxPlayedTimeRef.current = mediaElement.currentTime
      }
      setCurrentTime(mediaElement.currentTime)
    }

    // For seeking logic and custom controls length
    const onLoadedMetadata = () => {
      totalDurationRef.current = mediaElement.duration || 0
    }

    mediaElement.addEventListener('play', onPlayStateChange)
    mediaElement.addEventListener('pause', onPlayStateChange)
    mediaElement.addEventListener('playing', onPlayStateChange)
    mediaElement.addEventListener('seeking', onSeeking)
    mediaElement.addEventListener('timeupdate', onTimeUpdate)
    mediaElement.addEventListener('loadedmetadata', onLoadedMetadata)

    return () => {
      mediaElement.removeEventListener('play', onPlayStateChange)
      mediaElement.removeEventListener('pause', onPlayStateChange)
      mediaElement.removeEventListener('playing', onPlayStateChange)
      mediaElement.removeEventListener('seeking', onSeeking)
      mediaElement.removeEventListener('timeupdate', onTimeUpdate)
      mediaElement.removeEventListener('loadedmetadata', onLoadedMetadata)
    }
  }, [accessToken, filename, generatedToken, deviceId, type])

  // IDM Detection & Security (Keep existing)
  useEffect(() => {
    const idmCheck = setInterval(() => {
      const integrityCheck = filename ? filename.length > 0 : false;
      if (!integrityCheck) return;
      if (document.getElementById('idm_video') || document.querySelector('div[id^="idm_"]') || (window as any).IDM) {
        if (mediaRef.current) {
          mediaRef.current.pause()
          mediaRef.current.src = ''
          setError('Download tools detected.')
        }
        clearInterval(idmCheck)
      }
    }, 1000)

    const preventAll = (e: Event) => { e.preventDefault(); e.stopPropagation(); return false }
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ['s', 'u', 'p', 'j', 'k', 'l'].includes(e.key.toLowerCase())) e.preventDefault()
      if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key === 'I')) e.preventDefault()
    }
    document.addEventListener('contextmenu', preventAll)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      clearInterval(idmCheck)
      document.removeEventListener('contextmenu', preventAll)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <div ref={containerRef} className={`relative ${className} group overflow-hidden`} onContextMenu={(e) => e.preventDefault()}>
      {type === 'video' && (
        <Watermark text="AVD" subText={`Session: ${deviceId ? deviceId.substring(0, 12) : 'Private'}`} />
      )}

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/50 rounded-lg z-20 backdrop-blur-sm">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-purple-500 border-t-transparent"></div>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/90 rounded-lg z-30 p-4 text-center">
          <p className="text-red-500 font-bold">{error}</p>
        </div>
      )}

      {type === 'video' ? (
        <video ref={mediaRef as React.RefObject<HTMLVideoElement>} className="w-full rounded-lg shadow-lg bg-black" controls controlsList="nodownload noremoteplayback" disablePictureInPicture onContextMenu={(e) => e.preventDefault()} playsInline />
      ) : (
        <div className="w-full bg-gray-900 rounded-lg p-4 flex items-center justify-between border border-gray-800">
          {/* Hidden Audio Element */}
          <audio ref={mediaRef as React.RefObject<HTMLAudioElement>} className="hidden" playsInline />

          <div className="flex items-center gap-4">
            {/* Custom Play/Pause Button */}
            <button
              onClick={togglePlay}
              className="w-12 h-12 flex items-center justify-center bg-purple-600 hover:bg-purple-700 rounded-full transition-colors focus:outline-none shadow-lg"
            >
              {isPlaying ? (
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            {/* Time Display */}
            <div className="flex flex-col">
              <span className="text-white font-mono text-xl font-bold tracking-tight">
                {formatTime(currentTime)} <span className="text-gray-500 text-sm">/ {formatTime(totalDurationRef.current || 0)}</span>
              </span>
              <span className="text-gray-500 text-[10px] uppercase tracking-widest font-semibold">Secure Audio</span>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        video::-webkit-media-controls-enclosure { overflow: hidden; }
        video::-webkit-media-controls-panel { width: calc(100% + 30px); }
        video::-internal-media-controls-download-button, video::-webkit-media-controls-download-button, audio::-webkit-media-controls-download-button { display: none !important; }
        * { -webkit-user-select: none; user-select: none; }
      `}</style>
    </div>
  )
}
