import React from 'react';
import SEOHead, { schemas } from '../utils/seo';

export default function DocumentationPage() {
  const sections = [
    {
      title: 'Run it yourself',
      links: [
        { label: 'Local setup', href: 'https://github.com/Arpan7125/CyberSentinel/blob/master/README.md#local-development', desc: 'Start the Django API and the React front end.' },
        { label: 'Deployment', href: 'https://github.com/Arpan7125/CyberSentinel/blob/master/DEPLOYMENT.md', desc: 'Deploy the API to Render and the site to Vercel.' }
      ]
    },
    {
      title: 'How it works',
      links: [
        { label: 'Features and tech stack', href: 'https://github.com/Arpan7125/CyberSentinel/blob/master/README.md#features', desc: 'What each scanner does and what it is built with.' },
        { label: 'Optional integrations', href: 'https://github.com/Arpan7125/CyberSentinel/blob/master/README.md#configuration', desc: 'VirusTotal, Google, Microsoft and email, and what happens without them.' }
      ]
    }
  ];

  return (
    <>
      <SEOHead
        title="Documentation"
        description="Setup, deployment and configuration guides for CyberSentinel."
        path="/docs"
        structuredData={schemas.webpage('Documentation', 'CyberSentinel Developer & Platform guides.', '/docs')}
      />

      {/* Hero Section */}
      <section className="page-hero">
        <div className="pub-container">
          <span className="section-label">Documentation</span>
          <h1 className="page-hero-title">Documentation</h1>
          <p className="page-hero-desc">
            The guides live with the code on GitHub.
          </p>
        </div>
      </section>

      {/* Grid listing */}
      <section className="page-section">
        <div className="pub-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 32 }}>
          {sections.map((sec, i) => (
            <div key={i} className="glass-card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 800, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
                {sec.title}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {sec.links.map((link, idx) => (
                  <a key={idx} href={link.href} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>
                    <h4 style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-text)' }}>{link.label}</h4>
                    <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 4 }}>{link.desc}</p>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
