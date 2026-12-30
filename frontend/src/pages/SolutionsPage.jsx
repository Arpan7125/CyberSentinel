import React from 'react';
import SEOHead, { schemas } from '../utils/seo';
import ScrollReveal from '../components/ui/ScrollReveal';
import Tilt3D from '../components/ui/Tilt3D';
import { SCANNERS } from '../data/scanners';

export default function SolutionsPage() {
  return (
    <>
      <SEOHead
        title="Scanners"
        description="What each CyberSentinel scanner checks, and what it cannot tell you."
        path="/solutions"
        structuredData={schemas.webpage('Scanners', 'What each CyberSentinel scanner checks, and what it cannot tell you.', '/solutions')}
      />

      <section className="page-hero">
        <div className="pub-container">
          <span className="section-label">Scanners</span>
          <h1 className="page-hero-title">What CyberSentinel checks</h1>
          <p className="page-hero-desc">Every scanner lists what it looks at and where it stops.</p>
        </div>
      </section>

      <section className="page-section">
        <div className="pub-container depth-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          {SCANNERS.map((s, i) => (
            <ScrollReveal key={s.id} delay={(i % 3) * 70} threshold={0.15}>
            <Tilt3D id={s.id} role="article" max={4} className="glass-card" style={{ height: '100%', padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <span style={{ color: 'var(--accent-text)' }}>{s.icon}</span>
              <h2 style={{ fontSize: 19, fontWeight: 700 }}>{s.title}</h2>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{s.summary}</p>
              <ul style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13.5, lineHeight: 1.6 }}>
                {s.checks.map((c) => <li key={c}>{c}</li>)}
              </ul>
              <p style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid var(--border-subtle)', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {s.limit}
              </p>
            </Tilt3D>
            </ScrollReveal>
          ))}
        </div>
      </section>
    </>
  );
}
