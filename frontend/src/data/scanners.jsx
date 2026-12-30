import React from 'react';
import { FileSearch, Image, Link2, Mail, MessageSquareWarning, Phone, Radar, Users } from 'lucide-react';

/**
 * What CyberSentinel does, in one place, for every public page.
 *
 * Describe only what the backend implements. Each `checks` entry maps to code:
 * url_analyzer.py, ml_classifier.py, ocr_processor.py, views.py,
 * intel_views.py and integrations_views.py.
 */
export const SCANNERS = [
  {
    id: 'url-scanner',
    icon: <Link2 size={24} />,
    title: 'URL scanner',
    summary: 'Takes a link apart and shows which parts look like phishing, and why.',
    checks: [
      'Brand names used outside the brand\'s own domain',
      'Look-alike spellings such as paypa1',
      'Raw IP addresses, risky top-level domains and stacked subdomains',
      'Plain HTTP and login keywords in the path',
    ],
    limit: 'It reads the link itself. It does not visit the page, look up WHOIS records or inspect certificates.',
  },
  {
    id: 'email-security',
    icon: <Mail size={24} />,
    title: 'Gmail protection',
    summary: 'Connects to Gmail with read-only access and scans messages for phishing.',
    checks: ['Phishing language, scored by the text classifier', 'Links found in the message'],
    limit: 'It cannot send, delete or change mail.',
  },
  {
    id: 'message-analyzer',
    icon: <MessageSquareWarning size={24} />,
    title: 'Message analyzer',
    summary: 'Scores pasted SMS, WhatsApp and email text, and highlights the words behind the score.',
    checks: ['A scikit-learn text classifier', 'Pressure, impersonation and payment wording'],
    limit: 'A low score means nothing obvious was found. It is not a guarantee.',
  },
  {
    id: 'file-scanner',
    icon: <FileSearch size={24} />,
    title: 'File scanner',
    summary: 'Looks up a file\'s hash on VirusTotal and reports what its engines found.',
    checks: ['SHA-256 hash lookup', 'How many engines flagged the file'],
    limit: 'A file VirusTotal has never seen is reported as unknown, not as safe.',
  },
  {
    id: 'screenshot-scanner',
    icon: <Image size={24} />,
    title: 'Screenshot analyzer',
    summary: 'Reads the text in a screenshot, then checks the message and the first link in it.',
    checks: ['Text extraction with OCR', 'The same message and URL checks as above'],
    limit: 'If no text can be read, it says so instead of returning a score.',
  },
  {
    id: 'phone-lookup',
    icon: <Phone size={24} />,
    title: 'Phone lookup',
    summary: 'Shows the region and carrier for a number, plus any scam reports about it.',
    checks: ['Number format, region and carrier', 'Scam reports from other users'],
    limit: 'A number with no reports may still be a scam.',
  },
  {
    id: 'cyber-intel',
    icon: <Radar size={24} />,
    title: 'Cyber intel feed',
    summary: 'Lists vulnerabilities that are being actively exploited, from CISA\'s public catalog.',
    checks: ['CISA Known Exploited Vulnerabilities', 'A link to the source for every entry'],
    limit: 'If the feed is down, the page says so.',
  },
  {
    id: 'community',
    icon: <Users size={24} />,
    title: 'Community reports',
    summary: 'Lets you report a scam and follow whether staff have reviewed it.',
    checks: ['Search your own reports by number, link or description'],
    limit: 'You see your own reports. Only a phone lookup shows what others reported.',
  },
];
