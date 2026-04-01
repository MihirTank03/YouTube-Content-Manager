import { NextResponse } from 'next/server'
import path from 'path'
import fs from 'fs'

export const runtime = 'nodejs'

export async function GET(req: Request) {
    const url = new URL(req.url)
    const filename = url.searchParams.get('filename')

    if (!filename) {
        return NextResponse.json({ error: 'Missing filename' }, { status: 400 })
    }

    const isVideo = ['.mp4', '.webm', '.mkv'].includes(path.extname(filename).toLowerCase())
    const type = isVideo ? 'video' : 'audio'
    // Fetch from the public folder where uploads go
    const filepath = path.join(process.cwd(), 'public', type, filename)

    if (!fs.existsSync(filepath)) {
        return NextResponse.json({ error: 'File not found locally' }, { status: 404 })
    }

    const fileStat = await fs.promises.stat(filepath)
    const fileSize = fileStat.size
    const range = req.headers.get('range')

    const headers = new Headers()
    headers.set('X-Content-Type-Options', 'nosniff')
    headers.set('Access-Control-Allow-Origin', '*')
    headers.set('Cache-Control', 'no-store, no-cache, private')
    headers.set('Content-Type', isVideo ? 'video/mp4' : 'audio/mpeg')

    let start = 0
    let end = fileSize - 1
    let status = 200

    if (range) {
        const parts = range.replace(/bytes=/, '').split('-')
        start = parseInt(parts[0], 10)
        end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1
        status = 206

        headers.set('Content-Range', `bytes ${start}-${end}/${fileSize}`)
        headers.set('Accept-Ranges', 'bytes')
    }

    headers.set('Content-Length', (end - start + 1).toString())

    const nodeStream = fs.createReadStream(filepath, { start, end })
    const webStream = new ReadableStream({
        start(controller) {
            nodeStream.on('data', (chunk: any) => controller.enqueue(chunk))
            nodeStream.on('end', () => controller.close())
            nodeStream.on('error', (err: Error) => controller.error(err))
        },
        cancel() {
            nodeStream.destroy()
        }
    })

    return new NextResponse(webStream, { status, headers })
}
