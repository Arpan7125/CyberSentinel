/**
 * Score a link from its text alone, in the browser. Nothing is opened or sent.
 *
 * This is the same set of rules as backend/api/url_analyzer.py. Both must pass
 * shared/url-cases.json, so change the two together.
 */
import RULES from '../data/urlRules.json' with { type: 'json' };

export const IPV4_PATTERN = /^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/;

const isAscii = (text) => [...text].every((ch) => ch.codePointAt(0) < 128);

/**
 * Split a link the way browsers read it. By hand, because `new URL` rewrites
 * hosts (`0x7f.1` becomes `127.0.0.1`) in ways the Python version does not.
 */
export function splitLink(value) {
  const link = value.trim().replaceAll('\\', '/');
  const match = link.match(/^([a-z][a-z0-9+.-]*):\/\//i);
  const rest = match ? link.slice(match[0].length) : link;

  const authority = rest.match(/^[^/?#]*/)[0];
  const tail = rest.slice(authority.length).split('#', 1)[0].toLowerCase();
  const at = authority.lastIndexOf('@');
  const host = authority
    .slice(at + 1)
    .toLowerCase()
    .replace(/[\u3002\uff0e\uff61]/g, '.') // Browsers also accept these full-width dots.
    .replace(/:[0-9]*$/, '')
    .replace(/\.$/, '');

  return { scheme: match ? match[1].toLowerCase() : '', host, hasUserinfo: at !== -1, tail };
}

/** Split a host into the part anyone can choose and the domain someone registered. */
export function splitHost(host) {
  if (IPV4_PATTERN.test(host)) return { subdomain: '', registrable: host };
  const labels = host.split('.');
  const size = RULES.twoPartEndings.includes(labels.slice(-2).join('.')) ? 3 : 2;
  return { subdomain: labels.slice(0, -size).join('.'), registrable: labels.slice(-size).join('.') };
}

function officialBrand(host) {
  return RULES.brands.find((b) => b.domains.some((d) => host === d || host.endsWith(`.${d}`)));
}

function namedBrand(host) {
  return RULES.brands.find((b) => {
    const words = host.split(/[.-]/).filter((w) => !b.ignoreWords?.includes(w));
    const named = b.match === 'word' ? words.includes(b.key) : words.some((w) => w.includes(b.key));
    return named || (b.alsoMatch ?? []).some((text) => host.includes(text));
  });
}

function recommendationsFor(score, level, official) {
  if (official) return [`This is ${official.name}'s own domain. The page itself was not checked.`];
  if (level === 'High' || level === 'Critical') {
    return [
      'Do NOT click links, enter passwords, or type bank details on this page.',
      'Close the page immediately if it is already open.',
      'Verify the domain address. Authentic brands use specific domain structures.',
      'If you entered credentials, reset your passwords immediately across all services.',
    ];
  }
  if (level === 'Medium') {
    return [
      'Check the spelling of the address carefully before you open it.',
      'Do not enter passwords or card numbers.',
      "If this link came from someone you don't know, don't open it.",
    ];
  }
  return [
    `${score ? 'Only minor warning signs were found.' : 'No warning signs were found in this URL.'} That is not a guarantee it is safe.`,
    'Always check the browser address bar to ensure you are on the correct site.',
    'A padlock only means the connection is encrypted. Phishing sites have one too.',
  ];
}

export function analyzeUrl(value) {
  const length = [...value.trim()].length;
  const { scheme, host, hasUserinfo, tail } = splitLink(value);
  const labels = host.split('.');
  const ending = labels.at(-1);
  const isIp = IPV4_PATTERN.test(host);
  const official = officialBrand(host);
  let spoofed = null;
  const indicators = [];
  const flag = (type, severity, points, description) => {
    indicators.push({ type, severity, points, description });
  };

  // A brand's own domain clears every rule except text before "@", which is
  // misleading wherever it leads.
  if (isIp) {
    flag('IP Address Host', 'High', 50,
      'The URL uses a raw IP address instead of a domain name, which is extremely rare for legitimate websites.');
  }
  if (scheme === 'http' && !official) {
    flag('Unencrypted Protocol', 'Medium', 20,
      'The site uses HTTP instead of secure HTTPS. Data sent to this site is not encrypted.');
  }
  if (RULES.riskyEndings.includes(ending) && !official) {
    flag('Suspicious Top Level Domain (TLD)', 'High', 25,
      `The domain ends in '.${ending}', an ending often used for spam and phishing.`);
  }
  if (labels.length > 4 && !official) {
    flag('Excessive Subdomains', 'Medium', 15,
      'The URL uses multiple subdomain layers, a common trick to bury the real domain name in the address bar.');
  }
  if (hasUserinfo) {
    flag('Text Before @', 'High', 40,
      "The browser ignores everything before the '@', so that text can pretend to be the site's name.");
  }
  if (!official) {
    if (!isAscii(host) || labels.some((label) => label.startsWith('xn--'))) {
      flag('Encoded International Name', 'Medium', 30,
        'The name uses international letters, which can look the same as ordinary ones.');
    }
    const brand = namedBrand(host);
    if (brand) {
      spoofed = brand.name;
      flag('Brand Spoofing', 'Critical', 60,
        `Uses the name '${spoofed}', but this is not a listed ${spoofed} domain.`);
    }
    const lookalike = RULES.lookalikes.find((x) => host.includes(x.text));
    if (lookalike) {
      spoofed = lookalike.name;
      flag('Typosquatting Detection', 'Critical', 70,
        `The domain uses look-alike characters (like numbers replacing letters) to mimic '${spoofed}'.`);
    }
    const keywords = RULES.pathKeywords.filter((word) => tail.includes(word));
    if (keywords.length) {
      flag('Suspicious Keywords in Path', 'Medium', 10 * keywords.length,
        `The address contains words used on sign-in and payment pages: ${keywords.join(', ')}.`);
    }
    if (length > 75) {
      flag('Abnormal URL Length', 'Low', 10,
        `The URL is exceptionally long (${length} characters), which is often used to conceal the target host.`);
    }
  }

  const score = Math.min(100, indicators.reduce((sum, item) => sum + item.points, 0));
  const level = score < 20 ? 'Low' : score < 50 ? 'Medium' : score < 80 ? 'High' : 'Critical';

  return {
    risk_score: score,
    risk_level: level,
    threat_indicators: indicators,
    details: {
      domain: host,
      protocol: scheme || 'not given',
      subdomain_count: isIp ? 0 : Math.max(0, labels.length - 2),
      has_https: scheme === 'https',
      ip_address_host: isIp,
      brand_spoofing: spoofed !== null,
      spoofed_brand: spoofed,
    },
    recommendations: recommendationsFor(score, level, hasUserinfo ? undefined : official),
  };
}
