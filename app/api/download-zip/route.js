import { NextResponse } from 'next/server'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

export async function GET() {
  try {
    const zipPath = join(process.cwd(), 'public', 'ub-campusconnect.zip')
    
    if (!existsSync(zipPath)) {
      return NextResponse.json({ 
        error: 'File not found',
        path: zipPath
      }, { status: 404 })
    }

    const fileBuffer = readFileSync(zipPath)
    
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="ub-campusconnect.zip"',
        'Content-Length': fileBuffer.length.toString(),
        'Cache-Control': 'no-cache',
      },
    })
  } catch (error) {
    return NextResponse.json({ 
      error: 'Download failed',
      details: error.message 
    }, { status: 500 })
  }
}

export const dynamic = 'force-dynamic'
