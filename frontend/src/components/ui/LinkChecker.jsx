import React, { useState } from 'react';
import { EXAMPLES } from '../../data/linkExamples';
import { fileUrl } from '../../data/repo';
import { analyzeUrl, splitHost, splitLink } from '../../utils/urlAnalyzer';
import { validateUrl } from '../../utils/validation';

function check(value) {
  const error = validateUrl(value);
  return error ? { error } : { link: value.trim(), result: analyzeUrl(value) };
}

/** Cut a link into the text before the host, the host's two parts, and the rest. */
function dissect(link) {
  const { host, hasUserinfo } = splitLink(link);
  const scheme = link.match(/^[a-z][a-z0-9+.-]*:[\\/]{2}/i)?.[0] ?? '';
  const authority = link.slice(scheme.length).match(/^[^\\/?#]*/)[0];
  const start = scheme.length + authority.lastIndexOf('@') + 1;
  return {
    scheme,
    ignored: hasUserinfo ? link.slice(scheme.length, start) : '',
    ...splitHost(host),
    rest: link.slice(start + host.length),
  };
}

function Part({ text, label, kind }) {
  return (
    <span className={`lc-part lc-part-${kind}`}>
      <span className="lc-part-text">{text}</span>
      {label && <span className="lc-part-label">{label}</span>}
    </span>
  );
}

function CheckedLink({ link }) {
  const { scheme, ignored, subdomain, registrable, rest } = dissect(link);
  return (
    // Scrolls in its own box, because breaking a link across lines hides its shape.
    <div className="lc-link" tabIndex={0} role="group" aria-label="The link that was checked">
      {scheme && <Part text={scheme} kind="plain" />}
      {ignored && <Part text={ignored} label="ignored by the browser" kind="ignored" />}
      {subdomain && <Part text={`${subdomain}.`} label="subdomain" kind="sub" />}
      <Part text={registrable} label="the real domain" kind="real" />
      {rest && <Part text={rest} kind="plain" />}
    </div>
  );
}

function Result({ link, result }) {
  const { risk_score: score, risk_level: level, threat_indicators: rules, recommendations } = result;
  const total = rules.reduce((sum, rule) => sum + rule.points, 0);
  return (
    <>
      <CheckedLink link={link} />
      <p className="lc-verdict" data-level={level}>
        <span className="lc-score">{score}</span>
        <span className="lc-level">{score === 0 ? 'No warning signs found' : `${level} risk`}</span>
      </p>
      {rules.length > 0 && (
        <ul className="lc-rules">
          {rules.map((rule) => (
            <li key={rule.type}>
              <span className="lc-points">+{rule.points}</span>
              <span>{rule.description}</span>
            </li>
          ))}
        </ul>
      )}
      {total > 100 && <p className="lc-note">The points add up to {total}. Scores stop at 100.</p>}
      {score === 0 && <p className="lc-note">This reads the address only. It does not open the page.</p>}
      <p className="lc-advice">{recommendations[0]}</p>
    </>
  );
}

/**
 * Checks a link on the page itself, with the rules the server uses.
 * The link is never opened, stored, sent or made clickable.
 */
export default function LinkChecker({ onChecked }) {
  const [value, setValue] = useState(EXAMPLES[0].url);
  const [outcome, setOutcome] = useState(() => check(EXAMPLES[0].url));

  const run = (link) => {
    const next = check(link);
    setValue(link);
    setOutcome(next);
    if (next.result) onChecked?.(next.result.risk_level);
  };

  return (
    <div className="link-checker">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          run(value);
        }}
      >
        <label htmlFor="link-to-check">Link to check</label>
        <div className="lc-field">
          <input
            id="link-to-check"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck="false"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-invalid={Boolean(outcome.error)}
            aria-describedby={outcome.error ? 'link-error' : undefined}
          />
          <button type="submit" className="btn-pub btn-pub-primary">Check</button>
        </div>
      </form>

      <div className="lc-examples" role="group" aria-label="Examples to try">
        {EXAMPLES.map(({ label, url }) => (
          <button key={url} type="button" onClick={() => run(url)}>{label}</button>
        ))}
      </div>

      <div className="lc-result" aria-live="polite">
        {outcome.error
          ? <p id="link-error" className="lc-error">{outcome.error}</p>
          : <Result {...outcome} />}
      </div>

      <p className="lc-foot">
        Checked in your browser. Nothing was sent.{' '}
        <a href={fileUrl('backend/api/url_analyzer.py')} target="_blank" rel="noopener noreferrer">Read the rules</a>
      </p>
    </div>
  );
}
