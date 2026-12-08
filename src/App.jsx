import './App.css'
import { useEffect, useMemo, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, LineChart,
  Line, Treemap, ResponsiveContainer, AreaChart,
Area
} from 'recharts'
import { loadGameData, toNumber } from './utils/dataProcessor'

import {
  getOverview,
  getGenreSales,
  getYearlySales,
  getTopGames,
  getPublisherTreemap,
  getGenreTrend,
  searchGames
} from './utils/analytics'

const REGION_COLUMNS = {
  Global: 'Global_Sales',
  NA: 'NA_Sales',
  EU: 'EU_Sales',
  JP: 'JP_Sales',
}

const REGION_NAMES = {
  Global: 'Global',
  NA: 'North America',
  EU: 'Europe',
  JP: 'Japan',
}
// ============================================================
// رندر سفارشی خانه‌های Treemap
// - پالت پررنگ با متن سیاه
// - inset ۱ پیکسلی برای شبکه‌بندی تمیز (بدون stroke سفید)
// - کوتاه‌سازی هوشمند + clipPath + <title>
// ============================================================
const TreemapContent = ({ x, y, width, height, name, size, games, index }) => {
  if (!name || width < 24 || height < 16) return null

  let cellColor = '#22c55e'

if (size > 500) {
  cellColor = '#1b8041'
}
else if (size > 200) {
  cellColor = '#8b5cf6'
}
else if (size > 100) {
  cellColor = '#4ade80'
}

  const textColor = '#000000'
  const metaColor = '#000000'

  const pad = 6
  const innerW = width - pad * 2
  const innerH = height - pad * 2

  const baseFont = Math.sqrt(width * height) / 12
  const fontSize = Math.max(
    10,
    Math.min(18, baseFont, innerW / 4.5, innerH / 2.6)
  )

  const showMeta = width > 110 && height > 55
  const metaFont = Math.max(9, Math.min(13, fontSize - 2))

  const charW = fontSize * 0.62
  const maxChars = Math.max(1, Math.floor(innerW / charW))

  let displayName = String(name)
  if (displayName.length > maxChars) {
    displayName =
      maxChars > 1 ? displayName.slice(0, maxChars - 1) + '…' : '…'
  }

  let displayMeta = ''
  if (showMeta) {
    const metaCharW = metaFont * 0.58
    const metaMax = Math.floor(innerW / metaCharW)
    const fullMeta = `${Number(size).toFixed(1)}M · ${games} games`
    displayMeta =
      fullMeta.length > metaMax
        ? metaMax > 1
          ? fullMeta.slice(0, metaMax - 1) + '…'
          : ''
        : fullMeta
  }

  const clipId = `tm-clip-${String(name).replace(/[^a-zA-Z0-9]/g, '_')}-${index ?? 0}`
  const nameY = y + height / 2 - (showMeta ? metaFont / 2 + 3 : 0)
  const metaY = y + height / 2 + fontSize / 2 + 3

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={x} y={y} width={width} height={height} />
        </clipPath>
      </defs>

      <rect
        x={x + 1}
        y={y + 1}
        width={width - 2}
        height={height - 2}
        style={{
          fill: cellColor,
          stroke: 'none',
          shapeRendering: 'crispEdges',
        }}
      />

      <g clipPath={`url(#${clipId})`}>
        <text
          x={x + width / 2}
          y={nameY}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={textColor}
          fontSize={fontSize}
          fontWeight={700}
          style={{ pointerEvents: 'none' }}
        >
          {displayName}
          <title>{name}</title>
        </text>

        {showMeta && displayMeta && (
          <text
            x={x + width / 2}
            y={metaY}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={metaColor}
            fontSize={metaFont}
            fontWeight={600}
            style={{ pointerEvents: 'none' }}
          >
            {displayMeta}
            <title>
              {name} — {Number(size).toFixed(2)}M · {games} games
            </title>
          </text>
        )}
      </g>
    </g>
  )
}


function BubbleTimeline({ data, genres }) {
  const width = 1100
  const rowHeight = 38
  const padding = { top: 25, right: 30, bottom: 45, left: 110 }

  if (!data.length || !genres.length) return null

  const height = Math.max(
    420,
    genres.length * rowHeight + padding.top + padding.bottom
  )

  const plotWidth = width - padding.left - padding.right
  const years = data.map((row) => row.year)

  const maxSales = Math.max(
    ...data.flatMap((row) =>
      genres.map((genre) => row[genre] || 0)
    ),
    0
  )

  const maxRadius = 15

  const colors = [
    '#269b72', '#9c7bd5', '#e9a23b', '#e36b72',
    '#5b9bd5', '#b58a62', '#70b7a1', '#d18db5',
    '#8b9dc3', '#b0a7d5', '#a3b86c', '#d49a73'
  ]

  const x = (index) =>
    padding.left +
    (index / Math.max(years.length - 1, 1)) * plotWidth

  const y = (index) =>
    padding.top + index * rowHeight + rowHeight / 2

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      role="img"
      aria-label="Bubble timeline showing game genre sales by year"
    >
      {genres.map((genre, genreIndex) => (
        <g key={genre}>
          <text
            x={padding.left - 15}
            y={y(genreIndex) + 4}
            textAnchor="end"
            fontSize="12"
            fill="#777184"
          >
            {genre}
          </text>

          <line
            x1={padding.left}
            x2={width - padding.right}
            y1={y(genreIndex)}
            y2={y(genreIndex)}
            stroke="#eee9f5"
          />
        </g>
      ))}

    
   {data.map((row, yearIndex) =>
  genres.map((genre, genreIndex) => {
    const value = row[genre] || 0

    const scale =
      maxSales > 0
        ? Math.sqrt(value / maxSales)
        : 0

    return (
      <circle
        key={`${row.year}-${genre}`}
        cx={x(yearIndex)}
        cy={y(genreIndex)}
        r={maxRadius}
        fill={colors[genreIndex % colors.length]}
        stroke="#ffffff"
        strokeWidth="1"
        style={{
          transform: `scale(${scale})`,
          transformBox: 'fill-box',
          transformOrigin: 'center',
          opacity: value > 0 ? 0.8 : 0,
          transition: 'transform 650ms ease, opacity 650ms ease',
        }}
      >
        <title>
          {`${genre} — ${row.year}: ${value.toFixed(2)} sales`}
        </title>
      </circle>
    )
  })
)}

      {years.map((year, index) => {
        if (year % 4 !== 0 && index !== years.length - 1) return null

        return (
          <text
            key={year}
            x={x(index)}
            y={height - 12}
            textAnchor="middle"
            fontSize="11"
            fill="#777184"
          >
            {year}
          </text>
        )
      })}
    </svg>
  )
}



function App() {

  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [selectedGenre, setSelectedGenre] = useState('Action')
  const [region, setRegion] = useState('Global')
  const [search, setSearch] = useState('')

  const salesColumn = REGION_COLUMNS[region] || 'Global_Sales'

  useEffect(() => {
    let cancelled = false
    async function fetchData() {
      try {
        const result = await loadGameData()
        if (cancelled) return
        setData(result)
        setLoading(false)
      } catch (err) {
        console.error('Error loading game data:', err)
        if (!cancelled) {
          setError(err?.message || 'Failed to load game data')
          setLoading(false)
        }
      }
    }
    fetchData()
    return () => {
      cancelled = true
    }
  }, [])

// === cards ===
const overview = useMemo(
  () => getOverview(data, salesColumn),
  [data, salesColumn]
)

  // === list genre  ===
  const genreList = useMemo(
    () => [...new Set(data.map((g) => g.Genre).filter(Boolean))].sort(),
    [data]
  )

  useEffect(() => {
    if (
      data.length > 0 &&
      genreList.length > 0 &&
      !genreList.includes(selectedGenre)
    ) {
      setSelectedGenre(genreList[0])
    }
  }, [data, genreList, selectedGenre])

  // === sales by genre ===
 const genreData = useMemo(
  () => getGenreSales(data, salesColumn),
  [data, salesColumn]
)

  // === sales in time ===
const yearData = useMemo(
  () => getYearlySales(data, salesColumn),
  [data, salesColumn]
)

  // === Treemap publishers (Top 15) ===
 const publisherTreemapData = useMemo(
  () => getPublisherTreemap(data, salesColumn),
  [data, salesColumn]
)
  // === Genre Trend ===
const genreTrendResult = useMemo(
  () => getGenreTrend(data, salesColumn),
  [data, salesColumn]
)

const genreTrendData = genreTrendResult.data
const genreTrendGenres = genreTrendResult.genres
  // === Top Games ===
const topGames = useMemo(
  () => getTopGames(data, salesColumn),
  [data, salesColumn]
)
  // === search ===
  const filteredGames = useMemo(
  () => searchGames(data, search),
  [data, search]
)

  if (loading) {
    return (
      <div className="dashboard">
        <p>Loading game data…</p>
      </div>
    )
  }
  if (error) {
    return (
      <div className="dashboard">
        <p>Error: {error}</p>
      </div>
    )
  }

  const gamesToDisplay = search.trim() ? filteredGames : topGames

  return (
    <div className="dashboard">
      {/* نوار ناوبری */}
      <nav className="navbar">
        <h2>Game Analytics</h2>
        <div className="nav-links">
          <a href="#overview">Overview</a>
          <a href="#genres">Genres</a>
          <a href="#publishers">Publishers</a>
          <a href="#games">Games</a>
        </div>
      </nav>

      <h1 id="overview">Global Gaming Dashboard</h1>

      {/* کارت‌های آمار */}
      <div className="cards">
        <div className="card"><h2>{overview.count}</h2><p>Games</p></div>
        <div className="card"><h2>{overview.genres}</h2><p>Genres</p></div>
        <div className="card"><h2>{overview.platforms}</h2><p>Platforms</p></div>
        <div className="card">
          <h2>{overview.sales.toFixed(0)} M</h2>
          <p>
            {region === 'Global'
              ? 'Global Sales'
              : `${REGION_NAMES[region]} Sales`}
          </p>
        </div>
      </div>

      {/* انتخاب منطقه‌ی اصلی */}
      <div className="region-select">
        <div className="region-buttons">
          <button
            className={region === 'Global' ? 'active-region' : ''}
            onClick={() => setRegion('Global')}
          >
            Global
          </button>
          <button
            className={region === 'NA' ? 'active-region' : ''}
            onClick={() => setRegion('NA')}
          >
            North America
          </button>
          <button
            className={region === 'EU' ? 'active-region' : ''}
            onClick={() => setRegion('EU')}
          >
            Europe
          </button>
          <button
            className={region === 'JP' ? 'active-region' : ''}
            onClick={() => setRegion('JP')}
          >
            Japan
          </button>
        </div>
      </div>

     {/* Sales Over Time */}
<div className="chart">
  <h2>Sales Over Time — {REGION_NAMES[region]}</h2>

  <ResponsiveContainer width="100%" height={400}>
    <LineChart data={yearData}>
      <XAxis dataKey="year" />
      <YAxis />
      <Tooltip />
      <Line
  type="monotone"
  dataKey="sales"
  stroke="#9c7bd5"
  strokeWidth={5}
  dot={false}
  activeDot={{ r: 6 }}
/>
    </LineChart>
  </ResponsiveContainer>
</div>

{/* Sales by Genre */}
<div className="chart">
  <h2 id="genre">Sales by Genre — {REGION_NAMES[region]}</h2>

  <ResponsiveContainer width="100%" height={400}>
    <BarChart data={genreData}>
      <XAxis dataKey="genre" />
      <YAxis />
      <Tooltip />
      <Bar dataKey="sales" fill="#269b72" />
    </BarChart>
  </ResponsiveContainer>
</div>



{/* Genre Trend Analysis — Sorted Stream Graph */}
<div className="chart">
  <h2 id="genre-trend">
    Genre Trend Analysis — {REGION_NAMES[region]}
  </h2>

<BubbleTimeline
  data={genreTrendData}
  genres={genreTrendGenres}
/>
</div>

{/* Top Publishers — Treemap */}
<div className="chart">
  <h2 id="publishers">Top Publishers — {REGION_NAMES[region]}</h2>

  <ResponsiveContainer width="100%" height={500}>
    <Treemap
      data={publisherTreemapData}
      dataKey="size"
      nameKey="name"
      aspectRatio={4 / 3}
      stroke="none"
      content={<TreemapContent />}
    >
      {/* همان Tooltip فعلی */}
    </Treemap>
  </ResponsiveContainer>
</div>

  
{/* Top Games + Search */}
<div className="chart">
  <h2 id="games">Top Games — {REGION_NAMES[region]}</h2>

  <div className="search-container">
    <input
      className="search-input"
      type="text"
      placeholder="Search a game (Mario, GTA, Pokemon ...)"
      value={search}
      onChange={(e) => setSearch(e.target.value)}
    />
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Game</th>
        <th>Sales</th>
      </tr>
    </thead>

    <tbody>
      {gamesToDisplay.length === 0 ? (
        <tr>
          <td colSpan={3}>No games found</td>
        </tr>
      ) : (
        [...gamesToDisplay]
          .sort(
            (a, b) =>
              toNumber(b[salesColumn]) - toNumber(a[salesColumn])
          )
          .slice(0, 10)
          .map((game, index) => (
            <tr key={`${game.Name}-${index}`}>
              <td>
  <span
    className={
      index < 3
        ? `rank-badge rank-${index + 1}`
        : 'rank-badge'
    }
  >
    {index + 1}
  </span>
</td>
              <td>{game.Name}</td>
              <td>{toNumber(game[salesColumn]).toFixed(2)}</td>
            </tr>
          ))
      )}
    </tbody>
  </table>
</div>

    </div>
  )
}

export default App