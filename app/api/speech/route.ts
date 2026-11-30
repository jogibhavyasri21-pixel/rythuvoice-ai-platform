import { generateSpeech } from 'ai'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const languageCodes = new Set(['te-IN', 'hi-IN', 'en-IN', 'ta-IN', 'kn-IN'])

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: 'Sign in to use spoken playback.' }, { status: 401 })
  }

  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Text and language are required.' }, { status: 400 })
    }

    const input = body as Record<string, unknown>
    const text = typeof input.text === 'string' ? input.text.trim() : ''
    const language = typeof input.language === 'string' ? input.language : ''
    if (!text || text.length > 2400 || !languageCodes.has(language)) {
      return NextResponse.json({ error: 'Provide a short passage and a supported language.' }, { status: 400 })
    }

    const result = await generateSpeech({
      model: 'google/gemini-3.8-flash-tts',
      text,
      voice: 'Kore',
      instructions: 'Speak clearly and warmly at a slow, easy-to-follow pace for a farmer listening on a mobile phone.',
      outputFormat: 'wav',
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(25_000),
    })

    return new Response(Buffer.from(result.audio.uint8Array), {
      headers: {
        'Content-Type': result.audio.mediaType || 'audio/wav',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Spoken playback is temporarily unavailable.' }, { status: 503 })
  }
}
