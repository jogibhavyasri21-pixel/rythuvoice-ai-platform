import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const descriptions: Record<number, string> = {
  0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Depositing rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  56: 'Freezing drizzle', 57: 'Heavy freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
  66: 'Freezing rain', 67: 'Heavy freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow',
  77: 'Snow grains', 80: 'Rain showers', 81: 'Heavy rain showers', 82: 'Violent rain showers',
  85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm with hail',
  99: 'Severe thunderstorm with hail',
}

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return NextResponse.json({ error: 'Sign in to view farm weather.' }, { status: 401 })

  const location = new URL(request.url).searchParams.get('location')?.trim().slice(0, 120) ?? ''
  if (location.length < 2) return NextResponse.json({ error: 'Enter a village, district, or city.' }, { status: 400 })

  try {
    const geocodeUrl = new URL('https://geocoding-api.open-meteo.com/v1/search')
    geocodeUrl.searchParams.set('name', location)
    geocodeUrl.searchParams.set('count', '1')
    geocodeUrl.searchParams.set('language', 'en')
    geocodeUrl.searchParams.set('format', 'json')
    const geocodeResponse = await fetch(geocodeUrl, { signal: AbortSignal.timeout(8_000), next: { revalidate: 3600 } })
    if (!geocodeResponse.ok) throw new Error('Geocoding provider unavailable')
    const geocode = await geocodeResponse.json()
    const place = geocode.results?.[0]
    if (!place || typeof place.latitude !== 'number' || typeof place.longitude !== 'number') {
      return NextResponse.json({ error: 'No matching location found. Try a nearby town or district.' }, { status: 404 })
    }

    const weatherUrl = new URL('https://api.open-meteo.com/v1/forecast')
    weatherUrl.searchParams.set('latitude', String(place.latitude))
    weatherUrl.searchParams.set('longitude', String(place.longitude))
    weatherUrl.searchParams.set('current', 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m')
    weatherUrl.searchParams.set('daily', 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,weather_code')
    weatherUrl.searchParams.set('forecast_days', '7')
    weatherUrl.searchParams.set('timezone', 'auto')
    const weatherResponse = await fetch(weatherUrl, { signal: AbortSignal.timeout(8_000), next: { revalidate: 900 } })
    if (!weatherResponse.ok) throw new Error('Forecast provider unavailable')
    const data = await weatherResponse.json()
    const current = data.current
    const daily = data.daily
    if (!current || !daily || !Array.isArray(daily.time)) throw new Error('Forecast response was incomplete')

    return NextResponse.json({
      location: [place.name, place.admin1, place.country].filter(Boolean).join(', '),
      current: {
        temperature: current.temperature_2m,
        feelsLike: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        precipitation: current.precipitation,
        windSpeed: current.wind_speed_10m,
        description: descriptions[current.weather_code] ?? 'Current conditions',
      },
      forecast: daily.time.map((date: string, index: number) => ({
        date,
        high: daily.temperature_2m_max?.[index] ?? null,
        low: daily.temperature_2m_min?.[index] ?? null,
        precipitationChance: daily.precipitation_probability_max?.[index] ?? null,
        precipitation: daily.precipitation_sum?.[index] ?? null,
        description: descriptions[daily.weather_code?.[index]] ?? 'Forecast conditions',
      })),
      source: { name: 'Open-Meteo', live: true, retrievedAt: new Date().toISOString() },
    }, { headers: { 'Cache-Control': 'private, max-age=900' } })
  } catch {
    return NextResponse.json({ error: 'Live weather is temporarily unavailable. Please try again later.' }, { status: 502 })
  }
}
