"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Clapperboard,
  Copy,
  Instagram,
  Linkedin,
  Play,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import type { PortfolioVideo } from "@/lib/cloudinary";
import { trackAnalyticsEvent } from "@/lib/track-analytics";

const filters = [
  "All",
  "Commercial Spec Ads",
  "Comedy & Skits",
  "Educational Explainers",
  "Stickman Animation",
] as const;
const services = [
  {
    number: "01",
    icon: Clapperboard,
    title: "Commercial Spec Ads",
    copy: "Punchy, product-first films that make a brand feel impossible to scroll past.",
  },
  {
    number: "02",
    icon: Sparkles,
    title: "Serialized Short-Form Content",
    copy: "Distinct characters and repeatable worlds built to earn the next view.",
  },
  {
    number: "03",
    icon: Play,
    title: "Explainer Videos",
    copy: "Clear, visual storytelling that makes a complex idea click in seconds.",
  },
];

function formatDuration(value: number) {
  if (!value) return "00:00";
  return `${Math.floor(value / 60)
    .toString()
    .padStart(2, "0")}:${Math.floor(value % 60)
    .toString()
    .padStart(2, "0")}`;
}

export function PortfolioExperience({ videos }: { videos: PortfolioVideo[] }) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All");
  const [showAllVideos, setShowAllVideos] = useState(false);
  const [selected, setSelected] = useState<PortfolioVideo | null>(null);
  const [copied, setCopied] = useState(false);
  const trackedPlays = useRef(new Set<string>());
  const trackedPageView = useRef(false);
  useEffect(() => {
    if (trackedPageView.current) return;
    trackedPageView.current = true;
    trackAnalyticsEvent('page_view');
  }, []);
  const shown = useMemo(
    () =>
      filter === "All"
        ? videos
        : videos.filter((video) => video.category === filter),
    [filter, videos],
  );
  const featuredVideos = shown.filter((video) => video.featured).sort((a, b) => a.featuredOrder - b.featuredOrder);
  const previewVideos = featuredVideos.length ? featuredVideos : shown.slice(0, 3);
  const visibleVideos = showAllVideos ? shown : previewVideos;

  async function copyEmail() {
    await navigator.clipboard.writeText("georgediepiriye4u@gmail.com");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main>
      <header className="site-nav">
        <a className="wordmark" href="#top">
          MadeByGeorge<span>.</span>
        </a>
        <nav>
          <a href="#work">Work</a>
          <a href="#services">Services</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>
        <a className="nav-cta" href="#contact">
          Let’s talk <ArrowUpRight size={14} />
        </a>
      </header>
      <section id="top" className="hero wrap">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="pulse-dot" /> INDEPENDENT AI VIDEO STUDIO{" "}
            <span className="eyebrow-line" />
          </div>
          <h1>
            High-Retention
            <br />
            <span>AI Video,</span>
            <br />
            MadeByGeorge<span className="amber">.</span>
          </h1>
          <p className="hero-sub">
            Commercial spec ads, serialized character comedy, and visual
            explainers—scripted, voiced, and animated end-to-end for modern
            attention spans.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#work">
              Watch Work <ArrowDown size={16} />
            </a>
            <a className="button button-quiet" href="#contact">
              Start a Project <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="hero-foot">
            <span>SCROLL TO EXPLORE</span>
            <span className="hero-foot-rule" />
            <span>01 / 03</span>
          </div>
        </div>
        <div className="hero-art">
          <div className="portrait-aura" />
          <div className="portrait-orbit orbit-a" />
          <div className="portrait-orbit orbit-b" />
          <div className="portrait-card">
            <div className="portrait-image-wrap">
              <Image
                src="/images/george-portrait.jpg"
                alt="Portrait of George, creator of MadeByGeorge"
                fill
                priority
                sizes="(max-width: 600px) 82vw, (max-width: 850px) 42vw, 390px"
                className="portrait-image"
              />
              <div className="portrait-image-shade" />
              <span className="portrait-crosshair crosshair-one" />
              <span className="portrait-crosshair crosshair-two" />
              <div className="portrait-index">MBG — 001</div>
              <div className="portrait-caption"><span>GEORGE</span><span>THE HUMAN BEHIND THE FRAMES</span></div>
            </div>
            <div className="portrait-side-label">DIRECTOR · STORYTELLER · AI CREATOR</div>
          </div>
          <div className="portrait-float float-top"><span className="float-dot" /> STORY FIRST</div>
          <div className="portrait-float float-bottom"><span>01</span> HUMAN TASTE<br />× MACHINE SPEED</div>
        </div>
        <div className="hero-side">
          INDEPENDENT BY DESIGN <span>✳</span> MADE FOR THE FEED <span>✳</span>{" "}
          MADE TO LAST <span>✳</span>
        </div>
      </section>

      <section className="ticker" aria-label="Studio capabilities">
        <div className="ticker-track">
          {Array.from({ length: 2 }, (_, i) => (
            <span key={i}>
              AI FILMMAKING <b>✳</b> STORY FIRST <b>✳</b> HUMAN TASTE <b>✳</b>{" "}
              HIGH RETENTION <b>✳</b> MADE TO MOVE <b>✳</b>
            </span>
          ))}
        </div>
      </section>

      <section id="work" className="section wrap work-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              SELECTED WORK <span className="eyebrow-line" />
            </div>
            <h2>
              Stories that <em>stop the scroll.</em>
            </h2>
          </div>
          <p>
            Every frame has a job.
            <br />
            Every second earns its place.
          </p>
        </div>
        <div className="filter-row">
          {filters.map((item) => (
            <button
              key={item}
              onClick={() => { setFilter(item); setShowAllVideos(false); }}
              className={`filter-pill ${filter === item ? "active" : ""}`}
            >
              {item}
            </button>
          ))}
          <span className="work-count">
            {String(shown.length).padStart(2, "0")} PROJECTS
          </span>
        </div>
        {shown.length ? (
          <>
          <div className="video-grid">
            {visibleVideos.map((video, index) => (
              <button
                className={`video-card ${video.aspectRatio === "9:16" ? "portrait" : "landscape"}`}
                key={video.publicId}
                onClick={() => setSelected(video)}
              >
                <div className="video-image">
                  <Image
                    src={video.posterUrl}
                    alt={`${video.title} video poster`}
                    width={900}
                    height={1600}
                    unoptimized
                  />
                  <div className="video-wash" />
                  <span className="card-index">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="duration">
                    {formatDuration(video.duration)}
                  </span>
                  <span className="play-button">
                    <Play size={16} fill="currentColor" />
                  </span>
                  <span className="ratio-tag">{video.aspectRatio}</span>
                </div>
                <div className="video-meta">
                  <span className="category-tag">{video.category}</span>
                  <h3>{video.title}</h3>
                  <p>{video.description}</p>
                </div>
              </button>
            ))}
          </div>
        {shown.length > previewVideos.length && (
          <div className="gallery-more-row">
            <span>{showAllVideos ? `Showing all ${shown.length} projects` : featuredVideos.length ? `Showing ${previewVideos.length} featured of ${shown.length} projects` : `Showing ${previewVideos.length} of ${shown.length} projects`}</span>
            <button className="gallery-more-button" onClick={() => setShowAllVideos((current) => !current)}>
              {showAllVideos ? "Show fewer" : `View all ${shown.length} projects`}
              <ArrowDown className={showAllVideos ? "arrow-up" : ""} size={15} />
            </button>
          </div>
        )}
          </>
        ) : (
          <div className="empty-work">
            <div className="empty-mark">✳</div>
            <p>
              {videos.length
                ? "Nothing in this category yet."
                : "The next story starts here."}
            </p>
            <span>
              New work is on the way. In the meantime, let’s make something
              worth watching.
            </span>
            <a href="#contact">
              Start a conversation <ArrowRight size={15} />
            </a>
          </div>
        )}
      </section>

      <section id="services" className="section services-section">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                WHAT I MAKE <span className="eyebrow-line" />
              </div>
              <h2>
                Small team.
                <br />
                <em>Big-screen thinking.</em>
              </h2>
            </div>
            <p>
              From first rough idea to
              <br />
              the final frame.
            </p>
          </div>
          <div className="service-grid">
            {services.map(({ number, icon: Icon, title, copy }) => (
              <article key={title} className="service-card">
                <div className="service-top">
                  <span>{number} / 03</span>
                  <Icon size={19} strokeWidth={1.5} />
                </div>
                <div className="service-icon">
                  <Icon size={22} strokeWidth={1.4} />
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
                <span className="service-arrow">
                  <ArrowUpRight size={16} />
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="about-section wrap">
        <div className="about-kicker">
          <div className="eyebrow">A LITTLE ABOUT ME <span className="eyebrow-line" /></div>
          <span className="about-number">01 — THE CREATOR</span>
        </div>
        <div className="about-content">
          <h2>I’m George.<br /><em>I make ideas move.</em></h2>
          <div className="about-copy">
            <p>I’m an independent AI video creator focused on stories people want to finish—and share. I bring the pieces together from concept and script through voice, visuals, and final edit.</p>
            <p>That might mean a character with a world of their own, a product with something to say, or a complicated idea made instantly clear. The tools help me move quickly. The story always leads.</p>
            <a href="#contact" className="about-link">MAKE SOMETHING TOGETHER <ArrowUpRight size={15} /></a>
          </div>
        </div>
        <div className="about-rule"><span>IDEA</span><i /><span>STORY</span><i /><span>FRAME</span><i /><span>FEELING</span></div>
      </section>

      <section className="manifesto wrap">
        <div className="eyebrow">
          THE APPROACH <span className="eyebrow-line" />
        </div>
        <p>
          AI makes the making faster.
          <br />
          <em>Taste makes it matter.</em>
        </p>
        <div className="manifesto-note">
          <span className="note-mark">✳</span>
          <span>
            TOOLS ARE NEW.
            <br />
            THE INSTINCT IS HUMAN.
          </span>
        </div>
      </section>

      <section id="contact" className="contact-section">
        <div className="wrap contact-wrap">
          <div className="eyebrow">
            HAVE A GOOD ONE? <span className="eyebrow-line" />
          </div>
          <h2>
            Let’s make
            <br />
            something <em>move.</em>
          </h2>
          <div className="contact-bottom">
            <p>
              Have a product, a character, or an idea that deserves a better
              story? Let’s talk about what it could become.
            </p>
            <div className="contact-links">
              <button className="email-link" onClick={copyEmail}>
                {copied ? "Email copied" : "georgediepiriye4u@gmail.com"}{" "}
                <Copy size={14} />
              </button>
              <a
                href="mailto:georgediepiriye4u@gmail.com"
                className="button button-primary"
              >
                Start a Project <ArrowUpRight size={16} />
              </a>
              <div className="socials">
                <a href="https://instagram.com" aria-label="Instagram">
                  <Instagram size={16} />
                </a>
                <a
                  href="https://linkedin.com/in/georgediepiriye"
                  aria-label="LinkedIn"
                >
                  <Linkedin size={16} />
                </a>
                <a
                  href="https://www.tiktok.com/@professor_stick001"
                  aria-label="TikTok"
                  className="tiktok"
                >
                  ♪
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <footer className="footer wrap">
        <a className="wordmark" href="#top">
          MadeByGeorge<span>.</span>
        </a>
        <span>© {new Date().getFullYear()} MADE WITH INTENTION.</span>
        <a href="#top">BACK TO TOP ↑</a>
      </footer>

      {selected && (
        <div
          className="theater"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setSelected(null)}
        >
          <button
            className="theater-close"
            onClick={() => setSelected(null)}
            aria-label="Close video"
          >
            <X size={22} />
          </button>
          <div
            className={`theater-content ${selected.aspectRatio === "9:16" ? "theater-portrait" : ""}`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="player">
              <video
                src={selected.videoUrl}
                controls
                autoPlay
                playsInline
                poster={selected.posterUrl}
                onPlay={() => {
                  if (trackedPlays.current.has(selected.publicId)) return;
                  trackedPlays.current.add(selected.publicId);
                  trackAnalyticsEvent('video_play', selected.publicId);
                }}
              />
              <span className="player-sound">
                <Volume2 size={14} />
              </span>
            </div>
            <div className="theater-notes">
              <span className="category-tag">{selected.category}</span>
              <h2>{selected.title}</h2>
              <p>{selected.description}</p>
              <span className="theater-label">
                PROJECT NOTES · MADEBYGEORGE
              </span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
