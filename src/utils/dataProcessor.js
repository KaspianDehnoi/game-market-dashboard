
import Papa from 'papaparse'

// تبدیل مقادیر فروش به عدد معتبر
export function toNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

// بررسی معتبر بودن سال انتشار
export function isValidYear(value) {
  if (value === null || value === undefined || value === '') {
    return false
  }

  const year = Number(value)

  return Number.isInteger(year) && year > 0
}

// خواندن و اعتبارسنجی فایل CSV
export async function loadGameData() {
  const response = await fetch('/data/vgsales.csv')

  if (!response.ok) {
    throw new Error(
      `Failed to load CSV: ${response.status}`
    )
  }

  const csvText = await response.text()

  const parsed = Papa.parse(csvText, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
  })

  if (parsed.errors.length > 0) {
    console.warn('CSV parsing warnings:', parsed.errors)
  }

  const requiredColumns = [
    'Name',
    'Platform',
    'Year',
    'Genre',
    'Publisher',
    'Global_Sales',
    'NA_Sales',
    'EU_Sales',
    'JP_Sales',
  ]

  const headers = parsed.meta.fields || []

  const missingColumns = requiredColumns.filter(
    (column) => !headers.includes(column)
  )

  if (missingColumns.length > 0) {
    throw new Error(
      `Missing CSV columns: ${missingColumns.join(', ')}`
    )
  }

  // حذف ردیف‌های کاملاً خالی
  const games = parsed.data.filter((game) =>
    Object.values(game).some(
      (value) => value !== null && value !== ''
    )
  )

  return games
}
