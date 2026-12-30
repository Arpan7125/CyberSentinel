import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { integrationsService } from '../../services/api';
import { CheckCircle2, Shield, Loader2 } from 'lucide-react';

const SYNC_STEPS = [
  { id: 'connect', label: 'Confirming the connection with Google' },
  { id: 'complete', label: 'Opening your messages' },
];

export default function OAuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  // The state is opaque now — it identifies a pending authorization the server
  // recorded when the flow started, and the server resolves the provider from
  // it. It used to encode the provider id as a "<id>:<random>" prefix and was
  // never verified on the way back.
  const state = searchParams.get('state') || '';
  const code = searchParams.get('code');
  const providerError = searchParams.get('error');
  
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (providerError) {
      setError(
        providerError === 'access_denied'
          ? 'You cancelled the connection. Nothing was changed.'
          : "Google couldn't complete the connection. Try again.",
      );
      return;
    }

    if (!state || !code) {
      setError('This authorization link is incomplete. Start the connection again from Integrations.');
      return;
    }

    const processOAuth = async () => {
      try {
        // Exchange the code. The server verifies `state` against the pending
        // authorization it issued, then stores the provider tokens itself —
        // none of them come back to the browser, so there is nothing to put in
        // localStorage.
        const res = await integrationsService.oauthCallback(code, state);
        if (res && res.email) {
          localStorage.setItem('connected_gmail_email', res.email);
        }
        
        setCurrentStep(1);

        // The email page runs the first scan when it opens.
        navigate('/dashboard/email-scanner', { replace: true });
        
      } catch (err) {
        setError(err.data?.error || err.message || 'Failed to authorize account.');
      }
    };

    processOAuth();
  }, [state, code, providerError, navigate]);

  if (error) {
    return (
      <div className="dash-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', padding: 20 }}>
        <div className="dash-card" style={{ maxWidth: 460, textAlign: 'center', padding: '36px 28px', background: 'var(--bg-secondary)', border: '1px solid var(--border-subtle)', borderRadius: 16, boxShadow: 'var(--shadow-md)' }}>
          <div style={{ color: '#FF3B30', marginBottom: 16, display: 'flex', justifyContent: 'center' }}>
            <Shield size={52} />
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 10, color: 'var(--text-primary)' }}>Gmail Was Not Connected</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14.5, lineHeight: 1.6, marginBottom: 18 }}>
            {error}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <button
              className="btn-pub"
              style={{ padding: '13px 22px', fontSize: 14.5, fontWeight: 700, borderRadius: 10, background: 'var(--accent)', color: '#ffffff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              onClick={() => navigate('/dashboard/email-scanner')}
            >
              Open the Email Scanner
            </button>
            <button
              className="btn-pub btn-pub-secondary"
              style={{ padding: '11px 18px', fontSize: 13.5, fontWeight: 600, borderRadius: 8, background: 'transparent', color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)', cursor: 'pointer' }}
              onClick={() => navigate('/dashboard/integrations')}
            >
              Return to Integrations
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dash-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
      <div className="dash-card" style={{ maxWidth: 450, width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div className="dash-icon-wrapper" style={{ background: 'rgba(175,82,222,0.1)', color: '#AF52DE', margin: '0 auto 16px auto', width: 64, height: 64 }}>
            <Shield size={32} />
          </div>
          <h2 style={{ fontSize: 20, marginBottom: 8 }}>Connecting Your Account</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Please wait while the connection is confirmed and saved.</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {SYNC_STEPS.map((step, index) => {
            const isCompleted = currentStep > index;
            const isCurrent = currentStep === index;

            return (
              <div key={step.id} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ 
                  width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: isCompleted ? '#34C759' : (isCurrent ? 'transparent' : 'var(--bg-secondary)'),
                  border: isCurrent ? '2px solid #AF52DE' : 'none',
                  color: isCompleted ? '#fff' : 'transparent'
                }}>
                  {isCompleted ? <CheckCircle2 size={14} /> : (isCurrent ? <Loader2 size={14} className="spinner" color="#AF52DE" /> : null)}
                </div>
                <div style={{ 
                  flex: 1, 
                  fontSize: 14, 
                  color: isCompleted ? 'var(--text-primary)' : (isCurrent ? '#AF52DE' : 'var(--text-muted)'),
                  fontWeight: isCurrent ? 500 : 400
                }}>
                  {step.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
