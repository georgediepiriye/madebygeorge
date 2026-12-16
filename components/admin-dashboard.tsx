'use client';

import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowLeft, ArrowUp, Check, CloudUpload, Film, LoaderCircle, LockKeyhole, LogOut, Pencil, Save, Star, Trash2, Upload, X } from 'lucide-react';
import type { PortfolioVideo, VideoCategory } from '@/lib/cloudinary';
import { AnalyticsPanel } from '@/components/analytics-panel';

const categoryOptions: VideoCategory[] = ['Commercial Spec Ads', 'Comedy & Skits', 'Educational Explainers', 'Stickman Animation'];
const emptyForm = { title: '', category: 'Commercial Spec Ads' as VideoCategory, description: '', aspectRatio: '9:16' as '9:16' | '16:9' };

export function AdminDashboard({ initialVideos, authenticated: initialAuthenticated }: { initialVideos: PortfolioVideo[]; authenticated: boolean }) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [videos, setVideos] = useState(initialVideos);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState({ title: '', description: '', category: 'Commercial Spec Ads' as VideoCategory, aspectRatio: '9:16' as '9:16' | '16:9' });

  async function loadVideos() {
    try {
      const response = await fetch('/api/videos', { cache: 'no-store' });
      if (response.ok) setVideos(await response.json());
      else if (response.status === 401) setAuthenticated(false);
      else {
        const result = await response.json().catch(() => null);
        setMessage(result?.error || 'Could not load portfolio videos. Check the database connection.');
      }
    } catch {
      setMessage('Could not reach the portfolio database. Check your connection and try again.');
    }
  }
  useEffect(() => { if (authenticated) void loadVideos(); }, [authenticated]);

  async function login(event: FormEvent) {
    event.preventDefault(); setLoginError('');
    const response = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    if (!response.ok) { setLoginError('That password doesn’t match. Try again.'); return; }
    setAuthenticated(true); setPassword('');
  }

  async function logout() {
    await fetch('/api/auth', { method: 'DELETE' });
    setAuthenticated(false); setVideos([]);
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) { setFile(event.target.files?.[0] ?? null); }

  async function upload(event: FormEvent) {
    event.preventDefault(); setMessage('');
    const submittedForm = { ...form };
    if (!file) { setMessage('Choose a video file first.'); return; }
    if (!submittedForm.title.trim() || !submittedForm.description.trim()) { setMessage('Add a title and a one-sentence breakdown.'); return; }
    if (!file.type.startsWith('video/')) { setMessage('Choose a video file.'); return; }
    setBusy(true);
    try {
      const signResponse = await fetch('/api/cloudinary/sign', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(submittedForm) });
      const signature = await signResponse.json();
      if (!signResponse.ok) throw new Error(signature.error || 'Could not prepare the upload.');
      const data = new FormData();
      data.append('file', file); data.append('api_key', signature.apiKey); data.append('timestamp', String(signature.timestamp));
      data.append('signature', signature.signature); data.append('tags', signature.tags); data.append('context', signature.context);
      const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloudName}/video/upload`, { method: 'POST', body: data });
      const uploadResult = await uploadResponse.json();
      if (!uploadResponse.ok) throw new Error(uploadResult.error?.message || 'Cloudinary upload failed.');
      const metadataResponse = await fetch('/api/videos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'save-metadata', publicId: uploadResult.public_id, ...submittedForm }) });
      const metadataResult = await metadataResponse.json();
      if (!metadataResponse.ok) throw new Error(metadataResult.error || 'Video uploaded, but its title could not be saved.');
      if (metadataResult.category !== submittedForm.category) throw new Error('The video was uploaded, but its saved category did not match your selection. Please retry saving its category in the video library.');
      await loadVideos();
      setFile(null); setForm(emptyForm); setMessage(`Video uploaded under ${metadataResult.category}. Your portfolio is updated.`);
      const input = document.getElementById('video-file') as HTMLInputElement | null; if (input) input.value = '';
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Upload failed.'); }
    finally { setBusy(false); }
  }

  async function remove(video: PortfolioVideo) {
    if (!window.confirm(`Permanently delete “${video.title}” from Cloudinary?`)) return;
    setBusy(true); setMessage('');
    try {
      const response = await fetch(`/api/videos/${encodeURIComponent(video.publicId)}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not delete video.');
      setVideos((current) => current.filter((item) => item.publicId !== video.publicId));
      setMessage('Video deleted.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not delete video.'); }
    finally { setBusy(false); }
  }

  async function saveVideoDetails(video: PortfolioVideo) {
    const title = editingDraft.title.trim();
    const description = editingDraft.description.trim();
    if (!title || title.length > 120) { setMessage('Title must be between 1 and 120 characters.'); return; }
    if (!description || description.length > 240) { setMessage('Description must be between 1 and 240 characters.'); return; }
    setBusy(true); setMessage('');
    try {
      const response = await fetch(`/api/videos/${encodeURIComponent(video.publicId)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, description, category: editingDraft.category, aspectRatio: editingDraft.aspectRatio }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update video details.');
      setVideos((current) => current.map((item) => item.publicId === video.publicId ? { ...item, title: result.title, description: result.description, category: result.category, aspectRatio: result.aspectRatio } : item));
      setEditingId(null); setMessage('Video details updated.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not update video details.'); }
    finally { setBusy(false); }
  }

  async function moveFeatured(video: PortfolioVideo, direction: -1 | 1) {
    const featured = videos.filter((item) => item.featured).sort((a, b) => a.featuredOrder - b.featuredOrder);
    const index = featured.findIndex((item) => item.publicId === video.publicId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= featured.length) return;
    [featured[index], featured[target]] = [featured[target], featured[index]];
    setBusy(true); setMessage('');
    try {
      const response = await fetch('/api/videos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'reorder-featured', publicIds: featured.map((item) => item.publicId) }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save the featured video order.');
      const orders = new Map(featured.map((item, position) => [item.publicId, position]));
      setVideos((current) => current.map((item) => item.featured ? { ...item, featuredOrder: orders.get(item.publicId) ?? item.featuredOrder } : item));
      setMessage('Featured video order updated.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save the featured video order.'); }
    finally { setBusy(false); }
  }

  async function toggleFeatured(video: PortfolioVideo) {
    setBusy(true); setMessage('');
    try {
      const response = await fetch(`/api/videos/${encodeURIComponent(video.publicId)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ featured: !video.featured }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update featured status.');
      setVideos((current) => current.map((item) => item.publicId === video.publicId ? { ...item, featured: result.featured, featuredOrder: result.featured ? result.featuredOrder : item.featuredOrder } : item));
      setMessage(result.featured ? 'Added to the landing page preview.' : 'Removed from the landing page preview.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not update featured status.'); }
    finally { setBusy(false); }
  }

  function featuredOrderControls(video: PortfolioVideo) {
    if (!video.featured) return null;
    return <span className="featured-order-controls">
      <button type="button" aria-label={`Move ${video.title} earlier on landing page`} onClick={() => void moveFeatured(video, -1)} disabled={busy}><ArrowUp size={13} /></button>
      <button type="button" aria-label={`Move ${video.title} later on landing page`} onClick={() => void moveFeatured(video, 1)} disabled={busy}><ArrowDown size={13} /></button>
    </span>;
  }

  if (!authenticated) return <main className="admin-login-page"><Link className="wordmark admin-wordmark" href="/">MadeByGeorge Studio<span>.</span></Link><form className="login-card" onSubmit={login}><div className="login-icon"><LockKeyhole size={20} /></div><div className="eyebrow">PRIVATE STUDIO ACCESS</div><h1>Good to see you.</h1><p>Sign in to manage the work.</p><label htmlFor="admin-password">ADMIN PASSWORD</label><input id="admin-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required autoFocus placeholder="Enter your password" />{loginError && <span className="form-error">{loginError}</span>}<button className="admin-button primary" type="submit">Enter studio <ArrowLeft className="arrow-flip" size={15} /></button><Link className="login-back" href="/">← Back to portfolio</Link></form></main>;

  return <main className="admin-page"><header className="admin-header"><Link className="wordmark" href="/">MadeByGeorge Studio<span>.</span></Link><div><span className="admin-status"><i /> STUDIO ADMIN</span><button onClick={logout} className="logout-button"><LogOut size={14} /> Sign out</button></div></header><div className="admin-main"><div className="admin-title-row"><div><div className="eyebrow">STUDIO CONTROL ROOM</div><h1>Manage your work<span>.</span></h1><p>Upload new stories and keep your portfolio current.</p></div><button type="button" className="view-site" onClick={() => window.location.assign('/')}>View live site ↗</button></div>
    <AnalyticsPanel />
    <section className="admin-panel upload-panel"><div className="panel-heading"><div><span className="panel-kicker">01 / ADD TO PORTFOLIO</span><h2>Upload a new video</h2></div><CloudUpload size={19} /></div><form onSubmit={upload}><div className="admin-form-grid"><label className="field full">VIDEO TITLE<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="e.g. A Better Kind of Energy" maxLength={120} /></label><label className="field">CATEGORY<select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value as VideoCategory }))}>{categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}</select></label><label className="field">ASPECT RATIO<select value={form.aspectRatio} onChange={(event) => setForm({ ...form, aspectRatio: event.target.value as '9:16' | '16:9' })}><option value="9:16">9:16 · Vertical</option><option value="16:9">16:9 · Horizontal</option></select></label><label className="field full">ONE-SENTENCE BREAKDOWN<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What makes this story worth watching?" maxLength={240} rows={2} /></label></div><label htmlFor="video-file" className={`file-drop ${file ? 'has-file' : ''}`}><input id="video-file" type="file" accept="video/*" onChange={chooseFile} /><span className="upload-icon">{file ? <Check size={20} /> : <Upload size={20} />}</span><strong>{file ? file.name : 'Drop a video here, or browse files'}</strong><span>{file ? `${(file.size / (1024 * 1024)).toFixed(1)} MB · Ready to upload` : 'MP4, MOV or WebM · Uploads directly to Cloudinary'}</span></label><div className="upload-actions"><span className="upload-note"><i /> Metadata and video stored securely in Cloudinary</span><button type="submit" disabled={busy} className="admin-button primary">{busy ? <><LoaderCircle className="spin" size={15} /> Uploading…</> : <>Upload video <ArrowLeft className="arrow-flip" size={15} /></>}</button></div>{message && <div className={`admin-message ${message.includes('failed') || message.includes('Could not') || message.includes('Choose') || message.includes('Add ') ? 'error' : ''}`}>{message}</div>}</form></section>
    <section className="admin-panel library-panel"><div className="panel-heading"><div><span className="panel-kicker">02 / YOUR LIBRARY</span><h2>Portfolio videos <span className="library-count">{videos.length}</span></h2><p className="library-hint">Featured videos appear first in the landing page preview before visitors choose View all. Use the arrows to reorder them.</p></div><Film size={19} /></div>{videos.length ? <div className="library-list">{videos.map((video) => <article className="library-item" key={video.publicId}><Image src={video.posterUrl} alt="" width={186} height={116} unoptimized /><div className="library-info"><div className="library-badges"><span className="category-tag">{video.category}</span><button type="button" className={`feature-toggle ${video.featured ? 'is-featured' : ''}`} onClick={() => void toggleFeatured(video)} disabled={busy} aria-pressed={video.featured} aria-label={`${video.featured ? 'Remove' : 'Feature'} ${video.title} on landing page`}><Star size={12} fill={video.featured ? 'currentColor' : 'none'} />{video.featured ? 'FEATURED' : 'FEATURE'}</button>{featuredOrderControls(video)}</div>{editingId === video.publicId ? <div className="video-editor"><select aria-label="Edit video category" value={editingDraft.category} onChange={(event) => setEditingDraft((draft) => ({ ...draft, category: event.target.value as VideoCategory }))}>{categoryOptions.map((category) => <option key={category} value={category}>{category}</option>)}</select><select aria-label="Edit video aspect ratio" value={editingDraft.aspectRatio} onChange={(event) => setEditingDraft((draft) => ({ ...draft, aspectRatio: event.target.value as "9:16" | "16:9" }))}><option value="9:16">9:16 · Vertical</option><option value="16:9">16:9 · Horizontal</option></select><input aria-label="Edit video title" value={editingDraft.title} maxLength={120} onChange={(event) => setEditingDraft((draft) => ({ ...draft, title: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Escape') setEditingId(null); }} autoFocus /><textarea aria-label="Edit video description" value={editingDraft.description} maxLength={240} rows={2} onChange={(event) => setEditingDraft((draft) => ({ ...draft, description: event.target.value }))} onKeyDown={(event) => { if (event.key === 'Escape') setEditingId(null); }} /><div className="video-editor-actions"><span>{editingDraft.description.length}/240</span><button className="edit-action save" aria-label="Save video details" onClick={() => void saveVideoDetails(video)} disabled={busy}><Save size={14} /></button><button className="edit-action" aria-label="Cancel editing" onClick={() => setEditingId(null)}><X size={14} /></button></div></div> : <div className="library-title"><div><h3>{video.title}</h3><p>{video.description}</p></div><button className="edit-action" aria-label={`Edit title and description for ${video.title}`} onClick={() => { setEditingId(video.publicId); setEditingDraft({ title: video.title, description: video.description, category: video.category, aspectRatio: video.aspectRatio }); }}><Pencil size={13} /></button></div>}</div><time>{new Date(video.createdAt).toLocaleDateString('en', { day: '2-digit', month: 'short', year: 'numeric' })}</time><button className="delete-button" aria-label={`Delete ${video.title}`} onClick={() => void remove(video)} disabled={busy}><Trash2 size={15} /></button></article>)}</div> : <div className="library-empty"><Film size={21} /><span>Your portfolio is waiting for its first story.</span></div>}</section><footer className="admin-footer"><Link href="/">← Return to MadeByGeorge Studio</Link><span>STUDIO ADMIN · PRIVATE</span></footer></div></main>;
}
