import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { farmRecords } from '@/lib/db/schema'
import { defaultFarmRecords, type FarmRecords } from '@/lib/farm-store'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
const allowedKeys = new Set(Object.keys(defaultFarmRecords))
const languages = ['te-IN', 'hi-IN', 'en-IN', 'ta-IN', 'kn-IN']

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  return session?.user?.id ?? null
}

export async function GET() {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Sign in to access farm records.' }, { status: 401 })

  try {
    const [record] = await db.select({ data: farmRecords.recordJson })
      .from(farmRecords)
      .where(eq(farmRecords.userId, userId))
      .limit(1)
    return NextResponse.json(record?.data ?? defaultFarmRecords)
  } catch {
    return NextResponse.json({ error: 'Could not load farm records.' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  const userId = await getUserId()
  if (!userId) return NextResponse.json({ error: 'Sign in to save farm records.' }, { status: 401 })

  try {
    if (Number(request.headers.get('content-length') || 0) > 64_000) return NextResponse.json({ error: 'Farm update is too large.' }, { status: 413 })
    const body: unknown = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'A farm record object is required.' }, { status: 400 })
    const patch = body as Record<string, unknown>
    for (const key of Object.keys(patch)) if (!allowedKeys.has(key)) return NextResponse.json({ error: `Unsupported farm record: ${key}` }, { status: 400 })
    if ('farmName' in patch && (typeof patch.farmName !== 'string' || patch.farmName.length > 100)) return NextResponse.json({ error: 'Farm name must be under 100 characters.' }, { status: 400 })
    if ('location' in patch && (typeof patch.location !== 'string' || patch.location.length > 160)) return NextResponse.json({ error: 'Location must be under 160 characters.' }, { status: 400 })
    if ('expenses' in patch && (typeof patch.expenses !== 'number' || !Number.isFinite(patch.expenses) || patch.expenses < 0 || patch.expenses > 100_000_000)) return NextResponse.json({ error: 'Enter a valid, non-negative expense amount.' }, { status: 400 })
    if ('lang' in patch && !languages.includes(String(patch.lang))) return NextResponse.json({ error: 'Unsupported language.' }, { status: 400 })
    if ('textSize' in patch && (typeof patch.textSize !== 'number' || patch.textSize < 14 || patch.textSize > 22)) return NextResponse.json({ error: 'Text size must be between 14 and 22.' }, { status: 400 })
    if ('contrast' in patch && typeof patch.contrast !== 'boolean') return NextResponse.json({ error: 'Contrast setting must be a boolean.' }, { status: 400 })
    if ('alertsOn' in patch && typeof patch.alertsOn !== 'boolean') return NextResponse.json({ error: 'Notification setting must be a boolean.' }, { status: 400 })
    if ('soilPh' in patch && (typeof patch.soilPh !== 'string' || (patch.soilPh !== '' && (!/^[0-9]{1,2}(?:\.[0-9]{1,2})?$/.test(patch.soilPh) || Number(patch.soilPh) > 14)))) return NextResponse.json({ error: 'Soil pH must be between 0 and 14.' }, { status: 400 })
    if ('soilType' in patch && (typeof patch.soilType !== 'string' || !['', 'Clay', 'Loam', 'Sandy', 'Silt', 'Not sure'].includes(patch.soilType))) return NextResponse.json({ error: 'Choose a supported soil type.' }, { status: 400 })
    if ('soilResult' in patch && (typeof patch.soilResult !== 'string' || patch.soilResult.length > 1000)) return NextResponse.json({ error: 'Soil guidance must be under 1000 characters.' }, { status: 400 })
    if ('reminders' in patch && (!Array.isArray(patch.reminders) || patch.reminders.length > 100 || patch.reminders.some(value => typeof value !== 'string' || value.length > 200))) return NextResponse.json({ error: 'Reminders must be at most 100 short text entries.' }, { status: 400 })
    if ('notes' in patch && (!Array.isArray(patch.notes) || patch.notes.length > 300 || patch.notes.some(value => !value || typeof value !== 'object' || typeof (value as { text?: unknown }).text !== 'string' || (value as { text: string }).text.length > 1000 || typeof (value as { id?: unknown }).id !== 'string' || typeof (value as { date?: unknown }).date !== 'string'))) return NextResponse.json({ error: 'Diary entries must have a short text, id and date.' }, { status: 400 })

    const next = await db.transaction(async transaction => {
      const [current] = await transaction.select({ data: farmRecords.recordJson })
        .from(farmRecords)
        .where(eq(farmRecords.userId, userId))
        .limit(1)
      const merged = { ...defaultFarmRecords, ...current?.data, ...patch } as FarmRecords
      await transaction.insert(farmRecords)
        .values({ userId, recordJson: merged })
        .onConflictDoUpdate({
          target: farmRecords.userId,
          set: { recordJson: merged, updatedAt: new Date() },
        })
      return merged
    })

    return NextResponse.json({ ok: true, data: next })
  } catch {
    return NextResponse.json({ error: 'Could not save farm records.' }, { status: 500 })
  }
}
