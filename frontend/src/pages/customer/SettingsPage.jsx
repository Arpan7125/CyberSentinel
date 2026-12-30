import React, { useEffect, useState } from 'react';
import { useAuth } from '../../AuthContext';
import { authService } from '../../services/api';

export default function SettingsPage() {
  const { logout } = useAuth();
  const [consent, setConsent] = useState(null);
  const [consentSaving, setConsentSaving] = useState(false);
  const [consentError, setConsentError] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('cs_theme') || 'light');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    authService.dataConsent()
      .then(res => { if (!cancelled) setConsent(res); })
      .catch(() => { if (!cancelled) setConsentError('Could not load your data-sharing choice.'); });
    return () => { cancelled = true; };
  }, []);

  const handleConsentChange = async (decision) => {
    setConsentSaving(true);
    setConsentError('');
    try {
      setConsent(await authService.setDataConsent(decision));
    } catch (err) {
      setConsentError(err.message || 'Could not save your choice. Try again.');
    } finally {
      setConsentSaving(false);
    }
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('cs_theme', newTheme);
    document.body.className = '';
    document.body.classList.add(`theme-${newTheme}`);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE MY ACCOUNT') {
      setDeleteError('Type DELETE MY ACCOUNT exactly to confirm.');
      return;
    }

    setDeleting(true);
    setDeleteError('');
    try {
      await authService.deleteAccount();
      // No success dialog: logout() navigates away, so a modal the user has to
      // dismiss before that happens is pure friction.
      await logout();
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete your account. Try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 800 }}>
      <div>
        <h1 className="page-title">Portal Settings</h1>
        <p className="page-subtitle">Choose a theme, manage data sharing, or delete your account</p>
      </div>

      {/* Theme Settings */}
      <div className="glass-card" style={{ padding: 28 }}>
        <h3 className="section-title" style={{ marginBottom: 16 }}>Interface Theme Style</h3>
        <div style={{ display: 'flex', gap: 12 }}>
          {['light', 'dark', 'amber'].map(t => (
            <button
              key={t}
              onClick={() => handleThemeChange(t)}
              className={`btn-pub ${theme === t ? 'btn-pub-primary' : 'btn-pub-secondary'}`}
              style={{ flex: 1, textTransform: 'capitalize' }}
            >
              {t === 'amber' ? '⚡ Amber Glow' : `${t} Mode`}
            </button>
          ))}
        </div>
      </div>

      {/* Data-sharing consent — the answer given in the sign-in dialog, shown
          here so it can actually be changed, as that dialog promises. */}
      <div className="glass-card" style={{ padding: 28 }}>
        <h3 className="section-title" style={{ marginBottom: 12 }}>Data Sharing</h3>

        {consent === null && !consentError && (
          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Loading your choice…</p>
        )}

        {consent && (
          <>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16 }}>
              {consent.status === 'granted'
                ? 'You agreed to CyberSentinel processing your account details and the content you submit to the scanners. Your scans are filed under your account and appear in your reports.'
                : consent.status === 'declined'
                  ? 'You declined. The scanners still work, but results are not linked to your account, so your dashboard and reports will stay empty.'
                  : 'You have not answered yet. You will be asked the next time you open the console.'}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <span
                style={{
                  padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600,
                  background: consent.status === 'granted' ? 'rgba(50,215,75,0.12)' : 'var(--bg-hover)',
                  color: consent.status === 'granted' ? '#32D74B' : 'var(--text-secondary)',
                }}
              >
                {consent.status === 'granted' ? 'Allowed' : consent.status === 'declined' ? 'Not allowed' : 'Not answered'}
              </span>

              {consent.decided_at && (
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Last updated {new Date(consent.decided_at).toLocaleDateString()}
                </span>
              )}

              <button
                className="btn-pub btn-pub-secondary btn-pub-sm"
                onClick={() => handleConsentChange(consent.status === 'granted' ? 'declined' : 'granted')}
                disabled={consentSaving}
                style={{ marginLeft: 'auto' }}
              >
                {consentSaving
                  ? 'Saving…'
                  : consent.status === 'granted' ? 'Withdraw consent' : 'Give consent'}
              </button>
            </div>
          </>
        )}

        {consentError && (
          <p className="field-error" role="alert" style={{ marginTop: 12 }}><span>{consentError}</span></p>
        )}
      </div>

      {/* Danger Zone */}
      <div className="glass-card" style={{ padding: 28, border: '1px solid var(--accent-red)' }}>
        <h3 className="section-title" style={{ color: 'var(--accent-red)' }}>Danger Zone</h3>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 8, marginBottom: 16 }}>
          Permanently delete your CyberSentinel account. This also deletes your scan history. Scam reports you submitted are kept, but no longer linked to you.
        </p>
        <button
          className="btn-pub btn-pub-danger btn-pub-sm"
          onClick={() => setShowDeleteModal(true)}
        >
          Delete My Account
        </button>
      </div>

      {/* Delete Account Modal Dialog */}
      {showDeleteModal && (
        <div className="modal-overlay" style={{ display: 'flex' }}>
          <div className="modal-content modal-md">
            <div className="modal-header">
              <h2 className="modal-title" style={{ color: 'var(--accent-red)' }}>Confirm Account Deletion</h2>
              <button className="modal-close-btn" onClick={() => setShowDeleteModal(false)}>×</button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Are you sure you want to delete your account? This cannot be undone.
              </p>
              <div className="form-group">
                <label htmlFor="delete-confirm" className="form-label-pub">
                  Type <strong style={{ color: 'var(--text-primary)' }}>DELETE MY ACCOUNT</strong> to confirm:
                </label>
                <input
                  id="delete-confirm"
                  type="text"
                  className="form-input-pub"
                  value={deleteConfirmText}
                  onChange={e => { setDeleteConfirmText(e.target.value); if (deleteError) setDeleteError(''); }}
                  aria-invalid={deleteError ? 'true' : undefined}
                  aria-describedby={deleteError ? 'delete-confirm-error' : undefined}
                  autoComplete="off"
                />
              </div>

              {deleteError && (
                <p id="delete-confirm-error" className="field-error" role="alert">
                  <span>{deleteError}</span>
                </p>
              )}
              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button
                  className="btn-pub btn-pub-danger btn-pub-sm"
                  onClick={handleDeleteAccount}
                  disabled={deleting || deleteConfirmText !== 'DELETE MY ACCOUNT'}
                >
                  {deleting ? 'Deleting…' : 'Delete Account'}
                </button>
                <button
                  className="btn-pub btn-pub-secondary btn-pub-sm"
                  onClick={() => setShowDeleteModal(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
