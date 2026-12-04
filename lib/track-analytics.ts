'use client';

export function trackAnalyticsEvent(type: 'page_view' | 'video_play', publicId?: string) {
  const body = type === 'video_play' ? { type, publicId } : { type };
  void fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => undefined);
}
