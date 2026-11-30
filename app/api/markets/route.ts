import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const commodities: Record<string, string> = {
  Paddy: 'Paddy', Mango: 'Mango', Chilli: 'Chilli', Cotton: 'Cotton',
}
const resourceId = '9ef84268-d588-465a-a308-a864a43d0070'

function getField(record: Record<string, unknown>, ...keys: string[]) {
  for (const key of keys) {
    const value = record[key] ?? Object.entries(record).find(([name]) => name.replaceAll('_', '').replaceAll(' ', '').toLowerCase() === key.replaceAll('_', '').replaceAll(' ', '').toLowerCase())?.[1]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return null
}

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Sign in to view mandi prices.' }, { status: 401 })

  const params = new URL(request.url).searchParams
  const crop = params.get('crop') ?? ''
  const location = params.get('location')?.trim().slice(0, 120) ?? ''
  if (!commodities[crop]) return NextResponse.json({ error: 'Choose a supported crop.' }, { status: 400 })

  const apiKey = process.env.DATA_GOV_IN_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Live mandi rates are not configured yet. Sample figures are shown for demonstration only.' }, { status: 503 })

  try {
    const apiUrl = new URL(`https://api.data.gov.in/resource/${resourceId}`)
    apiUrl.searchParams.set('api-key', apiKey)
    apiUrl.searchParams.set('format', 'json')
    apiUrl.searchParams.set('limit', '40')
    apiUrl.searchParams.set('filters[Commodity]', commodities[crop])
    const state = location.split(',').at(-1)?.trim()
    if (state && state.length >= 3 && state.length <= 80) apiUrl.searchParams.set('filters[State]', state)

    const response = await fetch(apiUrl, { signal: AbortSignal.timeout(10_000), next: { revalidate: 1800 } })
    if (!response.ok) throw new Error('Government market-data provider unavailable')
    const data = await response.json()
    const records = (Array.isArray(data.records) ? data.records : [])
      .map((record: Record<string, unknown>) => ({
        market: String(getField(record, 'Market') ?? 'Market not listed'),
        district: String(getField(record, 'District') ?? ''),
        state: String(getField(record, 'State') ?? ''),
        commodity: String(getField(record, 'Commodity') ?? commodities[crop]),
        variety: String(getField(record, 'Variety') ?? ''),
        date: String(getField(record, 'Arrival_Date', 'Arrival Date', 'Date') ?? ''),
        minPrice: Number(getField(record, 'Min_Price', 'Min Price')),
        maxPrice: Number(getField(record, 'Max_Price', 'Max Price')),
        modalPrice: Number(getField(record, 'Modal_Price', 'Modal Price')),
      }))
      .filter((record: { modalPrice: number }) => Number.isFinite(record.modalPrice) && record.modalPrice > 0)

    return NextResponse.json({
      crop,
      records,
      source: { name: 'AGMARKNET · data.gov.in', live: true, retrievedAt: new Date().toISOString() },
    }, { headers: { 'Cache-Control': 'private, max-age=1800' } })
  } catch {
    return NextResponse.json({ error: 'Official market rates are temporarily unavailable. Please try again later.' }, { status: 502 })
  }
}
