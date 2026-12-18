"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Clapperboard,
  Copy,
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
    title: "UGC-Style Product Ads",
    copy: "Creator-style product spots for consumer brands — a clear pain point, the product in hand, and a direct call to action, without a camera or crew.",
  },
  {
    number: "02",
    icon: Sparkles,
    title: "Launch & Spec Commercials",
    copy: "Punchy, product-first films for launches and drops that make a small-batch brand feel impossible to scroll past.",
  },
  {
    number: "03",
    icon: Play,
    title: "Serialized Short-Form",
    copy: "Distinct characters and repeatable worlds built to earn the next view — and give your brand a series, not just a single post.",
  },
];

const processSteps = [
  {
    number: "01",
    title: "Brief",
    copy: "Tell me about the product, who it's for, and what the video needs to do. We agree the format, scope, and timeline before anything is made.",
  },
  {
    number: "02",
    title: "Concept & script",
    copy: "You get the hook and script first, so the idea is approved before production — no surprises in the final cut.",
  },
  {
    number: "03",
    title: "Production",
    copy: "Visuals, voice, captions, and edit are built end-to-end, structured like a system so versions and hook variants stay consistent.",
  },
  {
    number: "04",
    title: "Delivery & revisions",
    copy: "Final files delivered ready to post, with revisions as agreed at the brief stage. Timeline is confirmed at brief stage, based on scope.",
  },
];

const packages = [
  {
    name: "Single Ad Test",
    recommended: false,
    copy: "One finished ad to test a product, offer, or angle before committing to more.",
    includes: ["1 UGC-style or spec commercial", "Hook, script, voice, captions & edit", "Ready-to-post vertical file"],
  },
  {
    name: "3-Hook Test Pack",
    recommended: true,
    copy: "The same product, three different opening hooks — built for testing what actually stops the scroll.",
    includes: ["3 ad variants with distinct hooks", "Script, voice, captions & edit for each", "Ready-to-post vertical files"],
  },
  {
    name: "Monthly Content Partner",
    recommended: false,
    copy: "A steady flow of short-form ads and series content for brands that post every week.",
    includes: ["Recurring monthly ad/content batch", "Serialized formats where they fit", "Priority in the production queue"],
  },
];

const CONTACT_EMAIL = "georgediepiriye4u@gmail.com";

function mailto(subject: string, body?: string) {
  const params = new URLSearchParams({ subject });
  if (body) params.set("body", body);
  return `mailto:${CONTACT_EMAIL}?${params.toString()}`;
}

const projectBriefBody = [
  "Hi George,",
  "",
  "Product/brand:",
  "What you need:",
  "Deadline:",
  "Budget range:",
  "Links:",
  "",
].join("\n");

// Strongest commercial pieces lead the featured preview, regardless of the
// order they happen to have in the admin dashboard.
const featuredPriority = ["kineta", "noir", "lumen", "solara", "holiday", "chowdeck"];

function priorityRank(video: PortfolioVideo) {
  const title = video.title.toLowerCase();
  const index = featuredPriority.findIndex((term) => title.includes(term));
  return index === -1 ? featuredPriority.length : index;
}

// Brand work leads in the All view; comedy/stickman work follows.
const categoryRank: Record<string, number> = {
  "Commercial Spec Ads": 0,
  "Educational Explainers": 1,
  "Comedy & Skits": 2,
  "Stickman Animation": 3,
};

function displayLabel(video: PortfolioVideo) {
  return video.category === "Commercial Spec Ads" ? "Spec Ad" : video.category;
}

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
  // Only offer filters that actually have work behind them.
  const availableFilters = useMemo(
    () =>
      filters.filter(
        (item) => item === "All" || videos.some((video) => video.category === item),
      ),
    [videos],
  );
  const shown = useMemo(() => {
    const filtered =
      filter === "All"
        ? [...videos]
        : videos.filter((video) => video.category === filter);
    if (filter === "All") {
      filtered.sort(
        (a, b) =>
          (categoryRank[a.category] ?? 99) - (categoryRank[b.category] ?? 99) ||
          priorityRank(a) - priorityRank(b) ||
          a.featuredOrder - b.featuredOrder,
      );
    }
    return filtered;
  }, [filter, videos]);
  const featuredVideos = useMemo(() => {
    const pool = shown.filter(
      (video) => video.featured || priorityRank(video) < featuredPriority.length,
    );
    return pool
      .sort(
        (a, b) => priorityRank(a) - priorityRank(b) || a.featuredOrder - b.featuredOrder,
      )
      .slice(0, 6);
  }, [shown]);
  const previewVideos = featuredVideos.length ? featuredVideos : shown.slice(0, 6);
  const visibleVideos = showAllVideos ? shown : previewVideos;

  async function copyEmail() {
    await navigator.clipboard.writeText(CONTACT_EMAIL);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main>
      <header className="site-nav">
        <a className="wordmark" href="#top" aria-label="MadeByGeorge Studio — home">
          <Image
            src="/logo-icon.svg"
            alt=""
            width={30}
            height={30}
            className="brand-mark"
            priority
          />
          <span className="wordmark-text">
            MadeByGeorge Studio<span>.</span>
          </span>
        </a>
        <nav>
          <a href="#work">Work</a>
          <a href="#services">Services</a>
          <a href="#process">Process</a>
          <a href="#packages">Packages</a>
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
            MadeByGeorge<br />
            Studio<span className="amber">.</span>
          </h1>
          <p className="hero-sub">
            UGC-style ads and commercial spec films for consumer brands —
            scripted, voiced, and edited end-to-end, without a camera or crew.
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
                alt="Portrait of George, creator of MadeByGeorge Studio"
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
        <p className="work-note">
          Commercial pieces below are spec concepts created to demonstrate
          format — offers and claims shown are illustrative — unless labelled
          as client work.
        </p>
        <div className="filter-row">
          {availableFilters.map((item) => (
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
                  {video.duration > 0 && (
                    <span className="duration">
                      {formatDuration(video.duration)}
                    </span>
                  )}
                  <span className="play-button">
                    <Play size={16} fill="currentColor" />
                  </span>
                  <span className="ratio-tag">{video.aspectRatio}</span>
                </div>
                <div className="video-meta">
                  <span className="category-tag">{displayLabel(video)}</span>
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
                One creator.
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

      <section id="process" className="section wrap process-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              HOW IT WORKS <span className="eyebrow-line" />
            </div>
            <h2>
              From brief to <em>final frame.</em>
            </h2>
          </div>
          <p>
            A clear process, agreed up front.
            <br />
            Timeline is confirmed at brief stage.
          </p>
        </div>
        <div className="process-grid">
          {processSteps.map((step) => (
            <article key={step.number} className="process-card">
              <span className="process-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.copy}</p>
            </article>
          ))}
        </div>
        <p className="tools-strip">
          <span>Built with</span> Google Flow · Higgsfield · Gemini ·
          CapCut <em>Plus whatever stack your team already uses.</em>
        </p>
      </section>

      <section id="packages" className="section packages-section">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                PACKAGES <span className="eyebrow-line" />
              </div>
              <h2>
                Start with a test.
                <br />
                <em>Scale what works.</em>
              </h2>
            </div>
            <p>
              Pricing depends on scope and usage.
              <br />
              Ask for a quote — no obligation.
            </p>
          </div>
          <div className="package-grid">
            {packages.map((pack) => (
              <article
                key={pack.name}
                className={`package-card ${pack.recommended ? "recommended" : ""}`}
              >
                {pack.recommended && (
                  <span className="package-badge">RECOMMENDED</span>
                )}
                <h3>{pack.name}</h3>
                <p>{pack.copy}</p>
                <ul>
                  {pack.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <a
                  className={`button ${pack.recommended ? "button-primary" : "button-quiet"}`}
                  href={mailto(`Quote request — ${pack.name}`, projectBriefBody)}
                >
                  Request a quote <ArrowUpRight size={16} />
                </a>
              </article>
            ))}
          </div>
          <p className="packages-note">
            Every package is quoted on scope and usage rights, so you only pay
            for what you actually need. Tell me about the product and I&apos;ll
            reply with a clear price.
          </p>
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
            <p>I came from full-stack engineering — 4+ years building software — so I treat video like a system: structured, repeatable, and shipped cleanly. That might mean a product with something to say, a character with a world of their own, or a complicated idea made instantly clear. The tools help me move quickly. The story always leads.</p>
            <p>I’m based in Nigeria (WAT) and work with consumer brands remotely.</p>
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
                href={mailto("New project — MadeByGeorge Studio", projectBriefBody)}
                className="button button-primary"
              >
                Start a Project <ArrowUpRight size={16} />
              </a>
              <div className="socials">
                <a
                  href="https://linkedin.com/in/georgediepiriye"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="LinkedIn"
                >
                  <Linkedin size={14} /> LinkedIn
                </a>
                <a
                  href="https://x.com/georgediepiriye"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="X"
                >
                  <span className="x-mark">𝕏</span> X
                </a>
                <a
                  href="https://www.tiktok.com/@professor_stick001"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="TikTok"
                >
                  <span className="tiktok">♪</span> TikTok
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
      <footer className="footer wrap">
        <a className="wordmark" href="#top" aria-label="MadeByGeorge Studio — home">
          <Image
            src="/logo-icon.svg"
            alt=""
            width={30}
            height={30}
            className="brand-mark"
          />
          <span className="wordmark-text">
            MadeByGeorge Studio<span>.</span>
          </span>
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
              <span className="category-tag">{displayLabel(selected)}</span>
              <h2>{selected.title}</h2>
              <p>{selected.description}</p>
              <a
                className="button button-primary theater-cta"
                href={mailto(
                  `Start a project like this — ${selected.title}`,
                  projectBriefBody,
                )}
              >
                Start a project like this <ArrowUpRight size={16} />
              </a>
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
