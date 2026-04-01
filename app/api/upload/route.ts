import { NextResponse } from 'next/server'
import { writeFile } from 'fs/promises'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'nodejs'

function getEnv(name: string) {
    const v = process.env[name]
    return v && v.length > 0 ? v : undefined
}

export async function POST(req: Request) {
    try {
        // Basic auth check using request headers if needed, 
        // but usually uploading is done by admin.
        // For now, we will trust the client to be admin as the UI enforces it,
        // or we can verify auth header if provided.

        const filenameHeader = req.headers.get('x-file-name')
        if (!filenameHeader) {
            return NextResponse.json({ success: false, message: 'Missing X-File-Name header' }, { status: 400 })
        }

        const originalFilename = decodeURIComponent(filenameHeader)
        const contentType = req.headers.get('content-type') || 'application/octet-stream'

        const bytes = await req.arrayBuffer()
        const buffer = Buffer.from(bytes)

        const isVideo = contentType.startsWith('video/')
        const isAudio = contentType.startsWith('audio/')

        // If it's neither, we can guess based on extension
        if (!isVideo && !isAudio && !originalFilename.match(/\.(mp4|webm|mkv|mp3|wav|ogg)$/i)) {
            return NextResponse.json({ success: false, message: 'Invalid file type' }, { status: 400 })
        }

        const isProbablyVideo = isVideo || !!originalFilename.match(/\.(mp4|webm|mkv)$/i)
        const type = isProbablyVideo ? 'video' : 'audio'
        // Save directly to the public folder so Next.js serves them statically
        const folder = path.join(process.cwd(), 'public', type)
        const ext = path.extname(originalFilename) || (isProbablyVideo ? '.mp4' : '.mp3')
        const filename = `${uuidv4()}${ext}`
        const filepath = path.join(folder, filename)

        // Ensure the folder exists
        const fs = require('fs')
        if (!fs.existsSync(folder)) {
            fs.mkdirSync(folder, { recursive: true });
        }

        await writeFile(filepath, buffer)

        return NextResponse.json({ success: true, filename, type, size: bytes.byteLength })
    } catch (error: any) {
        console.error('Upload Error:', error)
        return NextResponse.json({ success: false, message: error.message || 'Upload failed' }, { status: 500 })
    }
}
