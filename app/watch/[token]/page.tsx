'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { generatedLinkApi } from '@/lib/api'
import MediaPlayer from '@/components/MediaPlayer'
import toast from 'react-hot-toast'
import Link from 'next/link'

export default function WatchPage() {
    const params = useParams()
    const token = params.token as string
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [videoData, setVideoData] = useState<{
        contentId: number
        videoLink?: string
        videoName?: string
        videoFileName?: string
        audioFileName?: string
        videopresent?: string
        audiopresent?: string
        speakerName?: string
        videoDate?: string
        guruhariPresent?: string
        guruhariGoshi?: string;
        goshiLocation?: string;
        placeLocation?: string;
        deviceId: string
    } | null>(null)

    useEffect(() => {
        const validateLink = async () => {
            try {
                // 1. Get or create device ID
                let deviceId = localStorage.getItem('device_id')
                if (!deviceId) {
                    // Fallback for insecure contexts (HTTP) where crypto.randomUUID is unavailable
                    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
                        deviceId = crypto.randomUUID()
                    } else {
                        deviceId = 'device_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
                    }
                    localStorage.setItem('device_id', deviceId)
                }

                // 2. Validate and lock link
                const result = await generatedLinkApi.validateAndLockLink(token, deviceId)

                if (!result.isValid) {
                    setError(result.error || 'Invalid link')
                    return
                }

                setVideoData({
                    contentId: result.contentId!,
                    videoLink: result.videoLink,
                    videoName: result.videoName,
                    videoFileName: result.videoFileName,
                    audioFileName: result.audioFileName,
                    videopresent: result.videopresent,
                    audiopresent: result.audiopresent,
                    speakerName: result.speakerName,
                    videoDate: result.videoDate,
                    guruhariPresent: result.guruhariPresent,
                    guruhariGoshi: result.guruhariGoshi,
                    goshiLocation: result.goshiLocation,
                    placeLocation: result.placeLocation,
                    deviceId: deviceId
                })
            } catch (err: any) {
                setError(err.message || 'An error occurred')
            } finally {
                setLoading(false)
            }
        }

        if (token) {
            validateLink()
        }
    }, [token])

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen gradient-bg">
                <div className="gradient-primary rounded-full p-4 glow-effect">
                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-white border-t-transparent"></div>
                </div>
            </div>
        )
    }

    if (error || !videoData) {
        return (
            <div className="min-h-screen gradient-bg flex items-center justify-center py-12 px-4">
                <div className="text-center max-w-md mx-auto p-8 glass-effect rounded-3xl border border-white/10 shadow-2xl">
                    <div className="bg-red-500/20 rounded-full p-4 w-16 h-16 mx-auto mb-6 flex items-center justify-center border border-red-500/30">
                        <svg className="h-8 w-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
                    <p className="text-gray-400 mb-8">{error || "This link may have expired or was used on another device."}</p>
                    <Link
                        href="/login"
                        className="inline-block px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded-xl transition-all"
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
                            <div>
                                <h1 className="text-xl font-bold text-white">
                                    Shared Video
                                </h1>
                            </div>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Content */}
            <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
                <div className="glass-effect rounded-3xl shadow-2xl p-6 sm:p-8 border border-white/10">
                    <div className="mb-6">
                        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
                            {videoData.videoName || 'Video Content'}
                        </h2>

                        {/* Badges */}
                        <div className="flex flex-wrap gap-2 mb-4">
                            {videoData.videopresent === 'yes' && (
                                <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                    🎥 Video
                                </span>
                            )}
                            {videoData.audiopresent === 'yes' && (
                                <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                    🎵 Audio
                                </span>
                            )}
                            {videoData.guruhariPresent === 'yes' && (
                                <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-green-500/20 text-green-300 border border-green-500/30">
                                    ✓ Guruhari
                                </span>
                            )}
                            {videoData.guruhariGoshi === 'yes' && (
                                <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                                    📍 {videoData.goshiLocation || 'Goshi'}
                                </span>
                            )}
                        </div>

                        {/* Video Details */}
                        <div className="space-y-4 mb-6">
                            {videoData.speakerName && (
                                <div className="flex items-center text-gray-300">
                                    <svg className="h-5 w-5 mr-3 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                    <span className="font-medium">Speaker:</span>
                                    <span className="ml-2">{videoData.speakerName}</span>
                                </div>
                            )}

                            {videoData.videoDate && (
                                <div className="flex items-center text-gray-300">
                                    <svg className="h-5 w-5 mr-3 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    <span className="font-medium">Date:</span>
                                    <span className="ml-2">{new Date(videoData.videoDate).toLocaleDateString()}</span>
                                </div>
                            )}

                            {videoData.placeLocation && (
                                <div className="flex items-center text-gray-300">
                                    <svg className="h-5 w-5 mr-3 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    <span className="font-medium">Location:</span>
                                    <span className="ml-2">{videoData.placeLocation}</span>
                                </div>
                            )}

                            {videoData.goshiLocation && (
                                <div className="flex items-center text-gray-300">
                                    <svg className="h-5 w-5 mr-3 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                    </svg>
                                    <span className="font-medium">Goshi Location:</span>
                                    <span className="ml-2">{videoData.goshiLocation}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Uploaded Video Player */}
                    {videoData.videopresent === 'yes' && videoData.videoFileName && (
                        <div className="mb-8 rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10">
                            <MediaPlayer
                                filename={videoData.videoFileName}
                                type="video"
                                generatedToken={token}
                                deviceId={videoData.deviceId}
                            />
                        </div>
                    )}

                    {/* Audio Player */}
                    {videoData.audiopresent === 'yes' && videoData.audioFileName && (
                        <div className="mb-8">
                            <h3 className="text-lg font-semibold text-gray-300 mb-3">Audio Version</h3>
                            <div className="rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10 bg-black/20">
                                <MediaPlayer
                                    filename={videoData.audioFileName}
                                    type="audio"
                                    generatedToken={token}
                                    deviceId={videoData.deviceId}
                                />
                            </div>
                        </div>
                    )}

                    {/* External Link */}
                    {videoData.videoLink && (
                        <div className="mb-6">
                            <h3 className="text-lg font-semibold text-gray-300 mb-3">Watch on External Site</h3>
                            <a
                                href={videoData.videoLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center px-6 py-4 gradient-primary text-white font-bold rounded-xl shadow-2xl hover:shadow-purple-500/50 transform hover:scale-105 transition-all glow-effect w-full sm:w-auto justify-center"
                            >
                                <svg className="h-6 w-6 mr-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                                Open Video Link
                            </a>
                        </div>
                    )}

                    {(!videoData.videoLink && videoData.videopresent !== 'yes') && (
                        <div className="p-4 bg-yellow-500/20 border border-yellow-500/30 rounded-xl text-yellow-200">
                            No video source found for this content.
                        </div>
                    )}

                    <div className="mt-8 pt-6 border-t border-white/10 text-center">
                        <p className="text-sm text-gray-400">
                            This link is securely locked to your device. Please do not clear your browser data if you wish to access it again.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
