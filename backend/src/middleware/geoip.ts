import * as maxmind from 'maxmind'
import type { CityResponse } from 'maxmind'
import { existsSync } from 'fs'

let reader: maxmind.Reader<CityResponse> | null = null

export async function initGeoIp(): Promise<void> {
  const dbPath = process.env.MAXMIND_DB_PATH
  if (!dbPath || !existsSync(dbPath)) {
    console.warn('[geoip] MAXMIND_DB_PATH not set or file not found — geo lookup disabled')
    return
  }
  try {
    reader = await maxmind.open<CityResponse>(dbPath)
    console.log('[geoip] GeoLite2-City loaded from', dbPath)
  } catch (err) {
    console.warn('[geoip] Failed to load database:', err)
  }
}

export interface GeoResult {
  country: string | null
  region: string | null
  city: string | null
}

export function lookupGeo(ip: string): GeoResult {
  if (!reader) return { country: null, region: null, city: null }
  try {
    const result = reader.get(ip)
    if (!result) return { country: null, region: null, city: null }
    return {
      country: result.country?.names?.en ?? null,
      region: result.subdivisions?.[0]?.names?.en ?? null,
      city: result.city?.names?.en ?? null,
    }
  } catch {
    return { country: null, region: null, city: null }
  }
}
