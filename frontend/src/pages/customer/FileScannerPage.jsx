import React, { useState, useRef } from 'react';
import { UploadCloud, File, AlertTriangle, ShieldCheck, X } from 'lucide-react';
import { scanService } from '../../services/api';
import { MAX_UPLOAD_BYTES, formatBytes, validateUpload } from '../../utils/validation';

export default function FileScannerPage() {
  const [file, setFile] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const chosen = e.target.files?.[0];
    if (!chosen) return;

    setResult(null);

    // Check before uploading. Without this the user waits out the whole
    // transfer only to be told by a 413 that it was never going to work.
    const problem = validateUpload(chosen, { maxBytes: MAX_UPLOAD_BYTES });
    if (problem) {
      setError(problem);
      setFile(null);
      e.target.value = '';
      return;
    }

    setError('');
    setFile(chosen);
  };

  const runScan = async () => {
    if (!file) return;
    setIsScanning(true);
    setResult(null);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    // No synthetic progress bar. The old one advanced by a random 4–15% every
    // 250ms, which meant the number on screen had no relationship to the request
    // at all — it could sit at 90% for a minute or hit 90% before the upload
    // even started. An indeterminate indicator is the honest signal here.
    try {
      const res = await scanService.analyzeFile(formData);
      setResult(res);
    } catch (err) {
      setError(err.data?.error || err.message || 'Failed to analyze file.');
    } finally {
      setIsScanning(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Only a completed VirusTotal lookup supports a verdict. Without one the
  // backend knows the file's extension and nothing else.
  const lookedUp = Boolean(result?.sandboxStatus?.startsWith('VirusTotal verified'));
  const tone = !result ? null
    : result.isDangerous ? { color: '#EF4444', rgb: '239,68,68' }
      : lookedUp && result.risk_level === 'Low' ? { color: '#3EB649', rgb: '62,182,73' }
        : { color: '#FBBF24', rgb: '251,191,36' };
  const verdict = !result ? ''
    : lookedUp
      ? (result.isDangerous ? 'Flagged by VirusTotal engines' : 'No engine called this file malicious')
      : (result.isDangerous ? 'High-risk file type, not scanned' : 'No verdict');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32, paddingBottom: 40, maxWidth: 900, margin: '0 auto' }}>
      
      {/* Header */}
      <div style={{ textAlign: 'center', marginTop: 32 }}>
        <h1 className="page-title" style={{ fontSize: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <File size={40} color="var(--accent)" /> File Reputation Scanner
        </h1>
        {/* Describes what the backend does: SHA-256 the upload and look the hash
            up on VirusTotal. Nothing is executed anywhere, and claiming
            otherwise would misrepresent the verdict's strength. */}
        <p className="page-subtitle" style={{ maxWidth: 620, margin: '0 auto' }}>
          Upload a file up to {formatBytes(MAX_UPLOAD_BYTES)}. We work out its SHA-256 fingerprint and look that up on
          VirusTotal. The file is never run. If VirusTotal has not seen it, or cannot be reached, we
          can only check the file type and say so.
        </p>
      </div>

      {error && (
        <div
          className="glass-card"
          style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 12, border: '1px solid rgba(239,68,68,0.3)' }}
          role="alert"
        >
          <AlertTriangle size={18} color="var(--accent-red)" aria-hidden="true" />
          <span style={{ flex: 1, fontSize: 14, color: 'var(--text-secondary)' }}>{error}</span>
          <button className="btn-pub btn-pub-ghost btn-pub-sm" onClick={() => setError('')}>
            Dismiss
          </button>
        </div>
      )}

      {!result && !isScanning && (
        <div 
          className="glass-card" 
          style={{ 
            padding: 64, 
            display: 'flex', 
            flexDirection: 'column', 
            alignItems: 'center', 
            justifyContent: 'center', 
            border: '2px dashed var(--border-subtle)',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--accent-purple)'; }}
          onDragLeave={(e) => { e.preventDefault(); e.currentTarget.style.borderColor = 'var(--border-subtle)'; }}
          onDrop={(e) => { 
            e.preventDefault(); 
            e.currentTarget.style.borderColor = 'var(--border-subtle)';
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              setFile(e.dataTransfer.files[0]);
            }
          }}
        >
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="visually-hidden"
            id="file-scanner-input"
            aria-describedby="file-scanner-limit"
          />
          
          <UploadCloud size={64} style={{ color: 'var(--text-muted)', marginBottom: 24 }} />
          <h3 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Drag &amp; drop to upload</h3>
          <p style={{ color: 'var(--text-secondary)' }}>or click to browse your computer</p>
          {/* The limit is stated before the upload, not discovered through a 413. */}
          <p id="file-scanner-limit" style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 6 }}>
            Any file type &middot; up to {formatBytes(MAX_UPLOAD_BYTES)}
          </p>
          
          <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
            <span style={{ fontSize: 12, padding: '4px 12px', background: 'var(--bg-tertiary)', borderRadius: 20 }}>PDF</span>
            <span style={{ fontSize: 12, padding: '4px 12px', background: 'var(--bg-tertiary)', borderRadius: 20 }}>EXE</span>
            <span style={{ fontSize: 12, padding: '4px 12px', background: 'var(--bg-tertiary)', borderRadius: 20 }}>ZIP</span>
            <span style={{ fontSize: 12, padding: '4px 12px', background: 'var(--bg-tertiary)', borderRadius: 20 }}>DOCX</span>
          </div>
        </div>
      )}

      {(file && !result && !isScanning) && (
        <div className="glass-card" style={{ padding: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 48, height: 48, background: 'var(--bg-tertiary)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <File size={24} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 16 }}>{file.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{(file.size / 1024 / 1024).toFixed(2)} MB</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn-pub btn-pub-ghost" onClick={reset}>Cancel</button>
            <button className="btn-pub btn-pub-primary" onClick={runScan}>Scan File</button>
          </div>
        </div>
      )}

      {isScanning && (
        <div className="glass-card" style={{ padding: 48, textAlign: 'center' }} role="status" aria-live="polite">
          <h3 style={{ fontSize: 24, fontWeight: 700, marginBottom: 8 }}>Checking reputation…</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>
            Working out the fingerprint of {file.name} and looking it up on VirusTotal.
          </p>

          <div
            className="indeterminate-track"
            style={{ width: '100%', height: 8, background: 'var(--bg-hover)', borderRadius: 4, overflow: 'hidden' }}
          >
            <div className="indeterminate-bar" style={{ height: '100%', background: 'var(--accent-purple)', borderRadius: 4 }} />
          </div>

          <p style={{ marginTop: 16, fontSize: 13, color: 'var(--text-muted)' }}>
            This usually takes a few seconds.
          </p>
        </div>
      )}

      {result && (
        <div className="glass-card" style={{ padding: 32, animation: 'fadeIn 0.5s ease', border: `1px solid rgba(${tone.rgb},0.3)` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32 }}>
            <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
              <div style={{ width: 80, height: 80, borderRadius: '50%', background: `rgba(${tone.rgb},0.1)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: tone.color }}>
                {lookedUp && result.risk_level === 'Low' ? <ShieldCheck size={40} /> : <AlertTriangle size={40} />}
              </div>
              <div>
                <h2 style={{ fontSize: 28, fontWeight: 800, color: tone.color, marginBottom: 4 }}>
                  {verdict}
                </h2>
                <div style={{ fontSize: 16, color: 'var(--text-primary)' }}>{result.fileName} ({result.fileSize})</div>
              </div>
            </div>
            <button className="btn-pub btn-pub-ghost" onClick={reset}>
              <X size={20} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
            <div style={{ background: 'var(--bg-secondary)', padding: 24, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
              <h4 style={{ fontSize: 12, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: 1, marginBottom: 16 }}>Analysis Summary</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Threat Label:</span>
                  <span style={{ fontWeight: 600, color: result.isDangerous ? '#EF4444' : 'var(--text-primary)' }}>{result.threatName}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Engine Detections:</span>
                  <span style={{ fontWeight: 600, color: tone.color }}>{lookedUp ? `${result.detections} / ${result.engines}` : 'Not available'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>VirusTotal lookup:</span>
                  <span style={{ fontWeight: 600 }}>{result.sandboxStatus}</span>
                </div>
              </div>
            </div>

            <div style={{ background: 'var(--bg-secondary)', padding: 24, borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
              <h4 style={{ fontSize: 12, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: 1, marginBottom: 16 }}>File Fingerprint</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: 12, marginBottom: 4 }}>SHA-256 Hash:</div>
                  <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', wordBreak: 'break-all', background: 'rgba(0,0,0,0.2)', padding: 8, borderRadius: 4 }}>
                    {result.hash}
                  </div>
                </div>
                {result.isDangerous && (
                  <div style={{ padding: 12, background: 'rgba(239,68,68,0.1)', borderLeft: '3px solid #EF4444', fontSize: 13, color: '#ffb3b3', marginTop: 8 }}>
                    Do not open this file unless you are sure where it came from.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
