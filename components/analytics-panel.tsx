'use client';

import { useEffect, useState } from 'react';
import { BarChart3, Eye, LoaderCircle, Play, Trash2, UsersRound } from 'lucide-react';

type Analytics = {
  visitDays: number;
  videoPlays: number;
  uniqueVisitors: number;
  topVideos: { _id: string; title: string; plays: number }[];
  daily: { _id: string; visits: number; plays: number }[];
  sources?: { _id: string; visits: number; plays: number; campaigns?: string[] }[];
};

const sourceLabels: Record<string, string> = {
  linkedin: 'LinkedIn',
  instagram: 'Instagram',
  facebook: 'Facebook',
  x: 'X (Twitter)',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  google: 'Google search',
  github: 'GitHub',
  contra: 'Contra',
  threads: 'Threads',
  bing: 'Bing search',
  duckduckgo: 'DuckDuckGo search',
  direct: 'Direct / no referrer',
  unknown: 'Before source tracking',
};

function sourceLabel(source: string) {
  return sourceLabels[source] ?? source;
}

function emptyDays() {
  return Array.from({ length: 30 }, (_, index) => {
    const day = new Date();
    day.setUTCHours(0, 0, 0, 0);
    day.setUTCDate(day.getUTCDate() - (29 - index));
    return { _id: day.toISOString().slice(0, 10), visits: 0, plays: 0 };
  });
}

export function AnalyticsPanel() {
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState('');
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/analytics', { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not load analytics.');
        return result as Analytics;
      })
      .then((result) => { if (!cancelled) setData(result); })
      .catch((loadError: unknown) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Could not load analytics.');
      });
    return () => { cancelled = true; };
  }, []);

  async function clearAnalytics() {
    if (!window.confirm('Clear all stored analytics events? This resets visitor and video play counts and cannot be undone.')) return;
    setResetting(true);
    setError('');
    try {
      const response = await fetch('/api/analytics', { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not clear analytics.');
      setData({ visitDays: 0, videoPlays: 0, uniqueVisitors: 0, topVideos: [], daily: [], sources: [] });
    } catch (clearError) {
      setError(clearError instanceof Error ? clearError.message : 'Could not clear analytics.');
    } finally {
      setResetting(false);
    }
  }

  const days = emptyDays().map((day) => data?.daily.find((entry) => entry._id === day._id) ?? day);
  const maxActivity = Math.max(1, ...days.flatMap((day) => [day.visits, day.plays]));

  return (
    <section className="analytics-panel admin-panel">
      <div className="panel-heading">
        <div><span className="panel-kicker">LIVE / SITE ACTIVITY</span><h2>Analytics <span className="analytics-range">LAST 30 DAYS</span></h2></div>
        <div className="analytics-header-actions"><BarChart3 size={19} /><button type="button" onClick={() => void clearAnalytics()} disabled={resetting} title="Clear analytics data"><Trash2 size={13} />{resetting ? 'Clearing…' : 'Clear data'}</button></div>
      </div>
      {error ? <p className="analytics-error">{error}</p> : !data ? <div className="analytics-loading"><LoaderCircle className="spin" size={17} /> Loading analytics…</div> : (
        <>
          <div className="analytics-metrics">
            <article><span><UsersRound size={14} /> UNIQUE BROWSERS</span><strong>{data.uniqueVisitors.toLocaleString()}</strong></article>
            <article><span><Eye size={14} /> DAILY VISITS</span><strong>{data.visitDays.toLocaleString()}</strong></article>
            <article><span><Play size={14} /> VIDEO PLAYS</span><strong>{data.videoPlays.toLocaleString()}</strong></article>
          </div>
          <div className="analytics-lower">
            <div className="activity-chart">
              <div className="analytics-subheading"><h3>Daily activity</h3><span><i className="visits-key" /> Visits <i className="plays-key" /> Plays</span></div>
              <div className="activity-bars" role="img" aria-label="Daily page views and video plays over the last 30 days">
                {days.map((day) => <div className="activity-day" key={day._id} title={`${day._id}: ${day.visits} visits, ${day.plays} plays`}>
                  <i className="visit-bar" style={{ height: `${Math.max(day.visits ? 3 : 1, (day.visits / maxActivity) * 100)}%` }} />
                  <i className="play-bar" style={{ height: `${Math.max(day.plays ? 3 : 1, (day.plays / maxActivity) * 100)}%` }} />
                </div>)}
              </div>
              <div className="chart-endpoints"><span>30 DAYS AGO</span><span>TODAY</span></div>
            </div>
            <div className="top-videos"><div className="analytics-subheading"><h3>Most played videos</h3></div>
              {data.topVideos.length ? <ol>{data.topVideos.map((video) => <li key={video._id}><span title={video.title}>{video.title}</span><strong>{video.plays}</strong></li>)}</ol> : <p>No video plays recorded yet.</p>}
            </div>
          </div>
          <div className="traffic-sources">
            <div className="analytics-subheading"><h3>Where visitors came from</h3><span>Visits · Plays</span></div>
            {data.sources?.length ? <ol>{data.sources.map((entry) => <li key={entry._id}><span title={entry.campaigns?.length ? `Campaigns: ${entry.campaigns.join(', ')}` : undefined}>{sourceLabel(entry._id)}{entry.campaigns?.length ? <em> · {entry.campaigns.join(', ')}</em> : null}</span><strong>{entry.visits} · {entry.plays}</strong></li>)}</ol> : <p>No source data yet. New visits will appear here with where they came from.</p>}
          </div>
          <p className="analytics-privacy">This counts browser profiles, not physical devices or confirmed people. The same browser is counted once in the last 30 days; daily visits count at most once per UTC day. Clearing cookies, using private browsing, or switching browsers/domains may count again. Your visits are excluded while signed in as admin. Traffic source comes from link tags (utm_source) or the referring hostname only, never the full referring page. No names, emails, IP addresses, or precise locations are collected; events are removed after 180 days.</p>
        </>
      )}
    </section>
  );
}
