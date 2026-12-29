export interface WeatherSnapshot {
  city: string
  temperature: number
  label: string
  icon: string
}

const WEATHER_LABELS: Record<number, { label: string; icon: string }> = {
  0: { label: '晴', icon: '☀️' },
  1: { label: '大致晴朗', icon: '🌤️' },
  2: { label: '多云', icon: '⛅' },
  3: { label: '阴', icon: '☁️' },
  45: { label: '有雾', icon: '🌫️' },
  48: { label: '雾凇', icon: '🌫️' },
  51: { label: '小毛毛雨', icon: '🌦️' },
  61: { label: '小雨', icon: '🌧️' },
  63: { label: '中雨', icon: '🌧️' },
  65: { label: '大雨', icon: '🌧️' },
  71: { label: '小雪', icon: '🌨️' },
  73: { label: '中雪', icon: '❄️' },
  75: { label: '大雪', icon: '❄️' },
  80: { label: '阵雨', icon: '🌦️' },
  95: { label: '雷阵雨', icon: '⛈️' },
}

function weatherMeta(code: number) {
  return WEATHER_LABELS[code] || { label: '天气更新', icon: '🌈' }
}

async function readJson(url: string) {
  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) throw new Error('天气服务暂时不可用')
  return response.json()
}

function locateByBrowser(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('当前浏览器不支持定位'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => reject(new Error('未获得定位权限')),
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 30 * 60 * 1000 },
    )
  })
}

async function locateByIp() {
  const payload = await readJson('https://ipwho.is/')
  if (!payload?.success || typeof payload.latitude !== 'number') {
    throw new Error('无法判断当前城市')
  }
  return {
    latitude: payload.latitude as number,
    longitude: payload.longitude as number,
    city: String(payload.city || payload.region || '当前城市'),
  }
}

async function reverseCity(latitude: number, longitude: number, fallback: string) {
  try {
    const payload = await readJson(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=zh`,
    )
    return String(payload.city || payload.locality || payload.principalSubdivision || fallback)
  } catch {
    return fallback
  }
}

export async function fetchLocalWeather(): Promise<WeatherSnapshot> {
  let latitude = 0
  let longitude = 0
  let city = '当前城市'
  try {
    const point = await locateByBrowser()
    latitude = point.latitude
    longitude = point.longitude
    city = await reverseCity(latitude, longitude, city)
  } catch {
    const ip = await locateByIp()
    latitude = ip.latitude
    longitude = ip.longitude
    city = await reverseCity(latitude, longitude, ip.city)
  }

  const weather = await readJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&timezone=auto`,
  )
  const code = Number(weather?.current?.weather_code ?? 0)
  const meta = weatherMeta(code)
  return {
    city,
    temperature: Math.round(Number(weather?.current?.temperature_2m ?? 0)),
    label: meta.label,
    icon: meta.icon,
  }
}
