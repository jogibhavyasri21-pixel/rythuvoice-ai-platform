import { generateText } from 'ai'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

export const runtime = 'nodejs'
const languages = ['Telugu', 'Hindi', 'English', 'Tamil', 'Kannada'] as const

type ReplyType = 'empty' | 'yellow' | 'weather' | 'water' | 'other'

const replies: Record<(typeof languages)[number], Record<ReplyType, string>> = {
  Telugu: {
    empty: 'దయచేసి మీ పొలంలో గమనించిన విషయం గురించి కొంచెం వివరంగా చెప్పండి.',
    yellow: 'ఆకులు పసుపు రంగులోకి మారడానికి అనేక కారణాలు ఉండవచ్చు. ఈ వివరాలతో ఖచ్చితమైన నిర్ధారణ చేయలేను. ఇది ఎప్పుడు మొదలైంది? పాత ఆకులకా, కొత్త ఆకులకా ఎక్కువగా కనిపిస్తోంది? పొలంలో నీరు నిలిచిందా?',
    weather: 'మీ పొలానికి ప్రత్యక్ష వాతావరణ సేవను అనుసంధానించలేదు, కాబట్టి వర్ష సూచనను నిర్ధారించలేను. వాతావరణంపై ఆధారపడే పనులకు ముందు భారత వాతావరణ శాఖ లేదా నమ్మకమైన స్థానిక సూచనను చూడండి.',
    water: 'నీటి అవసరం పంట దశ, నేల, ఇటీవలి వర్షంపై ఆధారపడి ఉంటుంది. ముందుగా పొలంలోని నేల తేమను పరిశీలించండి. పంట ప్రస్తుతం ఏ దశలో ఉంది? చివరిసారిగా ఎప్పుడు నీరు పెట్టారు?',
    other: 'మీ సమస్యను బాగా అర్థం చేసుకోవడానికి పంట పేరు, పెరుగుదల దశ, సమస్య ఎప్పుడు మొదలైంది, మీరు గమనించిన లక్షణాలు చెప్పగలరా? ఇవి సాధ్యమైన కారణాలు మాత్రమే; నిర్ధారిత వ్యాధి నిర్ధారణ కాదు.',
  },
  Hindi: {
    empty: 'कृपया खेत में आपने क्या देखा, इसके बारे में थोड़ा और बताइए।',
    yellow: 'पत्तियों के पीले होने के कई कारण हो सकते हैं। केवल इस विवरण से पक्का निदान नहीं किया जा सकता। यह कब शुरू हुआ? पुरानी पत्तियाँ प्रभावित हैं या नई, और क्या खेत में पानी रुका है?',
    weather: 'आपके खेत के लिए लाइव मौसम सेवा जुड़ी नहीं है, इसलिए मैं बारिश का पूर्वानुमान पक्का नहीं बता सकता। मौसम पर निर्भर काम से पहले भारत मौसम विज्ञान विभाग या भरोसेमंद स्थानीय पूर्वानुमान देखें।',
    water: 'पानी की जरूरत फसल की अवस्था, मिट्टी और हाल की बारिश पर निर्भर करती है। पहले खेत की मिट्टी की नमी जाँचें। फसल अभी किस अवस्था में है और आखिरी सिंचाई कब हुई थी?',
    other: 'बेहतर मदद के लिए फसल, उसकी अवस्था, समस्या कब शुरू हुई और आपने क्या लक्षण देखे, बताइए। ये संभावित कारण हैं, पक्का निदान नहीं।',
  },
  English: {
    empty: 'Please share a little more about what you noticed in your field.',
    yellow: 'Yellowing can have several possible causes, and I cannot confirm a diagnosis from this description alone. When did you first notice it? Are older leaves or newer leaves affected, and has the field been waterlogged recently?',
    weather: 'I do not have a live weather provider connected, so I cannot confirm a forecast for your farm. Please check the India Meteorological Department or a trusted local forecast before making weather-sensitive decisions.',
    water: 'Water needs depend on crop growth stage, soil and recent rain. Check soil moisture in the field first. What growth stage is the crop at, and when was it last irrigated?',
    other: 'To give more useful guidance, could you share which crop and growth stage this is, when the issue began, and what you can observe? I will treat possible causes as uncertain, not as a confirmed diagnosis.',
  },
  Tamil: {
    empty: 'உங்கள் வயலில் என்ன கவனித்தீர்கள் என்பதைச் சற்று விரிவாகச் சொல்லுங்கள்.',
    yellow: 'இலைகள் மஞ்சளாவதற்கு பல காரணங்கள் இருக்கலாம். இந்த விளக்கத்தை மட்டும் வைத்து உறுதியான நோயறிதல் செய்ய முடியாது. இது எப்போது தொடங்கியது? பழைய இலைகளா, புதிய இலைகளா பாதிக்கப்பட்டுள்ளன? வயலில் தண்ணீர் தேங்கியுள்ளதா?',
    weather: 'உங்கள் வயலுக்கான நேரடி வானிலைச் சேவை இணைக்கப்படவில்லை; எனவே மழை முன்னறிவிப்பை உறுதிப்படுத்த முடியாது. வானிலையைச் சார்ந்த முடிவுகளுக்கு முன் இந்திய வானிலை ஆய்வு மையம் அல்லது நம்பகமான உள்ளூர் முன்னறிவிப்பைப் பாருங்கள்.',
    water: 'நீர் தேவை பயிரின் வளர்ச்சி நிலை, மண் மற்றும் சமீபத்திய மழையைப் பொறுத்தது. முதலில் வயல் மண்ணின் ஈரத்தைச் சரிபாருங்கள். பயிர் எந்த நிலையில் உள்ளது, கடைசியாக எப்போது நீர் பாய்ச்சினீர்கள்?',
    other: 'சிறப்பாக உதவ பயிர், அதன் வளர்ச்சி நிலை, பிரச்சனை எப்போது தொடங்கியது, நீங்கள் கவனித்த அறிகுறிகள் ஆகியவற்றைப் பகிர முடியுமா? இவை சாத்தியமான காரணங்கள் மட்டுமே; உறுதியான நோயறிதல் அல்ல.',
  },
  Kannada: {
    empty: 'ನಿಮ್ಮ ಹೊಲದಲ್ಲಿ ಏನು ಗಮನಿಸಿದ್ದೀರಿ ಎಂಬುದನ್ನು ಸ್ವಲ್ಪ ವಿವರವಾಗಿ ತಿಳಿಸಿ.',
    yellow: 'ಎಲೆಗಳು ಹಳದಿಯಾಗಲು ಹಲವು ಕಾರಣಗಳಿರಬಹುದು. ಈ ವಿವರಣೆಯಿಂದ ಮಾತ್ರ ಖಚಿತ ರೋಗನಿರ್ಣಯ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ಇದು ಯಾವಾಗ ಆರಂಭವಾಯಿತು? ಹಳೆಯ ಎಲೆಗಳೋ ಹೊಸ ಎಲೆಗಳೋ ಹೆಚ್ಚು ಬಾಧಿತವಾಗಿವೆ? ಹೊಲದಲ್ಲಿ ನೀರು ನಿಂತಿದೆಯೇ?',
    weather: 'ನಿಮ್ಮ ಹೊಲಕ್ಕೆ ನೇರ ಹವಾಮಾನ ಸೇವೆ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ, ಆದ್ದರಿಂದ ಮಳೆ ಮುನ್ಸೂಚನೆಯನ್ನು ಖಚಿತಪಡಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ಹವಾಮಾನಕ್ಕೆ ಸಂಬಂಧಿಸಿದ ನಿರ್ಧಾರಕ್ಕೂ ಮೊದಲು ಭಾರತೀಯ ಹವಾಮಾನ ಇಲಾಖೆ ಅಥವಾ ನಂಬಲರ್ಹ ಸ್ಥಳೀಯ ಮುನ್ಸೂಚನೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
    water: 'ನೀರಿನ ಅಗತ್ಯವು ಬೆಳೆಯ ಹಂತ, ಮಣ್ಣು ಮತ್ತು ಇತ್ತೀಚಿನ ಮಳೆಯ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿದೆ. ಮೊದಲು ಹೊಲದ ಮಣ್ಣಿನ ತೇವಾಂಶವನ್ನು ಪರಿಶೀಲಿಸಿ. ಬೆಳೆ ಯಾವ ಹಂತದಲ್ಲಿದೆ ಮತ್ತು ಕೊನೆಯ ಬಾರಿ ಯಾವಾಗ ನೀರು ಹಾಯಿಸಿದ್ದೀರಿ?',
    other: 'ಉತ್ತಮವಾಗಿ ಸಹಾಯ ಮಾಡಲು ಬೆಳೆ, ಅದರ ಬೆಳವಣಿಗೆಯ ಹಂತ, ಸಮಸ್ಯೆ ಯಾವಾಗ ಆರಂಭವಾಯಿತು ಮತ್ತು ನೀವು ಗಮನಿಸಿದ ಲಕ್ಷಣಗಳನ್ನು ತಿಳಿಸಬಹುದೇ? ಇವು ಸಾಧ್ಯವಾದ ಕಾರಣಗಳು ಮಾತ್ರ, ಖಚಿತ ರೋಗನಿರ್ಣಯವಲ್ಲ.',
  },
}

function safeFallback(message: string, language: (typeof languages)[number]) {
  const normalized = message.toLowerCase()
  if (!normalized.trim()) return replies[language].empty
  if (/yellow|turning yellow|పసుపు|पीले|மஞ்சள்|ಹಳದಿ/.test(normalized)) return replies[language].yellow
  if (/rain|weather|వర్షం|बारिश|மழை|ಮಳೆ/.test(normalized)) return replies[language].weather
  if (/water|irrigat|నీరు|पानी|நீர்|ನೀರು/.test(normalized)) return replies[language].water
  return replies[language].other
}

export async function POST(request: Request) {
  let message = ''
  let language: (typeof languages)[number] = 'Telugu'
  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'A message is required.' }, { status: 400 })
    const input = body as Record<string, unknown>
    message = typeof input.message === 'string' ? input.message.trim().slice(0, 2000) : ''
    language = typeof input.language === 'string' && languages.includes(input.language as (typeof languages)[number])
      ? input.language as (typeof languages)[number]
      : 'Telugu'
    const crop = typeof input.crop === 'string' ? input.crop.trim().slice(0, 80) : 'crop'
    const location = typeof input.location === 'string' ? input.location.trim().slice(0, 120) : ''
    if (!message) return NextResponse.json({ error: replies[language].empty }, { status: 400 })

    if (input.demoMode === true) return NextResponse.json({ reply: safeFallback(message, language), mode: 'demo', provider: 'safe-fallback' })
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) return NextResponse.json({ error: 'Sign in to use the farm assistant.' }, { status: 401 })

    const prompt = `You are RythuVoice, a cautious multilingual agricultural guide for smallholder farmers in India. Respond simply in ${language}. Current crop: ${crop}. Location provided by farmer: ${location || 'not provided'}. Never claim a diagnosis is confirmed from incomplete information. Ask concise clarifying questions before specific advice. Never recommend chemical mixtures or pesticide dosages. Do not invent live weather, market prices, schemes, statistics or sources. Encourage a local agricultural expert for severe crop problems. Farmer asks: ${message}`
    const result = await generateText({
      model: 'google/gemini-3.8-flash',
      prompt,
      temperature: 0.35,
      maxOutputTokens: 360,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(18_000),
    })
    const reply = result.text.trim()
    if (!reply) throw new Error('Empty assistant response')
    return NextResponse.json({ reply, mode: 'ai-gateway' })
  } catch {
    return NextResponse.json({ reply: safeFallback(message, language), mode: 'fallback', warning: 'AI provider unavailable; safe fallback guidance shown.' })
  }
}
