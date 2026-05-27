import { ref } from 'vue'

export function useGeolocation() {
  const locating = ref(false)
  const error = ref('')

  function locate(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        const message = '当前浏览器不支持定位'
        error.value = message
        reject(new Error(message))
        return
      }

      locating.value = true
      error.value = ''

      navigator.geolocation.getCurrentPosition(
        (position) => {
          locating.value = false
          resolve(position)
        },
        (err) => {
          locating.value = false
          const message =
            err.code === err.PERMISSION_DENIED
              ? '定位权限被拒绝，请在浏览器设置中允许定位'
              : '定位失败，请稍后重试'
          error.value = message
          reject(new Error(message))
        },
        { enableHighAccuracy: true, timeout: 10000 },
      )
    })
  }

  return { locating, error, locate }
}

function getDistanceKm(from: [number, number], to: [number, number]) {
  const [lng1, lat1] = from
  const [lng2, lat2] = to
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const earthRadius = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function formatDistance(from: [number, number] | null, to: [number, number]) {
  if (!from) return null
  const km = getDistanceKm(from, to)
  return km < 1 ? `${Math.round(km * 1000)} 米` : `${km.toFixed(1)} 公里`
}
