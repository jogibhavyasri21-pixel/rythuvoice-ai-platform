export type FarmRecords = {
  farmName: string
  location: string
  expenses: number
  lang: string
  contrast: boolean
  textSize: number
  alertsOn: boolean
  soilPh: string
  soilType: string
  soilResult: string
  reminders: string[]
  notes: { id: string; text: string; date: string }[]
}

export const defaultFarmRecords: FarmRecords = {
  farmName: 'Demo Farm',
  location: 'Guntur, Andhra Pradesh',
  expenses: 24800,
  lang: 'te-IN',
  contrast: false,
  textSize: 16,
  alertsOn: true,
  soilPh: '',
  soilType: '',
  soilResult: '',
  reminders: ['Check paddy for stem borer · Tomorrow', 'Mango orchard irrigation · 28 June'],
  notes: [
    { id: 'one', text: 'Checked paddy leaves for pests', date: 'Today' },
    { id: 'two', text: 'Watered North field', date: 'Yesterday' },
  ],
}
