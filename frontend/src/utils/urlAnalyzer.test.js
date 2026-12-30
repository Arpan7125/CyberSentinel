import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { analyzeUrl, splitHost } from './urlAnalyzer.js';
import RULES from '../data/urlRules.json' with { type: 'json' };
import { validateUrl } from './validation.js';

// Also read by the Django tests, so both versions give the same answers.
const cases = JSON.parse(readFileSync(new URL('../../../shared/url-cases.json', import.meta.url), 'utf8'));

for (const c of cases.scored) {
  test(`scores ${c.url}`, () => {
    const r = analyzeUrl(c.url);
    assert.deepEqual(
      [r.risk_score, r.risk_level, r.threat_indicators.map((i) => i.type)],
      [c.score, c.level, c.rules],
    );
    assert.equal(Math.min(100, r.threat_indicators.reduce((sum, i) => sum + i.points, 0)), c.score);
    assert.equal(validateUrl(c.url), null);
  });
}

for (const c of cases.rejected) {
  test(`rejects "${c.url}"`, () => assert.equal(validateUrl(c.url), c.error));
}

test('rejects a link that is too long', () => {
  assert.equal(validateUrl(`https://example.com/${'a'.repeat(2048)}`), 'That link is too long to check.');
});

test('finds the real domain', () => {
  assert.deepEqual(splitHost('paypal.com.account-check.example'), { subdomain: 'paypal.com', registrable: 'account-check.example' });
  assert.deepEqual(splitHost('www.sbi.co.in'), { subdomain: 'www', registrable: 'sbi.co.in' });
  assert.deepEqual(splitHost('co.in'), { subdomain: '', registrable: 'co.in' });
  assert.deepEqual(splitHost('192.168.1.10'), { subdomain: '', registrable: '192.168.1.10' });
});

test('an official domain is never called safe', () => {
  const text = analyzeUrl('https://www.paypal.com').recommendations.join(' ');
  assert.match(text, /This is PayPal's own domain\. The page itself was not checked/);
  assert.doesNotMatch(text, /safe/i);
});

test('advice on a low score matches what was found', () => {
  assert.equal(
    analyzeUrl('https://evil.blogspot.com/login').recommendations[0],
    'Only minor warning signs were found. That is not a guarantee it is safe.',
  );
});

test('an official domain is never cut down to its ending', () => {
  for (const domain of RULES.brands.flatMap((b) => b.domains)) {
    const parts = domain.split('.');
    if (parts.length === 3 && parts[1].length <= 3) {
      assert.deepEqual(splitHost(`www.${domain}`), { subdomain: 'www', registrable: domain });
    }
  }
  for (const domain of ['irctc.org.in', 'iitb.edu.in', 'example.net.in']) {
    assert.equal(splitHost(domain).registrable, domain);
  }
});
