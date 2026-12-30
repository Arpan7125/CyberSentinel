import React from 'react';
import { Link } from 'react-router-dom';

const footerLinks = {
  'Scanners': [
    { label: 'URL scanner', href: '/solutions#url-scanner' },
    { label: 'Gmail protection', href: '/solutions#email-security' },
    { label: 'Message analyzer', href: '/solutions#message-analyzer' },
    { label: 'File scanner', href: '/solutions#file-scanner' },
    { label: 'Phone lookup', href: '/solutions#phone-lookup' },
  ],
  'Resources': [
    { label: 'Blog', href: '/blog' },
    { label: 'Documentation', href: '/docs' },
    { label: 'FAQ', href: '/faq' },
    { label: 'Resources hub', href: '/resources' },
  ],
  'Project': [
    { label: 'About', href: '/about' },
    { label: 'Trust', href: '/trust' },
    { label: 'Pricing demo', href: '/pricing' },
    { label: 'Contact', href: '/contact' },
  ],
};

const socialLinks = [];

const legalLinks = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms & Conditions', href: '/terms' },
  { label: 'Cookie Policy', href: '/cookies' },
  { label: 'Security Policy', href: '/security' },
  { label: 'Responsible Disclosure', href: '/responsible-disclosure' },
];

export default function Footer() {
  return (
    <footer className="pub-footer" role="contentinfo">
      {/* Main Footer Grid */}
      <div className="footer-main">
        <div className="footer-main-inner">
          {/* Brand Column */}
          <div className="footer-brand">
            <Link to="/" className="footer-logo" aria-label="CyberSentinel home">
              <span className="pub-logo-mark" aria-hidden="true" />
              <span className="footer-logo-text">CyberSentinel</span>
            </Link>
            <p className="footer-brand-desc">
              A student project that checks suspicious links, messages, files and screenshots, and shows its evidence.
            </p>
            <div className="footer-social">
              {socialLinks.map(s => (
                <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" className="footer-social-link" aria-label={`Follow us on ${s.name}`} title={s.name}>
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Link Columns */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title} className="footer-col">
              <h4 className="footer-col-title">{title}</h4>
              <ul className="footer-col-links">
                {links.map(link => (
                  <li key={link.href}>
                    <Link to={link.href} className="footer-link">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="footer-bottom">
        <div className="footer-bottom-inner">
          <p className="footer-copyright">© {new Date().getFullYear()} CyberSentinel, an MCA student project</p>
          <nav className="footer-legal" aria-label="Legal links">
            {legalLinks.map(link => (
              <Link key={link.href} to={link.href} className="footer-legal-link">{link.label}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
