import { generateText } from 'ai'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const supportedCrops = new Set(['Paddy', 'Mango', 'Chilli', 'Cotton', 'Other'])
const safeGuidance: Record<string, string> = {
  Telugu: 'ఈ లక్షణాలకు అనేక కారణాలు ఉండవచ్చు; ఈ సమాచారం ఖచ్చితమైన నిర్ధారణ కాదు. నీటి పరిస్థితి, పాత మరియు కొత్త ఆకుల మధ్య తేడాలు గమనించండి. సమస్య పెరిగితే స్థానిక వ్యవసాయ అధికారిని సంప్రదించండి.',
  Hindi: 'इन लक्षणों के कई कारण हो सकते हैं; यह पक्का निदान नहीं है। खेत में पानी की स्थिति और पुरानी व नई पत्तियों के अंतर पर ध्यान दें। समस्या बढ़े तो स्थानीय कृषि अधिकारी से सलाह लें।',
  English: 'These symptoms can have several possible causes; this is not a diagnosis. Check field water conditions and compare older and newer leaves. Contact a local agriculture officer if the problem worsens.',
  Tamil: 'இந்த அறிகுறிகளுக்கு பல காரணங்கள் இருக்கலாம்; இது உறுதியான நோயறிதல் அல்ல. வயலில் நீர் நிலை மற்றும் பழைய, புதிய இலைகளின் வேறுபாட்டைக் கவனியுங்கள். பிரச்சனை அதிகரித்தால் உள்ளூர் வேளாண்மை அதிகாரியை அணுகுங்கள்.',
  Kannada: 'ಈ ಲಕ್ಷಣಗಳಿಗೆ ಹಲವು ಕಾರಣಗಳಿರಬಹುದು; ಇದು ಖಚಿತ ರೋಗನಿರ್ಣಯವಲ್ಲ. ಹೊಲದ ನೀರಿನ ಸ್ಥಿತಿಯನ್ನು ಮತ್ತು ಹಳೆಯ ಹಾಗೂ ಹೊಸ ಎಲೆಗಳ ವ್ಯತ್ಯಾಸವನ್ನು ಗಮನಿಸಿ. ಸಮಸ್ಯೆ ಹೆಚ್ಚಾದರೆ ಸ್ಥಳೀಯ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
}

export async function POST(request: Request) {
  let responseLanguage = 'English'
  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Crop and symptoms are required.' }, { status: 400 })
    }

    const input = body as Record<string, unknown>
    const crop = typeof input.crop === 'string' ? input.crop.trim() : ''
    const symptoms = typeof input.symptoms === 'string' ? input.symptoms.trim().slice(0, 1200) : ''
    responseLanguage = typeof input.language === 'string' && input.language in safeGuidance
      ? input.language
      : 'English'
    if (!supportedCrops.has(crop) || symptoms.length < 8) {
      return NextResponse.json({ error: 'Choose a supported crop and describe at least 8 characters of symptoms.' }, { status: 400 })
    }
    if (input.demoMode === true) {
      return NextResponse.json({ assessment: safeGuidance[responseLanguage], source: 'safe-demo', diagnostic: false })
    }
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) return NextResponse.json({ error: 'Sign in to review crop symptoms.' }, { status: 401 })

    const result = await generateText({
      model: 'google/gemini-3.8-flash',
      temperature: 0.25,
      maxOutputTokens: 300,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(18_000),
      prompt: `You are a cautious agricultural information guide for smallholder farmers in India. Respond simply in ${responseLanguage}. Crop: ${crop}. Observed symptoms: ${symptoms}. Give only a few possible non-diagnostic causes and safe observation steps. Do not claim certainty, prescribe pesticides, give chemical mixtures or dosages, or suggest treatment without adequate context. Recommend a local agriculture officer for worsening or severe symptoms. State clearly that this is preliminary guidance, not a confirmed diagnosis.`,
    })
    const assessment = result.text.trim()
    if (!assessment) throw new Error('Empty assessment response')
    return NextResponse.json({ assessment, source: 'ai-gateway', diagnostic: false })
  } catch {
    return NextResponse.json({
      assessment: safeGuidance[responseLanguage],
      source: 'safe-fallback',
      diagnostic: false,
      warning: 'AI guidance is unavailable; general observation advice is shown.',
    })
  }
}
