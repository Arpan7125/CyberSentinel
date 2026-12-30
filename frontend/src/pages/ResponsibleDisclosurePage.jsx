import React from 'react';
import SEOHead, { schemas } from '../utils/seo';

export default function ResponsibleDisclosurePage() {
  return (
    <>
      <SEOHead
        title="Responsible Disclosure"
        description="Submit vulnerabilities found in CyberSentinel platforms. There is no paid bounty."
        path="/responsible-disclosure"
        structuredData={schemas.webpage('Disclosure Policy', 'Responsible vulnerability reporting guidelines.', '/responsible-disclosure')}
      />

      <section className="page-hero">
        <div className="pub-container">
          <h1 className="page-hero-title">Responsible Disclosure</h1>
          <p className="page-hero-desc">Last updated: July 8, 2026</p>
        </div>
      </section>

      <section className="page-section">
        <div className="pub-container" style={{ maxWidth: 800 }}>
          <div className="glass-card" style={{ padding: 36, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h3 style={{ fontSize: 18, fontWeight: 800 }}>1. Reporting Guidelines</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              If you discover a vulnerability in CyberSentinel software or server systems, please report it through the contact form and leave a way to reach you. This is a student project with no paid bounty, so please give us reasonable time to fix it before publishing details.
            </p>

            <h3 style={{ fontSize: 18, fontWeight: 800 }}>2. Out of Scope Assessments</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
              Social engineering, denial-of-service testing and attacks on our hosting providers are out of scope.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
