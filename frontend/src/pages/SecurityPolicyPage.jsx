import React from 'react';
import SEOHead, { schemas } from '../utils/seo';

const ITEMS = [
  {
    title: 'Hosting',
    body: 'The front end runs on Vercel. The API and database run on Render. Physical security is handled by those providers.',
  },
  {
    title: 'In transit',
    body: 'Production redirects HTTP to HTTPS and sends HSTS headers.',
  },
  {
    title: 'At rest',
    body: 'Phone numbers, organisation names and connected-account tokens are encrypted with Fernet, which uses AES-128 with an integrity check. Other fields are not encrypted by the application.',
  },
  {
    title: 'Access',
    body: 'Admin accounts are created only by an existing admin. Viewing a masked email address writes an audit record.',
  },
];

export default function SecurityPolicyPage() {
  return (
    <>
      <SEOHead
        title="Security policy"
        description="The security measures in the CyberSentinel project."
        path="/security"
        structuredData={schemas.webpage('Security policy', 'The security measures in the CyberSentinel project.', '/security')}
      />

      <section className="page-hero">
        <div className="pub-container">
          <h1 className="page-hero-title">Security policy</h1>
          <p className="page-hero-desc">Last updated: December 30, 2026</p>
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
