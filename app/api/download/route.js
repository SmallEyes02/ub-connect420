import { NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

export async function GET(request) {
  try {
    const zipPath = '/tmp/ub-campusconnect-latest.zip'
    
    // Check if file exists
    if (!fs.existsSync(zipPath)) {
      return NextResponse.json({ 
        error: 'File not found',
        message: 'Please contact support to regenerate the download file' 
      }, { status: 404 })
    }

    // Read the file
    const fileBuffer = fs.readFileSync(zipPath)
    
    // Return file with proper headers
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="ub-campusconnect.zip"',
        'Content-Length': fileBuffer.length.toString(),
      },
    })
  } catch (error) {
    console.error('Download error:', error)
    return NextResponse.json({ 
      error: 'Failed to download file',
      details: error.message 
    }, { status: 500 })
  }
}
