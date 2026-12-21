'use client';

const visitorStorageKey = 'mbg_visitor_id';
const visitorCreatedKey = 'mbg_visitor_created';
const visitorIdMaxAge = 180 * 24 * 60 * 60 * 1000;
const sourceStorageKey = 'mbg_traffic_source';

type TrafficSource = {
  source: string;
  medium?: string;
  campaign?: string;
  referrerHost?: string;
};

function getVisitorId() {
  try {
    const savedId = localStorage.getItem(visitorStorageKey);
    const createdAt = Number(localStorage.getItem(visitorCreatedKey));
    if (savedId && /^[0-9a-f-]{36}$/i.test(savedId) && Date.now() - createdAt < visitorIdMaxAge) return savedId;
    const newId = crypto.randomUUID();
    localStorage.setItem(visitorStorageKey, newId);
    localStorage.setItem(visitorCreatedKey, String(Date.now()));
    return newId;
  } catch {
    return crypto.randomUUID();
  }
}

// Map a referring hostname to a friendly source label. Only the hostname
// is used; the full referrer URL is never sent or stored.
function sourceFromReferrerHost(host: string): string {
  const known: [RegExp, string][] = [
    [/(^|\.)linkedin\.com$/, 'linkedin'],
    [/(^|\.)instagram\.com$/, 'instagram'],
    [/(^|\.)facebook\.com$/, 'facebook'],
    [/(^|\.)(x|twitter)\.com$|^t\.co$/, 'x'],
    [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube'],
    [/(^|\.)tiktok\.com$/, 'tiktok'],
    [/(^|\.)google\.[a-z.]+$/, 'google'],
    [/(^|\.)github\.com$/, 'github'],
    [/(^|\.)contra\.com$/, 'contra'],
    [/(^|\.)threads\.(net|com)$/, 'threads'],
    [/(^|\.)bing\.com$/, 'bing'],
    [/(^|\.)duckduckgo\.com$/, 'duckduckgo'],
  ];
  for (const [pattern, label] of known) {
    if (pattern.test(host)) return label;
  }
  return host;
}

function cleanTag(value: string | null): string | undefined {
  if (!value) return undefined;
  const cleaned = value.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 64);
  return cleaned || undefined;
}

// Work out where this visit came from. UTM tags on the link win
// (e.g. ?utm_source=linkedin&utm_medium=profile&utm_campaign=brand-pitch),
// then the referring site, then "direct" (typed, bookmarked, or an app
// that strips the referrer). The first source of the session is kept so
// video plays are credited to the same source as the visit.
function getTrafficSource(): TrafficSource {
  try {
    const saved = sessionStorage.getItem(sourceStorageKey);
    if (saved) {
      const parsed = JSON.parse(saved) as TrafficSource;
      if (parsed && typeof parsed.source === 'string' && parsed.source) return parsed;
    }
  } catch {
    // Fall through and recompute.
  }

  let traffic: TrafficSource = { source: 'direct' };
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = cleanTag(params.get('utm_source'));
    const medium = cleanTag(params.get('utm_medium'));
    const campaign = cleanTag(params.get('utm_campaign'));

    let referrerHost: string | undefined;
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, '');
      if (host && host !== window.location.hostname) referrerHost = host;
    }

    if (utmSource) {
      traffic = { source: utmSource, medium, campaign, referrerHost };
    } else if (referrerHost) {
      traffic = { source: sourceFromReferrerHost(referrerHost), referrerHost };
    }
  } catch {
    traffic = { source: 'direct' };
  }

  try {
    sessionStorage.setItem(sourceStorageKey, JSON.stringify(traffic));
  } catch {
    // Session storage unavailable; source still applies to this event.
  }
  return traffic;
}

export function trackAnalyticsEvent(type: 'page_view' | 'video_play', publicId?: string) {
  const traffic = getTrafficSource();
  const body = type === 'video_play'
    ? { type, publicId, visitorId: getVisitorId(), ...traffic }
    : { type, visitorId: getVisitorId(), ...traffic };
  void fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
  }).then(async (response) => {
    if (!response.ok) return;
    const result = await response.json();
    if (typeof result.visitorId === 'string' && /^[0-9a-f-]{36}$/i.test(result.visitorId)) {
      localStorage.setItem(visitorStorageKey, result.visitorId);
      localStorage.setItem(visitorCreatedKey, String(Date.now()));
    }
  }).catch(() => undefined);
}
