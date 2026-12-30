import React from 'react';
import SEOHead, { schemas } from '../utils/seo';

const ITEMS = [
  {
    title: 'What we store',
    body: 'Your account details and a record of each scan: the link, the start of the message or extracted text, or the file name and hash. If you decline data sharing in Settings, scans are not linked to your account.',
  },
  {
    title: 'What leaves the platform',
    body: 'File hashes are sent to VirusTotal. Screenshots may be sent to OCR.space to read their text. Phone numbers may be sent to IPQualityScore. These run only when the service is configured.',
  },
  {
    title: 'How we use it',
    body: 'To produce your result, your scan history and your reports. We do not sell your data.',
  },
  {
    title: 'Deleting it',
    body: 'Go to Settings, then Danger Zone, then Delete My Account. This removes your account, profile and the scans linked to it, and cannot be undone. Scam reports you submitted are kept, but no longer linked to you.',
  },
];

export default function PrivacyPolicyPage() {
  return (
    <>
      <SEOHead
        title="Privacy policy"
        description="What CyberSentinel stores, and which services it sends data to."
        path="/privacy"
        structuredData={schemas.webpage('Privacy policy', 'What CyberSentinel stores, and which services it sends data to.', '/privacy')}
      />

      <section className="page-hero">
        <div className="pub-container">
          <h1 className="page-hero-title">Privacy policy</h1>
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
