import { generateSpeech } from 'ai'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { knowledgeArticles } from '@/lib/knowledge'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const languageCodes = new Set(['te-IN', 'hi-IN', 'en-IN', 'ta-IN', 'kn-IN'])

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Text and language are required.' }, { status: 400 })
    }

    const input = body as Record<string, unknown>
    const text = typeof input.text === 'string' ? input.text.trim() : ''
    const language = typeof input.language === 'string' ? input.language : ''
    const isDemoArticle = input.demoMode === true && knowledgeArticles.some(article => article.speechText === text)
    if (!text || text.length > 2400 || !languageCodes.has(language)) {
      return NextResponse.json({ error: 'Provide a short passage and a supported language.' }, { status: 400 })
    }
    if (!isDemoArticle) {
      const session = await auth.api.getSession({ headers: await headers() })
      if (!session?.user) return NextResponse.json({ error: 'Sign in to use spoken playback.' }, { status: 401 })
    }

    const result = await generateSpeech({
      model: 'google/gemini-3.8-flash-tts',
      text,
      voice: 'Kore',
      instructions: 'Speak clearly and warmly at a slow, easy-to-follow pace for a farmer listening on a mobile phone. Preserve the language and pronunciation of the supplied text; do not translate it.',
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
  } catch (error) {
    const needsBilling = error instanceof Error && /credit card|payment method|billing/i.test(error.message)
    return NextResponse.json({
      error: needsBilling
        ? 'Voice playback needs AI Gateway billing enabled for this Vercel team. Add a payment method in AI Gateway settings, then try again.'
        : 'Spoken playback is temporarily unavailable. Please try again later.',
    }, { status: 503 })
  }
}
