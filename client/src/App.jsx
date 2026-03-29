import React, { useState, useRef, useCallback } from 'react';
import {
  Upload, Link, Shield, AlertTriangle, CheckCircle, Clock,
  Download, ChevronRight, X, Eye, Volume2, Trademark, Beer,
  FileVideo, Loader2, RefreshCw, Flag, BarChart3, Sparkles
} from 'lucide-react';

const API = '/api';

const VIOLATION_META = {
  alcohol_minor:  { label: 'Alcohol / Minor', color: '#ff4444', bg: 'rgba(255,68,68,0.1)',   icon: Beer },
  explicit:       { label: 'Explicit Content', color: '#ff8c42', bg: 'rgba(255,140,66,0.1)', icon: Eye },
  hate_speech:    { label: 'Hate Speech',      color: '#ff4444', bg: 'rgba(255,68,68,0.1)',  icon: Volume2 },
  copyright:      { label: 'Copyright / TM',   color: '#ffd166', bg: 'rgba(255,209,102,0.1)', icon: Trademark },
};

const SEVERITY_COLOR = { high: '#ff4444', medium: '#ff8c42', low: '#ffd166' };

const CHECK_OPTIONS = [
  { id: 'alcohol',   label: 'Alcohol / Tobacco near Minors', icon: Beer },
  { id: 'explicit',  label: 'Explicit / Adult Content',      icon: Eye },
  { id: 'hate',      label: 'Hate Speech & Slurs',           icon: Volume2 },
  { id: 'copyright', label: 'Copyright & Trademarks',        icon: Trademark },
];

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function SeverityBadge({ severity }) {
  const colors = { high: '#ff4444', medium: '#ff8c42', low: '#ffd166' };
  const c = colors[severity] || '#9a9990';
  return (
    <span className="mono" style={{
      fontSize: 10, fontWeight: 500, letterSpacing: '0.08em',
      background: `${c}18`, color: c, border: `1px solid ${c}40`,
      padding: '2px 6px', borderRadius: 2, textTransform: 'uppercase'
    }}>
      {severity}
    </span>
  );
}

function ViolationCard({ v, index, onExport }) {
  const [expanded, setExpanded] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [replacementUrl, setReplacementUrl] = useState(null);
  const [genError, setGenError] = useState('');
  const meta = VIOLATION_META[v.type] || { label: v.type, color: '#9a9990', bg: 'rgba(154,153,144,0.1)', icon: Flag };
  const Icon = meta.icon;

  const generateReplacement = async (e) => {
    e.stopPropagation();
    setGenerating(true);
    setGenError('');
    setReplacementUrl(null);
    try {
      const res = await fetch(`${API}/generate-replacement`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          violationType: v.type,
          description: v.description,
          timestampStart: v.timestamp_start,
          timestampEnd: v.timestamp_end,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Generation failed');
      }
      const blob = await res.blob();
      setReplacementUrl(URL.createObjectURL(blob));
    } catch (err) {
      setGenError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      className="animate-in"
      style={{
        background: 'var(--surface2)',
        border: `1px solid var(--border)`,
        borderLeft: `3px solid ${meta.color}`,
        borderRadius: 'var(--radius)',
        overflow: 'hidden',
        animationDelay: `${index * 60}ms`,
        opacity: 0,
      }}
    >
      <div
        onClick={() => setExpanded(e => !e)}
        style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '12px 16px', cursor: 'pointer',
        }}
      >
        <div style={{ background: meta.bg, padding: 6, borderRadius: 4, display: 'flex' }}>
          <Icon size={14} color={meta.color} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontFamily: 'Syne', fontSize: 13, fontWeight: 600 }}>{meta.label}</span>
            <SeverityBadge severity={v.severity} />
            <span className="mono" style={{ fontSize: 11, color: 'var(--text2)' }}>
              {formatTime(v.timestamp_start)} &rarr; {formatTime(v.timestamp_end)}
            </span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {v.description}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div style={{ textAlign: 'right' }}>
            <div className="mono" style={{ fontSize: 10, color: 'var(--text3)' }}>CONFIDENCE</div>
            <div className="mono" style={{ fontSize: 13, color: meta.color }}>
              {Math.round((v.confidence || 0.8) * 100)}%
            </div>
          </div>
          <ChevronRight size={14} color="var(--text3)"
            style={{ transform: expanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
        </div>
      </div>

      {expanded && (
        <div style={{ padding: '0 16px 14px', borderTop: '1px solid var(--border)' }}>
          <div style={{ paddingTop: 12, display: 'grid', gap: 8 }}>
            <div>
              <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'DM Mono', letterSpacing: '0.08em', marginBottom: 4 }}>DESCRIPTION</div>
              <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.7 }}>{v.description}</p>
            </div>
            <div>
              <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'DM Mono', letterSpacing: '0.08em', marginBottom: 4 }}>RECOMMENDED ACTION</div>
              <p style={{ fontSize: 13, color: 'var(--accent)', lineHeight: 1.7 }}>{v.recommendation}</p>
            </div>

            {/* LTX Replacement Generator */}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 4 }}>
              <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'DM Mono', letterSpacing: '0.08em', marginBottom: 8 }}>
                AI REPLACEMENT CLIP
              </div>
              {!replacementUrl && (
                <button
                  onClick={generateReplacement}
                  disabled={generating}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    background: generating ? 'var(--surface3)' : 'var(--accent-dim)',
                    border: `1px solid ${generating ? 'var(--border2)' : 'rgba(232,255,71,0.3)'}`,
                    color: generating ? 'var(--text3)' : 'var(--accent)',
                    padding: '7px 14px', borderRadius: 4, fontSize: 12, fontFamily: 'Syne', fontWeight: 600,
                    cursor: generating ? 'not-allowed' : 'pointer',
                  }}
                >
                  {generating
                    ? <><Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> Generating with LTX Video&hellip;</>
                    : <><Sparkles size={12} /> Generate Replacement Clip</>
                  }
                </button>
              )}
              {genError && (
                <div style={{ fontSize: 12, color: '#ff8888', marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={12} /> {genError}
                </div>
              )}
              {replacementUrl && (
                <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
                  <video
                    src={replacementUrl}
                    controls
                    style={{ width: '100%', borderRadius: 4, border: '1px solid var(--border2)', maxHeight: 240, background: '#000' }}
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <a
                      href={replacementUrl}
                      download={`replacement-${v.type}-${Math.round(v.timestamp_start)}s.mp4`}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: 'var(--surface3)', color: 'var(--text2)',
                        padding: '6px 12px', borderRadius: 4, fontSize: 12,
                        border: '1px solid var(--border2)', textDecoration: 'none',
                      }}
                    >
                      <Download size={11} /> Download MP4
                    </a>
                    <button
                      onClick={generateReplacement}
                      disabled={generating}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 6,
                        background: 'var(--surface3)', color: 'var(--text2)',
                        padding: '6px 12px', borderRadius: 4, fontSize: 12,
                        border: '1px solid var(--border2)', cursor: 'pointer',
                      }}
                    >
                      <RefreshCw size={11} /> Regenerate
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

function Timeline({ violations, duration }) {
  if (!duration || violations.length === 0) return null;
  return (
    <div style={{ position: 'relative', height: 32, background: 'var(--surface2)', borderRadius: 4, overflow: 'hidden', border: '1px solid var(--border)' }}>
      {violations.map((v, i) => {
        const meta = VIOLATION_META[v.type] || { color: '#9a9990' };
        const left = (v.timestamp_start / duration) * 100;
        const width = Math.max(((v.timestamp_end - v.timestamp_start) / duration) * 100, 0.8);
        return (
          <div key={i} title={`${meta.label} @ ${formatTime(v.timestamp_start)}`} style={{
            position: 'absolute', top: 0, bottom: 0,
            left: `${left}%`, width: `${width}%`,
            background: meta.color, opacity: 0.85, minWidth: 3,
          }} />
        );
      })}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', paddingLeft: 8 }}>
        <span className="mono" style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', pointerEvents: 'none' }}>
          {violations.length} violation{violations.length !== 1 ? 's' : ''} detected
        </span>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 4, padding: '12px 16px' }}>
      <div className="mono" style={{ fontSize: 10, color: 'var(--text3)', letterSpacing: '0.08em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: 'Syne', fontSize: 28, fontWeight: 700, color: color || 'var(--text)', lineHeight: 1 }}>{value}</div>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState('upload'); // 'upload' | 'url'
  const [url, setUrl] = useState('');
  const [file, setFile] = useState(null);
  const [checks, setChecks] = useState(['alcohol', 'explicit', 'hate', 'copyright']);
  const [phase, setPhase] = useState('idle'); // idle | uploading | indexing | analyzing | done | error
  const [phaseMsg, setPhaseMsg] = useState('');
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [videoId, setVideoId] = useState('');
  const [videoDuration, setVideoDuration] = useState(null);
  const fileRef = useRef();
  const dropRef = useRef();

  const toggleCheck = (id) => {
    setChecks(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const pollTask = async (taskId) => {
    for (let i = 0; i < 120; i++) {
      await new Promise(r => setTimeout(r, 4000));
      const res = await fetch(`${API}/task/${taskId}`);
      const data = await res.json();
      setPhaseMsg(`Indexing video\u2026 ${data.process?.status || ''} (${i * 4}s)`);
      setProgress(20 + Math.min(i * 1.5, 50));
      if (data.status === 'ready') return data.video_id;
      if (data.status === 'failed') throw new Error('Indexing failed');
    }
    throw new Error('Indexing timed out after 8 minutes');
  };

  const runAnalysis = async (vid) => {
    setPhase('analyzing');
    setPhaseMsg('Running compliance checks with Pegasus\u2026');
    setProgress(75);

    const res = await fetch(`${API}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId: vid, checks })
    });
    if (!res.ok) {
      const e = await res.json();
      throw new Error(e.error || 'Analysis failed');
    }
    return await res.json();
  };

  const handleSubmit = async () => {
    if (checks.length === 0) { setError('Select at least one check type.'); return; }
    if (tab === 'url' && !url.trim()) { setError('Enter a video URL.'); return; }
    if (tab === 'upload' && !file) { setError('Select a video file.'); return; }

    setError('');
    setResult(null);
    setPhase('uploading');
    setProgress(5);

    try {
      let taskId;
      if (tab === 'url') {
        setPhaseMsg('Sending URL to TwelveLabs\u2026');
        const res = await fetch(`${API}/ingest-url`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: url.trim() })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Ingest failed');
        taskId = data.taskId;
      } else {
        setPhaseMsg('Uploading file to TwelveLabs\u2026');
        const form = new FormData();
        form.append('video', file);
        const res = await fetch(`${API}/upload`, { method: 'POST', body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Upload failed');
        taskId = data.taskId;
        setProgress(15);
      }

      setPhase('indexing');
      const vid = await pollTask(taskId);
      setVideoId(vid);

      const analysis = await runAnalysis(vid);
      setProgress(100);
      setResult(analysis);
      setPhase('done');
    } catch (err) {
      setError(err.message);
      setPhase('error');
    }
  };

  const exportReport = () => {
    if (!result) return;
    const report = {
      generated: new Date().toISOString(),
      videoId: result.videoId,
      summary: result.summary,
      checksPerformed: checks,
      totalViolations: result.violations.length,
      bySeverity: {
        high: result.violations.filter(v => v.severity === 'high').length,
        medium: result.violations.filter(v => v.severity === 'medium').length,
        low: result.violations.filter(v => v.severity === 'low').length,
      },
      violations: result.violations
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `compliance-report-${Date.now()}.json`;
    a.click();
  };

  const exportCSV = () => {
    if (!result) return;
    const rows = [
      ['Type', 'Severity', 'Start (s)', 'End (s)', 'Confidence', 'Description', 'Recommendation'],
      ...result.violations.map(v => [
        v.type, v.severity, v.timestamp_start, v.timestamp_end,
        v.confidence, `"${v.description}"`, `"${v.recommendation}"`
      ])
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `compliance-report-${Date.now()}.csv`;
    a.click();
  };

  const reset = () => {
    setPhase('idle'); setResult(null); setError('');
    setFile(null); setUrl(''); setVideoId(''); setProgress(0);
  };

  const highCount = result?.violations.filter(v => v.severity === 'high').length || 0;
  const medCount = result?.violations.filter(v => v.severity === 'medium').length || 0;
  const lowCount = result?.violations.filter(v => v.severity === 'low').length || 0;
  const isRunning = ['uploading', 'indexing', 'analyzing'].includes(phase);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <header style={{
        borderBottom: '1px solid var(--border)',
        padding: '0 32px',
        display: 'flex', alignItems: 'center', gap: 16,
        height: 56, flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 28, height: 28, background: 'var(--accent)', borderRadius: 4,
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Shield size={16} color="var(--black)" strokeWidth={2.5} />
          </div>
          <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 16, letterSpacing: '-0.01em' }}>
            COMPLIANCE GUARDIAN
          </span>
        </div>
        <div style={{
          marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6,
          background: 'var(--accent-dim)', border: '1px solid rgba(232,255,71,0.2)',
          borderRadius: 3, padding: '3px 10px'
        }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent)', animation: 'pulse-dot 2s infinite' }} />
          <span className="mono" style={{ fontSize: 10, color: 'var(--accent)', letterSpacing: '0.08em' }}>
            POWERED BY TWELVELABS PEGASUS
          </span>
        </div>
      </header>

      <main style={{ flex: 1, padding: 32, maxWidth: 960, margin: '0 auto', width: '100%' }}>

        {/* -- Idle / Input phase -- */}
        {phase === 'idle' && (
          <div style={{ display: 'grid', gap: 24 }}>
            <div>
              <h1 style={{ fontSize: 32, fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1 }}>
                Video Compliance Review
              </h1>
              <p style={{ color: 'var(--text2)', marginTop: 6, fontSize: 14 }}>
                AI-powered violation detection with timestamped, auditable reports.
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24 }}>

              {/* Left: video input */}
              <div style={{ display: 'grid', gap: 16 }}>
                {/* Tabs */}
                <div style={{ display: 'flex', gap: 0, border: '1px solid var(--border)', borderRadius: 4, overflow: 'hidden', width: 'fit-content' }}>
                  {[
                    { id: 'upload', label: 'Upload File', icon: Upload },
                    { id: 'url', label: 'Video URL', icon: Link },
                  ].map(t => (
                    <button key={t.id} onClick={() => setTab(t.id)} style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '8px 16px', fontSize: 13, fontWeight: 500,
                      background: tab === t.id ? 'var(--accent)' : 'var(--surface)',
                      color: tab === t.id ? 'var(--black)' : 'var(--text2)',
                      borderRight: '1px solid var(--border)',
                    }}>
                      <t.icon size={13} />
                      {t.label}
                    </button>
                  ))}
                </div>

                {/* Upload drop zone */}
                {tab === 'upload' && (
                  <div
                    ref={dropRef}
                    onClick={() => fileRef.current?.click()}
                    onDragOver={e => { e.preventDefault(); dropRef.current.style.borderColor = 'var(--accent)'; }}
                    onDragLeave={() => { dropRef.current.style.borderColor = 'var(--border2)'; }}
                    onDrop={e => {
                      e.preventDefault();
                      dropRef.current.style.borderColor = 'var(--border2)';
                      const f = e.dataTransfer.files[0];
                      if (f) setFile(f);
                    }}
                    style={{
                      border: '2px dashed var(--border2)', borderRadius: 8,
                      padding: 48, textAlign: 'center', cursor: 'pointer',
                      transition: 'border-color 0.2s',
                      background: file ? 'rgba(232,255,71,0.03)' : 'transparent'
                    }}
                  >
                    <input ref={fileRef} type="file" accept="video/*" style={{ display: 'none' }}
                      onChange={e => setFile(e.target.files[0])} />
                    {file ? (
                      <div>
                        <FileVideo size={32} color="var(--accent)" style={{ margin: '0 auto 12px' }} />
                        <div style={{ fontFamily: 'Syne', fontWeight: 600 }}>{file.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>
                          {(file.size / 1024 / 1024).toFixed(1)} MB
                        </div>
                        <button onClick={e => { e.stopPropagation(); setFile(null); }} style={{
                          marginTop: 12, background: 'var(--surface3)', color: 'var(--text2)',
                          padding: '4px 10px', borderRadius: 3, fontSize: 12
                        }}>
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div>
                        <Upload size={32} color="var(--text3)" style={{ margin: '0 auto 12px' }} />
                        <div style={{ fontFamily: 'Syne', fontWeight: 600 }}>Drop video here</div>
                        <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>
                          or click to browse &mdash; MP4, MOV, AVI, MKV up to 500MB
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* URL input */}
                {tab === 'url' && (
                  <div>
                    <label style={{ fontSize: 12, color: 'var(--text2)', display: 'block', marginBottom: 8 }}>
                      Direct video URL (MP4, YouTube, Vimeo, etc.)
                    </label>
                    <input
                      type="url"
                      value={url}
                      onChange={e => setUrl(e.target.value)}
                      placeholder="https://example.com/video.mp4"
                      style={{
                        width: '100%', padding: '10px 14px',
                        background: 'var(--surface2)', border: '1px solid var(--border2)',
                        borderRadius: 4, color: 'var(--text)', fontSize: 14,
                        fontFamily: 'DM Mono',
                      }}
                    />
                  </div>
                )}

                {error && (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    background: 'var(--red-dim)', border: '1px solid rgba(255,68,68,0.3)',
                    borderRadius: 4, padding: '10px 14px', color: '#ff8888', fontSize: 13
                  }}>
                    <AlertTriangle size={14} />
                    {error}
                  </div>
                )}

                <button
                  onClick={handleSubmit}
                  disabled={checks.length === 0 || (tab === 'url' && !url.trim()) || (tab === 'upload' && !file)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    background: 'var(--accent)', color: 'var(--black)',
                    padding: '12px 24px', borderRadius: 4, fontFamily: 'Syne',
                    fontWeight: 700, fontSize: 14, letterSpacing: '0.02em',
                    opacity: (checks.length === 0 || (tab === 'url' && !url.trim()) || (tab === 'upload' && !file)) ? 0.4 : 1,
                    cursor: (checks.length === 0 || (tab === 'url' && !url.trim()) || (tab === 'upload' && !file)) ? 'not-allowed' : 'pointer',
                  }}
                >
                  <Shield size={16} strokeWidth={2.5} />
                  RUN COMPLIANCE ANALYSIS
                </button>
              </div>

              {/* Right: check selection */}
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ fontSize: 11, color: 'var(--text3)', fontFamily: 'DM Mono', letterSpacing: '0.08em' }}>
                  COMPLIANCE CHECKS
                </div>
                {CHECK_OPTIONS.map(opt => {
                  const active = checks.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      onClick={() => toggleCheck(opt.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '12px 14px', borderRadius: 4, textAlign: 'left',
                        background: active ? 'var(--accent-dim)' : 'var(--surface2)',
                        border: `1px solid ${active ? 'rgba(232,255,71,0.35)' : 'var(--border)'}`,
                        color: active ? 'var(--text)' : 'var(--text2)',
                      }}
                    >
                      <div style={{
                        width: 14, height: 14, borderRadius: 2, flexShrink: 0,
                        background: active ? 'var(--accent)' : 'var(--surface3)',
                        border: `1px solid ${active ? 'transparent' : 'var(--border2)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                      }}>
                        {active && <CheckCircle size={10} color="var(--black)" strokeWidth={3} />}
                      </div>
                      <opt.icon size={14} />
                      <span style={{ fontSize: 13 }}>{opt.label}</span>
                    </button>
                  );
                })}

                <div style={{ marginTop: 8, padding: 12, background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 4 }}>
                  <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'DM Mono', letterSpacing: '0.08em', marginBottom: 6 }}>HOW IT WORKS</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.8 }}>
                    1. Video indexed by TwelveLabs Marengo<br/>
                    2. Pegasus analyzes audio + visual context<br/>
                    3. Violations flagged with exact timestamps<br/>
                    4. Auditable JSON/CSV report generated
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* -- Processing phase -- */}
        {isRunning && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400, gap: 32 }}>
            <div style={{ position: 'relative', width: 80, height: 80 }}>
              <div style={{
                position: 'absolute', inset: 0, border: '2px solid var(--border2)',
                borderRadius: '50%'
              }} />
              <div style={{
                position: 'absolute', inset: 0, border: '2px solid transparent',
                borderTopColor: 'var(--accent)', borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }} />
              <div style={{
                position: 'absolute', inset: 12,
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <Shield size={24} color="var(--accent)" />
              </div>
            </div>

            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: 'Syne', fontSize: 20, fontWeight: 700, marginBottom: 8 }}>
                {phase === 'uploading' && 'Uploading Video'}
                {phase === 'indexing' && 'Indexing with Marengo'}
                {phase === 'analyzing' && 'Analyzing with Pegasus'}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text2)', fontFamily: 'DM Mono' }}>{phaseMsg}</div>
            </div>

            <div style={{ width: 360, background: 'var(--surface2)', borderRadius: 4, overflow: 'hidden', height: 4 }}>
              <div style={{
                height: '100%', background: 'var(--accent)',
                width: `${progress}%`, transition: 'width 0.5s ease',
              }} />
            </div>

            <div style={{ display: 'flex', gap: 32, marginTop: 8 }}>
              {['Upload', 'Index', 'Analyze'].map((step, i) => {
                const phases = ['uploading', 'indexing', 'analyzing'];
                const phaseIdx = phases.indexOf(phase);
                const done = i < phaseIdx;
                const active = i === phaseIdx;
                return (
                  <div key={step} style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%',
                      background: done ? 'var(--green)' : active ? 'var(--accent)' : 'var(--surface3)',
                      border: `1px solid ${done ? 'var(--green)' : active ? 'var(--accent)' : 'var(--border2)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      {done
                        ? <CheckCircle size={12} color="var(--black)" strokeWidth={3} />
                        : <span className="mono" style={{ fontSize: 10, color: active ? 'var(--black)' : 'var(--text3)', fontWeight: 700 }}>{i+1}</span>
                      }
                    </div>
                    <span className="mono" style={{ fontSize: 10, color: active ? 'var(--accent)' : done ? 'var(--green)' : 'var(--text3)', letterSpacing: '0.06em' }}>
                      {step.toUpperCase()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* -- Error phase -- */}
        {phase === 'error' && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400, gap: 16 }}>
            <AlertTriangle size={48} color="var(--red)" />
            <div style={{ fontFamily: 'Syne', fontSize: 20, fontWeight: 700 }}>Analysis Failed</div>
            <div style={{ fontSize: 13, color: 'var(--text2)', fontFamily: 'DM Mono', textAlign: 'center', maxWidth: 480 }}>{error}</div>
            <button onClick={reset} style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'var(--surface2)', color: 'var(--text)', padding: '10px 18px',
              borderRadius: 4, border: '1px solid var(--border2)', fontFamily: 'Syne', fontWeight: 600
            }}>
              <RefreshCw size={14} /> Try Again
            </button>
          </div>
        )}

        {/* -- Results phase -- */}
        {phase === 'done' && result && (
          <div style={{ display: 'grid', gap: 24 }}>

            {/* Top bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>Compliance Report</h2>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                  VIDEO ID: {result.videoId}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={exportCSV} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: 'var(--surface2)', color: 'var(--text2)', padding: '8px 14px',
                  borderRadius: 4, border: '1px solid var(--border2)', fontSize: 13
                }}>
                  <Download size={13} /> Export CSV
                </button>
                <button onClick={exportReport} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: 'var(--surface2)', color: 'var(--text2)', padding: '8px 14px',
                  borderRadius: 4, border: '1px solid var(--border2)', fontSize: 13
                }}>
                  <Download size={13} /> Export JSON
                </button>
                <button onClick={reset} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: 'var(--accent)', color: 'var(--black)', padding: '8px 14px',
                  borderRadius: 4, fontFamily: 'Syne', fontWeight: 700, fontSize: 13
                }}>
                  <RefreshCw size={13} /> New Review
                </button>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
              <StatCard label="TOTAL VIOLATIONS" value={result.violations.length}
                color={result.violations.length === 0 ? 'var(--green)' : 'var(--red)'} />
              <StatCard label="HIGH SEVERITY" value={highCount} color={highCount > 0 ? 'var(--red)' : 'var(--text3)'} />
              <StatCard label="MEDIUM" value={medCount} color={medCount > 0 ? 'var(--orange)' : 'var(--text3)'} />
              <StatCard label="LOW" value={lowCount} color={lowCount > 0 ? 'var(--yellow)' : 'var(--text3)'} />
            </div>

            {/* Summary */}
            {result.summary && (
              <div style={{ background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 4, padding: 16 }}>
                <div className="mono" style={{ fontSize: 10, color: 'var(--text3)', letterSpacing: '0.08em', marginBottom: 8 }}>
                  VIDEO SUMMARY (AI-GENERATED)
                </div>
                <p style={{ fontSize: 14, color: 'var(--text2)', lineHeight: 1.7 }}>{result.summary}</p>
              </div>
            )}

            {/* Timeline */}
            <div>
              <div className="mono" style={{ fontSize: 10, color: 'var(--text3)', letterSpacing: '0.08em', marginBottom: 8 }}>
                VIOLATION TIMELINE
              </div>
              <Timeline violations={result.violations} duration={videoDuration || 600} />
              <div style={{ display: 'flex', gap: 16, marginTop: 8, flexWrap: 'wrap' }}>
                {Object.entries(VIOLATION_META).map(([type, meta]) => (
                  <div key={type} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 10, height: 10, background: meta.color, borderRadius: 2 }} />
                    <span className="mono" style={{ fontSize: 10, color: 'var(--text2)' }}>{meta.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Violations list */}
            <div>
              <div className="mono" style={{ fontSize: 10, color: 'var(--text3)', letterSpacing: '0.08em', marginBottom: 12 }}>
                VIOLATIONS ({result.violations.length}) &mdash; CLICK TO EXPAND
              </div>
              {result.violations.length === 0 ? (
                <div style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center',
                  padding: 48, gap: 12,
                  background: 'var(--surface2)', border: '1px solid var(--border)', borderRadius: 4
                }}>
                  <CheckCircle size={40} color="var(--green)" />
                  <div style={{ fontFamily: 'Syne', fontSize: 18, fontWeight: 700 }}>No Violations Detected</div>
                  <div style={{ fontSize: 13, color: 'var(--text2)' }}>This content passed all selected compliance checks.</div>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 8 }}>
                  {result.violations
                    .sort((a, b) => {
                      const sev = { high: 0, medium: 1, low: 2 };
                      return (sev[a.severity] || 2) - (sev[b.severity] || 2);
                    })
                    .map((v, i) => (
                      <ViolationCard key={i} v={v} index={i} />
                    ))}
                </div>
              )}
            </div>

          </div>
        )}
      </main>
    </div>
  );
}
