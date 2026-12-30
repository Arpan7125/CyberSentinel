/**
 * Client-side input checks.
 *
 * These mirror the server's rules so the user gets an answer immediately
 * instead of after a round trip. They are a convenience, not a control — the
 * server validates independently and is the only thing that decides what is
 * accepted. Keep the two in step: the URL rules here match
 * `validate_url_shape` in backend/api/url_analyzer.py, and the size limits
 * match `MAX_UPLOAD_BYTES` / `MAX_SCAN_TEXT_CHARS` in settings.
 */

import { IPV4_PATTERN, splitLink } from './urlAnalyzer.js';

/** Matches the backend's MAX_UPLOAD_BYTES default. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

/** Matches the backend's MAX_SCAN_TEXT_CHARS default. */
export const MAX_SCAN_TEXT_CHARS = 20000;

export const ACCEPTED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/tiff',
  'image/bmp',
];

/** For the `accept` attribute on a screenshot file input. */
export const IMAGE_ACCEPT_ATTRIBUTE = '.png,.jpg,.jpeg,.webp,.tif,.tiff,.bmp,image/*';

const HOSTNAME_PATTERN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,58}[a-z0-9])$/;

/**
 * Check that a string is a web address we can scan.
 *
 * Returns an error message, or null when the input is usable. The scanner used
 * to send anything at all — `urlparse` never throws, so "hello world" came back
 * with a risk score and a reassuring verdict. Telling someone their typo is
 * safe is worse than telling them nothing.
 */
export function validateUrl(value) {
  const candidate = (value || '').trim();

  if (!candidate) return 'Enter the link you want checked.';
  if ([...candidate].length > 2048) return 'That link is too long to check.';
  if (/\s/.test(candidate)) {
    return "That doesn't look like a link — web addresses don't contain spaces.";
  }

  let { scheme, host } = splitLink(candidate);
  if (!scheme) {
    // "example.com:8080" is a port; "javascript:alert(1)" is a scheme.
    const bare = candidate.match(/^([a-z][a-z0-9+.-]*):/i);
    if (bare && !bare[1].includes('.')) scheme = bare[1].toLowerCase();
  }
  if (scheme && scheme !== 'http' && scheme !== 'https') {
    return `Only http and https links can be checked, not '${scheme}:'.`;
  }

  if (!host) {
    return "That doesn't look like a link. Include the site address, e.g. example.com/page.";
  }
  if (IPV4_PATTERN.test(host)) {
    return host.split('.').every((part) => Number(part) <= 255)
      ? null
      : "That IP address isn't valid.";
  }
  if (!host.includes('.')) {
    return "That doesn't look like a full web address. Include the domain ending, e.g. example.com.";
  }

  if (/[^\x00-\x7f]/.test(host)) {
    // An internationalised domain: convert to its ASCII form before matching.
    // `new URL` would decode a percent sign first, which the server does not.
    if (host.includes('%')) return "That doesn't look like a valid web address. Check it for typos.";
    try {
      host = new URL(`http://${host}`).hostname;
    } catch {
      return "That doesn't look like a valid web address. Check it for typos.";
    }
  }
  if (!HOSTNAME_PATTERN.test(host)) {
    return "That doesn't look like a valid web address. Check it for typos.";
  }

  return null;
}

/** Human-readable file size, for limit messages. */
export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

/**
 * Check a file before it is uploaded.
 *
 * Returns an error message, or null. Without this the user selects a 400 MB
 * file, waits for the whole upload, and learns from a 413 that it was never
 * going to work.
 */
export function validateUpload(file, { maxBytes = MAX_UPLOAD_BYTES, acceptTypes = null } = {}) {
  if (!file) return 'Choose a file first.';
  if (file.size === 0) return 'That file is empty.';

  if (file.size > maxBytes) {
    return `That file is ${formatBytes(file.size)}. The limit is ${formatBytes(maxBytes)}.`;
  }

  if (acceptTypes && file.type && !acceptTypes.includes(file.type)) {
    return "That file type isn't supported. Upload a PNG, JPEG, WebP, TIFF, or BMP image.";
  }

  return null;
}

/** Check scan text length before sending it. */
export function validateScanText(value, { maxChars = MAX_SCAN_TEXT_CHARS } = {}) {
  const text = value || '';
  if (!text.trim()) return 'Paste the message you want scanned.';
  if (text.length > maxChars) {
    return `That message is ${text.length.toLocaleString()} characters. Keep it under ${maxChars.toLocaleString()}.`;
  }
  return null;
}

/**
 * A deliberately permissive email check: enough to catch a typo, not an attempt
 * to implement RFC 5322. The server validates properly.
 */
export function validateEmail(value) {
  const email = (value || '').trim();
  if (!email) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.';
  return null;
}

/**
 * A shape check for phone numbers.
 *
 * Deliberately not a reimplementation of libphonenumber — the server parses the
 * number properly with the `phonenumbers` library and is what actually decides.
 * This only catches the obvious cases (letters, far too few or too many digits)
 * so a typo does not cost a round trip. E.164 allows at most 15 digits, and no
 * national number is shorter than about 7.
 *
 * `required: false` treats an empty value as valid, for optional fields.
 */
export function validatePhone(value, { required = true } = {}) {
  const raw = (value || '').trim();
  if (!raw) return required ? 'Enter a phone number.' : null;

  // Permit the separators people actually type, and a single leading +.
  if (!/^\+?[\d\s().-]+$/.test(raw)) {
    return 'A phone number can only contain digits, spaces and + ( ) - characters.';
  }

  const digits = raw.replace(/\D/g, '');
  if (digits.length < 7) return 'That number looks too short. Include the area code.';
  if (digits.length > 15) return 'That number looks too long to be valid.';

  return null;
}

/** Length guard for a free-text field, so the server does not silently truncate. */
export function validateMaxLength(value, maxChars, label = 'This field') {
  const text = (value || '').trim();
  if (text.length > maxChars) {
    return `${label} must be ${maxChars} characters or fewer.`;
  }
  return null;
}
