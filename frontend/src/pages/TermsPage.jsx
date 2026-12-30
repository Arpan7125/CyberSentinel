import React from 'react';
import SEOHead, { schemas } from '../utils/seo';

export default function TermsPage() {
  return (
    <>
      <SEOHead
        title="Terms & Conditions"
        description="CyberSentinel subscription terms, acceptable usage policies, and platform service agreements."
        path="/terms"
        structuredData={schemas.webpage('Terms', 'Platform usage terms and conditions.', '/terms')}
      />

      <section className="page-hero">
        <div className="pub-container">
          <h1 className="page-hero-title">Terms & Conditions</h1>
          <p className="page-hero-desc">Last updated: July 8, 2026</p>
        </div>
      </section>

      <section className="page-section">
        <div className="pub-container" style={{ maxWidth: 800 }}>
          <div className="glass-card" style={{ padding: 36, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h3 style={{ fontSize: 18, fontWeight: 800 }}>1. Acceptable Use</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              Do not use the scanners to attack or disrupt CyberSentinel or anyone else. Uploaded files are never run. The scanners are for checking things you think may be harmful.
            </p>

            <h3 style={{ fontSize: 18, fontWeight: 800 }}>2. Plan Subscriptions billing</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              CyberSentinel is a student project. The plans shown on the site are samples, and no payment is taken. Results are a decision aid and come with no warranty.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
