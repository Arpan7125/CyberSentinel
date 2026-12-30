import React from 'react';
import SEOHead, { schemas } from '../utils/seo';

const FACTS = [
  {
    title: 'Why it exists',
    body: 'Most scam checkers return a verdict and nothing else. This one shows the evidence, so you can judge it and spot the next one yourself.',
  },
  {
    title: 'Who built it',
    body: 'A three-person MCA team. Arpan Mukherjee owned the backend, the database and the API integration.',
  },
  {
    title: 'What it runs on',
    body: 'React and Vite on the front end, Django REST Framework and Channels behind it, scikit-learn for text classification, and PostgreSQL for data.',
  },
  {
    title: 'The rule we follow',
    body: 'Results come from a check that ran or a source we can link to. When a service is not configured or cannot be reached, the page says so.',
  },
];

export default function AboutPage() {
  return (
    <>
      <SEOHead
        title="About"
        description="CyberSentinel is an MCA project by a team of three students."
        path="/about"
        structuredData={schemas.webpage('About', 'CyberSentinel is an MCA project by a team of three students.', '/about')}
      />

      <section className="page-hero">
        <div className="pub-container">
          <span className="section-label">About</span>
          <h1 className="page-hero-title">A student project about explaining risk</h1>
          <p className="page-hero-desc">CyberSentinel was built by a team of three as an MCA project. It is not a company, and it does not sell security services.</p>
        </div>
      </section>

      <section className="page-section">
        <div className="pub-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          {FACTS.map((item) => (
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
