import { NextResponse } from 'next/server'

export const runtime = 'nodejs'
const languages = ['Telugu', 'Hindi', 'English', 'Tamil', 'Kannada']
const safeFallback = (message: string, language: string, crop: string) => {
  const normalized = message.toLowerCase()
  if (!normalized.trim()) return 'Please share a little more about what you have noticed in your field.'
  if (/yellow|turning yellow|పసుపు|पीले|மஞ்சள்|ಹಳದಿ/.test(normalized)) {
    return `I can help you look into the ${crop} leaves. Yellowing can have several possible causes, and I cannot confirm a diagnosis from this description alone. When did you first notice it? Are older leaves or newer leaves affected, and has the field been waterlogged recently?`
  }
  if (/rain|weather|వర్షం|बारिश|மழை|ಮಳೆ/.test(normalized)) {
    return 'I do not have a live weather provider connected, so I cannot confirm a forecast for your farm. Please check the India Meteorological Department or a trusted local forecast before making weather-sensitive decisions.'
  }
  if (/water|irrigat|నీరు|पानी|நீர்|ನೀರು/.test(normalized)) {
    return `Water needs depend on your ${crop} growth stage, soil and recent rain. Check soil moisture in the field first. What growth stage is the crop at, and when was it last irrigated?`
  }
  return `I hear you. To give more useful guidance about your farm, could you share which crop and growth stage this is, when the issue began, and what you can observe? I will treat possible causes as uncertain, not as a confirmed diagnosis. (${language} demo mode)`
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : ''
    const language = typeof body.language === 'string' && languages.includes(body.language) ? body.language : 'Telugu'
    const crop = typeof body.crop === 'string' ? body.crop.trim().slice(0, 80) : 'crop'
    const location = typeof body.location === 'string' ? body.location.trim().slice(0, 120) : ''
    if (!message) return NextResponse.json({ error: 'Please enter a question before sending.' }, { status: 400 })

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) return NextResponse.json({ reply: safeFallback(message, language, crop), mode: 'demo', provider: 'safe-fallback' })

    const prompt = `You are RythuVoice, a cautious multilingual agricultural guide for smallholder farmers in India. Respond simply in ${language}. Current crop: ${crop}. Location provided by farmer: ${location || 'not provided'}. Never claim a diagnosis is confirmed from incomplete information. Ask concise clarifying questions before specific advice. Never recommend chemical mixtures or pesticide dosages. Do not invent live weather, market prices, schemes, statistics or sources. Encourage a local agricultural expert for severe crop problems. Farmer asks: ${message}`
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.35, maxOutputTokens: 360 } }),
      signal: AbortSignal.timeout(18000),
    })
    if (!response.ok) return NextResponse.json({ reply: safeFallback(message, language, crop), mode: 'demo', warning: 'AI provider unavailable; safe demo response shown.' })
    const data = await response.json()
    const reply = data?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? '').join('').trim()
    if (!reply) throw new Error('Empty assistant response')
    return NextResponse.json({ reply, mode: 'gemini' })
  } catch {
    return NextResponse.json({ error: 'The assistant could not process this request. Please try again.' }, { status: 500 })
  }
}
