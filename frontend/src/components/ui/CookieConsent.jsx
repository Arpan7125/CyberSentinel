import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('cs_cookie_consent');
    if (!consent) {
      const timer = setTimeout(() => setVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const accept = (level) => {
    localStorage.setItem('cs_cookie_consent', level);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="cookie-banner" role="dialog" aria-label="Cookie consent">
      <div className="cookie-content">
        <div className="cookie-text">
          <h3 className="cookie-title">🍪 We value your privacy</h3>
          <p className="cookie-desc">
            We store your sign-in session, theme and language in this browser. We run no analytics or advertising.
            Read our{' '}
            <Link to="/cookies" className="cookie-link">Cookie Policy</Link> for more details.
          </p>
        </div>
        <div className="cookie-actions" style={{ paddingRight: 64 }}>
          <button className="cookie-btn cookie-btn-accept" onClick={() => accept('all')}>OK</button>
        </div>
      </div>
    </div>
  );
}
