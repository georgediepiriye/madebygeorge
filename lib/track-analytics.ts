'use client';

const visitorStorageKey = 'mbg_visitor_id';
const visitorCreatedKey = 'mbg_visitor_created';
const visitorIdMaxAge = 180 * 24 * 60 * 60 * 1000;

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

export function trackAnalyticsEvent(type: 'page_view' | 'video_play', publicId?: string) {
  const body = type === 'video_play'
    ? { type, publicId, visitorId: getVisitorId() }
    : { type, visitorId: getVisitorId() };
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
