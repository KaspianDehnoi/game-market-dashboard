import { toNumber, isValidYear } from './dataProcessor'

// محاسبه آمار کلی
export function getOverview(data, salesColumn) {
  return {
    count: data.length,

    genres: new Set(
      data.map((game) => game.Genre).filter(Boolean)
    ).size,

    platforms: new Set(
      data.map((game) => game.Platform).filter(Boolean)
    ).size,

    sales: data.reduce(
      (sum, game) => sum + toNumber(game[salesColumn]),
      0
    ),
  }
}

// محاسبه فروش بر اساس ژانر
export function getGenreSales(data, salesColumn) {
  const sales = {}

  data.forEach((game) => {
    if (!game.Genre) return

    sales[game.Genre] =
      (sales[game.Genre] || 0) +
      toNumber(game[salesColumn])
  })

  return Object.entries(sales)
    .map(([genre, sales]) => ({ genre, sales }))
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 10)
}

// محاسبه فروش سالانه
export function getYearlySales(data, salesColumn) {
  const sales = {}

  data.forEach((game) => {
    if (!isValidYear(game.Year) || Number(game.Year) > 2016) return

    const year = Number(game.Year)

    sales[year] =
      (sales[year] || 0) +
      toNumber(game[salesColumn])
  })

  return Object.entries(sales)
    .map(([year, sales]) => ({
      year: Number(year),
      sales,
    }))
    .sort((a, b) => a.year - b.year)
}

// پیدا کردن بازی‌های پرفروش
export function getTopGames(data, salesColumn) {
  return [...data]
    .sort(
      (a, b) =>
        toNumber(b[salesColumn]) -
        toNumber(a[salesColumn])
    )
    .slice(0, 10)
}

// محاسبه اطلاعات ناشران برای Treemap
export function getPublisherTreemap(data, salesColumn) {
  const publishers = {}

  data.forEach((game) => {
    if (!game.Publisher) return

    if (!publishers[game.Publisher]) {
      publishers[game.Publisher] = {
        name: game.Publisher,
        size: 0,
        games: 0,
      }
    }

    publishers[game.Publisher].size += toNumber(
      game[salesColumn]
    )

    publishers[game.Publisher].games += 1
  })

  return Object.values(publishers)
    .filter((publisher) => publisher.size > 0)
    .sort((a, b) => b.size - a.size)
    .slice(0, 15)
}

// مقایسه فروش جهانی و منطقه انتخاب‌شده
export function getGlobalRegionComparison(data, region, regionNames) {
  const regionColumn = REGION_COLUMNS[region]

  const globalSales = data.reduce(
    (sum, game) => sum + toNumber(game.Global_Sales),
    0
  )

  const regionSales = data.reduce(
    (sum, game) => sum + toNumber(game[regionColumn]),
    0
  )

  return [
    { name: 'Global', sales: globalSales },
    { name: regionNames[region], sales: regionSales },
  ]
}

// محاسبه روند فروش یک ژانر در طول سال‌ها

export function getGenreTrend(data, salesColumn) {
  const yearlySales = {}
  const genreTotals = {}
  const years = []

  data.forEach((game) => {
    if (!isValidYear(game.Year) || Number(game.Year) > 2016) return
    if (!game.Genre) return

    const year = Number(game.Year)
    const genre = game.Genre
    const sales = toNumber(game[salesColumn])

    if (!yearlySales[year]) {
      yearlySales[year] = {}
    }

    yearlySales[year][genre] =
      (yearlySales[year][genre] || 0) + sales

    genreTotals[genre] =
      (genreTotals[genre] || 0) + sales
  })

  const availableYears = Object.keys(yearlySales)
    .map(Number)
    .sort((a, b) => a - b)

  if (availableYears.length === 0) {
    return { data: [], genres: [] }
  }

  const genres = Object.keys(genreTotals).sort(
    (a, b) => genreTotals[b] - genreTotals[a]
  )

  const firstYear = availableYears[0]
  const lastYear = availableYears[availableYears.length - 1]

  for (let year = firstYear; year <= lastYear; year++) {
    years.push(year)
  }

  const chartData = years.map((year) => {
    const row = { year }

    genres.forEach((genre) => {
      row[genre] = yearlySales[year]?.[genre] || 0
    })

    return row
  })

  return {
    data: chartData,
    genres,
  }
}


// جست‌وجو در فهرست بازی‌ها
export function searchGames(data, search) {
  const query = search.trim().toLowerCase()

  if (!query) {
    return data.slice(0, 50)
  }

  return data
   .filter((game) =>
  String(game.Name ?? '').toLowerCase().includes(query)
)
    .slice(0, 50)
}
