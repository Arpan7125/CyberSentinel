import React from 'react';
import { Link } from 'react-router-dom';
import SEOHead, { schemas } from '../utils/seo';
import ScrollReveal from '../components/ui/ScrollReveal';
import Tilt3D from '../components/ui/Tilt3D';
import HeroConsole from '../components/ui/HeroConsole';
import ScanSphere from '../components/ui/ScanSphere';
import { SCANNERS } from '../data/scanners';

const features = SCANNERS.slice(0, 6);

export default function HomePage() {
  return (
    <>
      <SEOHead
        title=""
        description="Check suspicious links, messages, files and screenshots, and see the evidence behind every verdict. A student project by a three-person MCA team."
        path="/"
        structuredData={schemas.application()}
      />

      {/* ── HERO ── */}
      <section className="hero-section" aria-label="Hero">
        <div className="hero-bg-effects">
          <div className="hero-gradient" />
          <div className="hero-grid-pattern" />
          {/* Sized in % of the hero so the blur always finishes inside it. The
              hero clips overflow, and a blurred edge cut by that clip renders as
              a hard rectangular seam rather than a glow. */}
          <div className="ambient-blob" style={{ width: '34%', height: '58%', top: '-8%', left: '-6%' }} />
          <div className="ambient-blob" style={{ width: '30%', height: '54%', top: '6%', right: '-5%', animationDelay: '-9s' }} />
        </div>
        <div className="pub-container hero-content">
          <div className="hero-text">
            <ScrollReveal delay={0}>
              <div className="hero-badge">MCA team project</div>
            </ScrollReveal>
            <ScrollReveal delay={80}>
              <h1 className="hero-title">
                Check it before<br />
                <span className="hero-gradient-text">you click it</span>
              </h1>
            </ScrollReveal>
            <ScrollReveal delay={160}>
              <p className="hero-subtitle">
                Paste a link, message, file or screenshot. CyberSentinel scores the risk and shows you the evidence behind the score.
              </p>
            </ScrollReveal>
            <ScrollReveal delay={240}>
              <div className="hero-actions">
                <Link to="/register" className="btn-pub btn-pub-primary btn-pub-lg">Create an account</Link>
                <Link to="/solutions" className="btn-pub btn-pub-ghost btn-pub-lg">See what it checks</Link>
              </div>
            </ScrollReveal>
          </div>

          <ScrollReveal className="hero-visual" delay={200}>
            <ScanSphere />
            <HeroConsole />
          </ScrollReveal>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="features-section" aria-label="Platform capabilities">
        <div className="pub-container">
          <ScrollReveal>
            <div className="section-header">
              <span className="section-label">Scanners</span>
              <h2 className="section-title-pub">Six ways to check something suspicious</h2>
              <p className="section-desc">Each one says what it found, and says so when it could not check.</p>
            </div>
          </ScrollReveal>
          <div className="features-grid scene-3d depth-in">
            {features.map((f, i) => (
              /* Stagger is capped: past ~6 cards a per-index delay leaves the
                 last card arriving long after the reader has reached it. */
              <ScrollReveal key={i} delay={Math.min(i, 5) * 70}>
                <Tilt3D className="feature-card" style={{ height: '100%', position: 'relative' }}>
                  <span className="tilt-3d-sheen" aria-hidden="true" />
                  <div className="feature-icon" data-depth="2" style={{ color: 'var(--accent)' }}>{f.icon}</div>
                  <h3 className="feature-title" data-depth="1">{f.title}</h3>
                  <p className="feature-desc">{f.summary}</p>
                </Tilt3D>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="how-section" aria-label="How it works">
        <div className="pub-container">
          <ScrollReveal>
            <div className="section-header">
              <span className="section-label">How it works</span>
              <h2 className="section-title-pub">From suspicious to explained</h2>
            </div>
          </ScrollReveal>
          <div className="how-steps depth-in">
            <ScrollReveal className="how-step" delay={0}>
              <div className="how-number">01</div>
              <h3>You submit it</h3>
              <p>Paste a link or message, upload a file or screenshot, or connect Gmail with read-only access.</p>
            </ScrollReveal>
            <div className="how-connector" />
            <ScrollReveal className="how-step" delay={200}>
              <div className="how-number">02</div>
              <h3>It gets checked</h3>
              <p>Links go through phishing rules, text through a scikit-learn classifier, and file hashes through VirusTotal.</p>
            </ScrollReveal>
            <div className="how-connector" />
            <ScrollReveal className="how-step" delay={400}>
              <div className="how-number">03</div>
              <h3>You see why</h3>
              <p>You get a risk score, the signals behind it and what to do next. If a check could not run, the result says so.</p>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="cta-section" aria-label="Call to action">
        <ScrollReveal className="pub-container cta-content">
          <h2 className="cta-title">Got something suspicious?</h2>
          <p className="cta-desc">Create an account and run it through a scanner.</p>
          <div className="cta-actions">
            <Link to="/register" className="btn-pub btn-pub-primary btn-pub-lg">Create an account</Link>
            <Link to="/about" className="btn-pub btn-pub-outline btn-pub-lg">About the project</Link>
          </div>
        </ScrollReveal>
      </section>
    </>
  );
}
