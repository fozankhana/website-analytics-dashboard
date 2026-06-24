import UAParser from 'ua-parser-js'

export interface ParsedUA {
  browser: string
  browserVersion: string
  os: string
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'bot'
}

const BOT_PATTERN = /bot|crawl|slurp|spider|mediapartners/i

export function parseUserAgent(ua: string): ParsedUA {
  if (!ua || BOT_PATTERN.test(ua)) {
    return { browser: 'Bot', browserVersion: '', os: '', deviceType: 'bot' }
  }

  const parser = new UAParser(ua)
  const result = parser.getResult()

  const browser = result.browser.name ?? 'Unknown'
  const browserVersion = result.browser.version?.split('.')[0] ?? ''
  const os = result.os.name ?? 'Unknown'

  let deviceType: ParsedUA['deviceType'] = 'desktop'
  const rawType = result.device.type
  if (rawType === 'mobile') deviceType = 'mobile'
  else if (rawType === 'tablet') deviceType = 'tablet'

  return { browser, browserVersion, os, deviceType }
}
