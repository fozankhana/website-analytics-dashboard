const KNOWN_SOURCES: Record<string, string> = {
  'google.com': 'Google',
  'google.co.uk': 'Google',
  'google.com.au': 'Google',
  'google.ca': 'Google',
  'google.de': 'Google',
  'google.fr': 'Google',
  'bing.com': 'Bing',
  'duckduckgo.com': 'DuckDuckGo',
  'yahoo.com': 'Yahoo',
  'baidu.com': 'Baidu',
  'yandex.ru': 'Yandex',
  'facebook.com': 'Facebook',
  'l.facebook.com': 'Facebook',
  'm.facebook.com': 'Facebook',
  'twitter.com': 'Twitter',
  'x.com': 'Twitter',
  't.co': 'Twitter',
  'linkedin.com': 'LinkedIn',
  'lnkd.in': 'LinkedIn',
  'instagram.com': 'Instagram',
  'youtube.com': 'YouTube',
  'youtu.be': 'YouTube',
  'reddit.com': 'Reddit',
  'old.reddit.com': 'Reddit',
  'github.com': 'GitHub',
  'producthunt.com': 'Product Hunt',
  'news.ycombinator.com': 'Hacker News',
  'hackernews.com': 'Hacker News',
  'medium.com': 'Medium',
  'dev.to': 'DEV',
  'substack.com': 'Substack',
  'slack.com': 'Slack',
  'discord.com': 'Discord',
  'whatsapp.com': 'WhatsApp',
  'telegram.org': 't.me',
}

export function parseReferrer(
  referrer: string | null | undefined,
  hostDomain: string
): string {
  if (!referrer) return 'Direct / None'

  let url: URL
  try {
    url = new URL(referrer)
  } catch {
    return 'Direct / None'
  }

  const refHost = url.hostname.replace(/^www\./, '')
  const siteHost = hostDomain.replace(/^www\./, '').replace(/^https?:\/\//, '')

  if (refHost === siteHost) return 'Internal'

  const known = KNOWN_SOURCES[refHost]
  if (known) return known

  return refHost
}
