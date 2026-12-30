import React from 'react';
import SEOHead, { schemas } from '../utils/seo';

const ITEMS = [
  {
    title: 'No certifications',
    body: 'We hold no SOC 2, ISO 27001 or FedRAMP certification, and we make no claim of GDPR or HIPAA compliance. Do not use this project for regulated or confidential data.',
  },
  {
    title: 'Encryption',
    body: 'The site and its API are served over HTTPS. Phone numbers, organisation names and connected-account tokens are encrypted before they are stored.',
  },
  {
    title: 'Passwords and keys',
    body: 'Passwords are hashed by Django. Admin keys and API keys are stored as hashes.',
  },
  {
    title: 'Gmail access',
    body: 'Connecting Gmail asks for read-only access. You can disconnect it at any time.',
  },
];

export default function TrustCenterPage() {
  return (
    <>
      <SEOHead
        title="Trust"
        description="How CyberSentinel handles your data, and what it is not certified for."
        path="/trust"
        structuredData={schemas.webpage('Trust', 'How CyberSentinel handles your data, and what it is not certified for.', '/trust')}
      />

      <section className="page-hero">
        <div className="pub-container">
          <span className="section-label">Trust</span>
          <h1 className="page-hero-title">What we protect, and what we have not proven</h1>
          <p className="page-hero-desc">CyberSentinel is a student project. It has not been audited and holds no security certifications.</p>
        </div>
      </section>

      <section className="page-section">
        <div className="pub-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          {ITEMS.map((item) => (
            <div key={item.title} className="glass-card" style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={{ fontSize: 17, fontWeight: 700 }}>{item.title}</h2>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
