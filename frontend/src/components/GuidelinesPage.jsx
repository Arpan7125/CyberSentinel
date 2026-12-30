import React from 'react';
import { BookOpen, Mail, MessageSquare, HelpCircle } from 'lucide-react';

export default function GuidelinesPage() {
  return (
    <div style={{
      padding: '40px',
      height: '100%',
      overflowY: 'auto',
      color: 'var(--text-primary)'
    }}>
      {/* Header */}
      <div style={{ marginBottom: 40, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 24 }}>
        <h1 className="section-title text-gradient-orange" style={{ fontSize: 32, marginBottom: 8 }}>
          OPERATIONAL PROTOCOLS
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
          Security Node Guidance & Integration Instructions
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 32 }}>
        
        {/* Left Column — Detailed Guide */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          
          {/* Section 1: Features Guidance */}
          <div className="glass-card" style={{ padding: 32 }}>
            <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
              <BookOpen size={20} style={{ color: 'var(--accent-orange)' }} />
              SYSTEM CORE FUNCTIONALITY
            </h2>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-accent)', marginBottom: 6 }}>📝 TEXT SCANNER</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  Paste email content, SMS messages, or chat transcripts into the input field. A trained text model and a set of rules look for <strong>urgency</strong>, <strong>requests for login details</strong>, <strong>payment demands</strong> and <strong>risky links</strong>, then give a score from 0 to 100.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-accent)', marginBottom: 6 }}>🔗 URL LINK SCANNER</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  Checks the address only, and never opens the page. It looks for number-for-letter swaps, international letters, endings often used for spam (e.g. <code>.xyz</code>, <code>.tk</code>), and names such as PayPal or Netflix on domains we do not list as theirs. Finding nothing does not mean a link is safe.
                </p>
              </div>

              <div>
                <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-accent)', marginBottom: 6 }}>📸 SCREENSHOT OCR SCAN</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  Upload screenshots of doubtful login windows, email bodies, or text messages. Text recognition (OCR) reads the words in the image, and the text scanner checks them. Depending on how the server is set up, the image may be sent to OCR.space to be read.
                </p>
              </div>
              
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-accent)', marginBottom: 6 }}>🧠 AWARENESS QUIZ</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  Enter the educational portal to practice identifying realistic phishing scripts. Each challenge presents a scenario, sender address, and body. Mark it as a scam or not, then read the explanation and the clues.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Gmail API Credentials Setup */}
          <div className="glass-card" style={{ padding: 32 }}>
            <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
              <Mail size={20} style={{ color: 'var(--accent-orange)' }} />
              GMAIL IMPORT INTEGRATION SETUP
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.6 }}>
              CyberSentinel uses the Gmail API to read and scan your five most recent inbox messages. Whoever runs the server sets this up once:
            </p>
            
            <ol style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <li>
                Visit the <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-orange)', fontWeight: 700 }}>Google Cloud Console</a> and create a new project named <strong>CyberSentinel</strong>.
              </li>
              <li>
                Navigate to the <strong>API Library</strong> page, search for the <strong>Gmail API</strong>, and click <strong>Enable</strong>.
              </li>
              <li>
                Go to the <strong>OAuth Consent Screen</strong> configuration. Select <strong>External</strong> access, set up the app details, and add your email to the <strong>Test Users</strong> list (since the app is in developer mode).
              </li>
              <li>
                Open the <strong>Credentials</strong> tab. Click <strong>Create Credentials</strong> and select <strong>OAuth Client ID</strong>. Set the Application Type to <strong>Web Application</strong>.
              </li>
              <li>
                Add the site address to <strong>Authorized JavaScript Origins</strong>, and the server's <code>GOOGLE_OAUTH_REDIRECT_URI</code> value to <strong>Authorized Redirect URIs</strong>.
              </li>
              <li>
                Click <strong>Create</strong> to retrieve your <strong>Client ID</strong> and <strong>Client Secret</strong>.
              </li>
              <li>
                Set them on the server as <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code>. Each user can then connect Gmail from <strong>Connected Accounts</strong>.
              </li>
            </ol>
            
            <div style={{
              marginTop: 20,
              padding: 14,
              background: 'rgba(255, 90, 31, 0.03)',
              border: '1px dashed var(--accent-orange-glow)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 12.5,
              color: 'var(--text-secondary)'
            }}>
              💡 <strong>Note:</strong> Until Gmail is connected, the email page shows made-up sample messages, marked as samples.
            </div>
          </div>

          {/* Section 3: SMS Dispatch Setup */}
          <div className="glass-card" style={{ padding: 32 }}>
            <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
              <MessageSquare size={20} style={{ color: 'var(--accent-orange)' }} />
              TWILIO SMS INTEGRATION SETUP
            </h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.6 }}>
              After a message scan with a high score, you can choose to text a summary to a phone number. It is sent through your own Twilio account. Nothing is sent automatically.
            </p>

            <ol style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <li>
                Create an account at <a href="https://www.twilio.com/" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-orange)', fontWeight: 700 }}>Twilio</a>.
              </li>
              <li>
                Acquire a virtual <strong>Twilio Phone Number</strong> from the Twilio dashboard.
              </li>
              <li>
                Copy the <strong>Account SID</strong> and <strong>Auth Token</strong> credentials from your Twilio console homepage.
              </li>
              <li>
                Save the SID, auth token and sending number to your account's integration settings. There is no form for this in the dashboard yet. It is done through the <code>/api/integrations/config/</code> endpoint.
              </li>
              <li>
                Scan a message in the <strong>Message Analyzer</strong>. If it scores above 50, use <strong>Warn someone</strong> to send the text.
              </li>
            </ol>
            
            <div style={{
              marginTop: 20,
              padding: 14,
              background: 'rgba(255, 90, 31, 0.03)',
              border: '1px dashed var(--accent-orange-glow)',
              borderRadius: 'var(--radius-sm)',
              fontSize: 12.5,
              color: 'var(--text-secondary)'
            }}>
              💡 <strong>Note:</strong> If Twilio is not set up, no text is sent and the page tells you so.
            </div>
          </div>

        </div>

        {/* Right Column — Quick Reference Checklist */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          
          {/* Quick Stats Card */}
          <div className="glass-card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 14, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16 }}>
              🚩 THREAT RED FLAGS
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 12.5, color: 'var(--text-secondary)' }}>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>1. High Urgency</strong>
                <div style={{ marginTop: 4, lineHeight: 1.5 }}>Demands immediate action with account termination threats.</div>
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>2. Character Spoofing</strong>
                <div style={{ marginTop: 4, lineHeight: 1.5 }}>Using lookalike letters (homoglyphs) like <code>paypa1</code> instead of <code>paypal</code>.</div>
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>3. Sender Mismatch</strong>
                <div style={{ marginTop: 4, lineHeight: 1.5 }}>Email claiming to be from Amazon but sent from <code>alert-ops@web-verification.info</code>.</div>
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>4. Attachment Danger</strong>
                <div style={{ marginTop: 4, lineHeight: 1.5 }}>Unusual files (<code>.exe</code>, <code>.html</code>, <code>.zip</code>) claiming to be receipts.</div>
              </div>
            </div>
          </div>

          {/* Quick FAQ */}
          <div className="glass-card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 14, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <HelpCircle size={15} style={{ color: 'var(--accent-orange)' }} /> FAQ
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 4 }}>Is my data secure?</strong>
                Other users cannot open your scan history. CyberSentinel staff can see saved scans, including the text you submitted.
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 4 }}>Does anything leave the server?</strong>
                Message and link checks run on our server. Depending on how it is set up, screenshots may go to OCR.space, file fingerprints to VirusTotal, and phone numbers to a phone reputation service.
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
