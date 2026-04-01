'use client'

import { useState, useEffect } from 'react'

interface WatermarkProps {
    text: string
    subText?: string
}

export default function Watermark({ text, subText }: WatermarkProps) {
    const [position, setPosition] = useState({ top: '10%', left: '10%' })
    const [opacity, setOpacity] = useState(0.4)

    useEffect(() => {
        // Move watermark randomly every 5 seconds to prevent cropping
        const interval = setInterval(() => {
            const randomTop = Math.floor(Math.random() * 80) + 10 // 10% to 90%
            const randomLeft = Math.floor(Math.random() * 60) + 10 // 10% to 70%
            setPosition({ top: `${randomTop}%`, left: `${randomLeft}%` })

            // Slight opacity fluctuation
            setOpacity(0.3 + Math.random() * 0.3)
        }, 5000)

        return () => clearInterval(interval)
    }, [])

    return (
        <div
            className="absolute z-50 pointer-events-none select-none flex flex-col items-start px-4 py-2 rounded-lg bg-black/10 backdrop-blur-[1px] border border-white/5"
            style={{
                top: position.top,
                left: position.left,
                opacity: opacity,
                transition: 'all 2000ms ease-in-out',
                transform: 'rotate(-5deg)'
            }}
        >
            <span className="text-white/80 font-bold text-lg whitespace-nowrap drop-shadow-md">
                {text}
            </span>
            {subText && (
                <span className="text-white/60 text-xs font-mono mt-1 drop-shadow-sm">
                    {subText}
                </span>
            )}
            <span className="text-white/40 text-[10px] grid grid-cols-2 gap-x-2 mt-1">
                <span>{new Date().toLocaleDateString()}</span>
                <span>{new Date().toLocaleTimeString()}</span>
            </span>
        </div>
    )
}
