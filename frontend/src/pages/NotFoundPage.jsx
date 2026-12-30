import React from 'react';
import { Link } from 'react-router-dom';
import SEOHead from '../utils/seo';

export default function NotFoundPage() {
  return (
    <>
      <SEOHead
        title="Page not found"
        description="There is no page at this address."
      />
      <div className="pub-container" style={{ padding: '120px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <h1 style={{ fontSize: 32, fontWeight: 600 }}>Page not found</h1>
        <p style={{ color: 'var(--text-secondary)', maxWidth: 460, lineHeight: 1.6 }}>
          There is no page at this address. It may have moved, or the link may be wrong.
        </p>
        <Link to="/" className="btn-pub btn-pub-primary btn-pub-sm" style={{ marginTop: 12 }}>
          Go to the homepage
        </Link>
      </div>
    </>
  );
}
