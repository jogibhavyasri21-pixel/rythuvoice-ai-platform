import { chmodSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export type FarmRecords = {
  farmName: string
  location: string
  expenses: number
  lang: string
  contrast: boolean
  textSize: number
  alertsOn: boolean
  reminders: string[]
  notes: { id: string; text: string; date: string }[]
}

export const defaultFarmRecords: FarmRecords = {
  farmName: 'Ramesh Farm',
  location: 'Guntur, Andhra Pradesh',
  expenses: 24800,
  lang: 'te-IN',
  contrast: false,
  textSize: 16,
  alertsOn: true,
  reminders: ['Check paddy for stem borer · Tomorrow', 'Mango orchard irrigation · 28 June'],
  notes: [
    { id: 'one', text: 'Checked paddy leaves for pests', date: 'Today' },
    { id: 'two', text: 'Watered North field', date: 'Yesterday' },
  ],
}

const dataDirectory = path.join(process.cwd(), '.data')
mkdirSync(dataDirectory, { recursive: true, mode: 0o700 })
chmodSync(dataDirectory, 0o700)
const databasePath = path.join(dataDirectory, 'rythuvoice.sqlite')
const database = new DatabaseSync(databasePath)
chmodSync(databasePath, 0o600)
database.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000; CREATE TABLE IF NOT EXISTS farm_records (id INTEGER PRIMARY KEY CHECK (id = 1), record_json TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)')
const defaultRecord = database.prepare('INSERT OR IGNORE INTO farm_records (id, record_json) VALUES (1, ?)')
const readRecord = database.prepare('SELECT record_json FROM farm_records WHERE id = 1')
const updateRecord = database.prepare('INSERT INTO farm_records (id, record_json, updated_at) VALUES (1, ?, CURRENT_TIMESTAMP) ON CONFLICT(id) DO UPDATE SET record_json = excluded.record_json, updated_at = CURRENT_TIMESTAMP')
defaultRecord.run(JSON.stringify(defaultFarmRecords))

export function readFarmRecords(): FarmRecords {
  const row = readRecord.get() as { record_json: string } | undefined
  if (!row) return defaultFarmRecords
  try { return { ...defaultFarmRecords, ...JSON.parse(row.record_json) } }
  catch { return defaultFarmRecords }
}

export function saveFarmRecords(record: FarmRecords) {
  updateRecord.run(JSON.stringify(record))
}
