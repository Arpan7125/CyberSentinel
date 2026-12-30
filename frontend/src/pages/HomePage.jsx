import React, { useState } from 'react';
import SEOHead, { schemas } from '../utils/seo';
import ScrollReveal from '../components/ui/ScrollReveal';
import LinkChecker from '../components/ui/LinkChecker';
import ScanSphere from '../components/ui/ScanSphere';
import { EXAMPLES } from '../data/linkExamples';
import { REPO_URL, RUNS_URL, fileUrl } from '../data/repo';
import { SCANNERS } from '../data/scanners';
import { analyzeUrl } from '../utils/urlAnalyzer';

const OPENING_LEVEL = analyzeUrl(EXAMPLES[0].url).risk_level;

const PARTS = [
  {
    name: 'Browser rules',
    text: 'Check a link on this page, without a request.',
    file: 'frontend/src/utils/urlAnalyzer.js',
  },
  {
    name: 'Django API',
    text: 'Runs every scanner on the server.',
    file: 'backend/api/views.py',
  },
  {
    name: 'scikit-learn classifier',
    text: 'Scores the wording of messages.',
    file: 'backend/api/ml_classifier.py',
  },
  {
    name: 'PostgreSQL',
    text: 'Stores accounts, scans and reports.',
    file: 'backend/api/models.py',
  },
];

const OWNED = [
  { name: 'Backend', text: 'The Django API behind every scanner', file: 'backend/api/views.py' },
  { name: 'Database', text: 'The models and their migrations', file: 'backend/api/models.py' },
  { name: 'API integration', text: 'The client the React app uses to call the API', file: 'frontend/src/services/api.js' },
];

const TESTS = [
  { name: 'Shared link cases', text: 'Links with the score both versions must give', url: fileUrl('shared/url-cases.json') },
  { name: 'API tests', text: 'Django tests for the endpoints and the rules', url: fileUrl('backend/api/tests.py') },
  { name: 'Test runs', text: 'Both suites, run on every push', url: RUNS_URL },
];

function SourceLink({ href, children }) {
  return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
}

function LinkedList({ items }) {
  return (
    <ul className="proof-links">
      {items.map(({ name, text, file, url }) => (
        <li key={name}>
          <SourceLink href={url ?? fileUrl(file)}>{name}</SourceLink>
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

export default function HomePage() {
  const [scan, setScan] = useState({ level: OPENING_LEVEL, checks: 0 });

  return (
    <>
      <SEOHead
        title=""
        description="Check a suspicious link in your browser and see the reasons behind its score. A student project by a three-person MCA team."
        path="/"
        structuredData={schemas.application()}
      />

      <section className="hero-section" aria-label="Check a link">
        <div className="pub-container hero-content">
          <div className="hero-text">
            <h1 className="hero-title">Check it before you click it</h1>
            <p className="hero-subtitle">Paste a link. See the score and the reasons.</p>
            <p className="hero-source"><SourceLink href={REPO_URL}>View the source code</SourceLink></p>
          </div>

          <ScrollReveal className="hero-visual" delay={120}>
            <ScanSphere level={scan.level} checks={scan.checks} />
            <LinkChecker onChecked={(level) => setScan(({ checks }) => ({ level, checks: checks + 1 }))} />
          </ScrollReveal>
        </div>
      </section>

      <section className="proof-section" aria-labelledby="how-built">
        <div className="pub-container">
          <h2 id="how-built">How it is built</h2>
          <ul className="stack-map">
            {PARTS.map(({ name, text, file }) => (
              <li key={name}>
                <SourceLink href={fileUrl(file)}>{name}</SourceLink>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="proof-section" aria-label="Who built it and how it is tested">
        <div className="pub-container proof-pair">
          <div>
            <h2>What Arpan built</h2>
            <p>
              CyberSentinel is a three-person MCA project. Arpan Mukherjee built the backend, the
              database and the API integration.
            </p>
            <LinkedList items={OWNED} />
          </div>
          <div>
            <h2>How it is tested</h2>
            <p>
              The link rules exist twice, in the browser and on the server. Both must pass the same
              cases, so they give the same answer.
            </p>
            <LinkedList items={TESTS} />
          </div>
        </div>
      </section>

      <section className="proof-section" aria-labelledby="all-scanners">
        <div className="pub-container">
          <h2 id="all-scanners">All the scanners</h2>
          <p>The link check above works without an account. The rest need one.</p>
          <dl className="scanner-list">
            {SCANNERS.map(({ id, title, summary, limit }) => (
              <div key={id}>
                <dt>{title}</dt>
                <dd>{summary}</dd>
                <dd className="scanner-limit">{limit}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
