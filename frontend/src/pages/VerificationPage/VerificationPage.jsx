import React, { useState, useEffect, useCallback } from 'react';
import { pendingApi } from '../../api/client';
import './VerificationPage.css';

const FIELDS = ['name', 'title', 'phone', 'email', 'linkedin'];
const FIELD_LABELS = { name: 'Name', title: 'Title', phone: 'Phone', email: 'Email', linkedin: 'LinkedIn' };

function diffValue(oldVal, newVal) {
  return (oldVal ?? '') !== (newVal ?? '');
}

function ReviewList({ reviews }) {
  if (!reviews || reviews.length === 0)
    return <span className="vp-empty">— no reviews —</span>;
  return (
    <ul className="vp-review-list">
      {reviews.map((r, i) => (
        <li key={i}>
          <span className="vp-stars">{'★'.repeat(Math.round(r.rating || 5))}</span>
          <span className="vp-review-text">"{r.text}"</span>
          <span className="vp-review-author">— {r.author}</span>
        </li>
      ))}
    </ul>
  );
}

function ChangeCard({ change, onApprove, onReject }) {
  const [busy, setBusy] = useState(false);

  // Default: every field is selected, reviews are selected.
  const [selected, setSelected] = useState(() => {
    const init = { reviews: true };
    FIELDS.forEach(f => { init[f] = true; });
    return init;
  });

  const toggle = (key) =>
    setSelected(prev => ({ ...prev, [key]: !prev[key] }));

  const toggleAll = (value) =>
    setSelected(() => {
      const next = { reviews: value };
      FIELDS.forEach(f => { next[f] = value; });
      return next;
    });

  const allChecked = selected.reviews && FIELDS.every(f => selected[f]);
  const noneChecked = !selected.reviews && FIELDS.every(f => !selected[f]);

  const handleApprove = async () => {
    const fields = FIELDS.filter(f => selected[f]);
    setBusy(true);
    try {
      await onApprove(change.empId, { fields, reviews: selected.reviews });
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    setBusy(true);
    try { await onReject(change.empId); } finally { setBusy(false); }
  };

  const reviewsDiffer =
    JSON.stringify(change.old_reviews) !== JSON.stringify(change.new_reviews);

  const sourceLabel = change.source === 'webhook' ? 'Live edit (webhook)' : 'Sync detection';
  const updatedAt = new Date(change.updated_at).toLocaleString();

  return (
    <div className="vp-card">
      <div className="vp-card-header">
        <div>
          <span className="vp-emp-id">{change.empId}</span>
          <span className="vp-source-badge">{sourceLabel}</span>
        </div>
        <span className="vp-time">{updatedAt}</span>
      </div>

      <div className="vp-bulk-toggle">
        <label>
          <input
            type="checkbox"
            checked={allChecked}
            ref={el => {
              if (el) el.indeterminate = !allChecked && !noneChecked;
            }}
            onChange={(e) => toggleAll(e.target.checked)}
          />
          <span>Select all fields</span>
        </label>
      </div>

      <table className="vp-diff-table">
        <thead>
          <tr>
            <th className="vp-col-apply">Apply</th>
            <th>Field</th>
            <th>Current (DB)</th>
            <th>Pending (Sheet)</th>
          </tr>
        </thead>
        <tbody>
          {FIELDS.map(f => {
            const changed = diffValue(change[`old_${f}`], change[`new_${f}`]);
            return (
              <tr key={f} className={changed ? 'vp-row-changed' : ''}>
                <td className="vp-col-apply">
                  <input
                    type="checkbox"
                    aria-label={`Apply ${FIELD_LABELS[f]}`}
                    checked={!!selected[f]}
                    onChange={() => toggle(f)}
                  />
                </td>
                <td className="vp-field-name">{FIELD_LABELS[f]}</td>
                <td className="vp-old">{change[`old_${f}`] || <span className="vp-empty">—</span>}</td>
                <td className="vp-new">
                  {change[`new_${f}`] || <span className="vp-empty">—</span>}
                  {changed && <span className="vp-changed-badge">changed</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {(change.old_reviews?.length > 0 || change.new_reviews?.length > 0) && (
        <div className={`vp-reviews-section${reviewsDiffer ? ' vp-reviews-changed' : ''}`}>
          <div className="vp-reviews-col">
            <h4>Reviews — Current (DB){reviewsDiffer && <span className="vp-changed-badge">changed</span>}</h4>
            <ReviewList reviews={change.old_reviews} />
          </div>
          <div className="vp-reviews-col">
            <h4>
              <label className="vp-reviews-toggle">
                <input
                  type="checkbox"
                  checked={!!selected.reviews}
                  onChange={() => toggle('reviews')}
                />
                <span>Reviews — Pending (Sheet)</span>
              </label>
            </h4>
            <ReviewList reviews={change.new_reviews} />
          </div>
        </div>
      )}

      <div className="vp-actions">
        <button
          className="vp-btn vp-btn-reject"
          disabled={busy}
          onClick={handleReject}
        >
          Reject
        </button>
        <button
          className="vp-btn vp-btn-approve"
          disabled={busy}
          onClick={handleApprove}
        >
          {busy ? 'Saving…' : 'Approve selected'}
        </button>
      </div>
    </div>
  );
}

export default function VerificationPage() {
  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');
  const [toast, setToast]     = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await pendingApi.getAll();
      if (res.success) {
        setChanges(res.data);
      } else {
        setError(res.error || 'Failed to load pending changes');
      }
    } catch (e) {
      setError('Failed to load pending changes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleApprove = async (empId, selection) => {
    const res = await pendingApi.approve(empId, selection);
    if (res.success) {
      setChanges(prev => prev.filter(c => c.empId !== empId));
      const fieldCount = selection?.fields?.length ?? 0;
      const parts = [];
      if (fieldCount) parts.push(`${fieldCount} field${fieldCount === 1 ? '' : 's'}`);
      if (selection?.reviews) parts.push('reviews');
      const detail = parts.length ? ` (${parts.join(' + ')})` : ' (no changes applied)';
      showToast(`Changes for ${empId} approved${detail}.`);
    } else {
      showToast(`Error: ${res.error}`);
    }
  };

  const handleReject = async (empId) => {
    const res = await pendingApi.reject(empId);
    if (res.success) {
      setChanges(prev => prev.filter(c => c.empId !== empId));
      showToast(`Pending change for ${empId} rejected.`);
    } else {
      showToast(`Error: ${res.error}`);
    }
  };

  return (
    <div className="vp-container">
      <div className="vp-header">
        <div>
          <h1 className="vp-title">Sheet Change Verification</h1>
          <p className="vp-subtitle">
            Review Google Sheet edits before they are committed to the database.
          </p>
        </div>
        <button className="vp-refresh-btn" onClick={load} disabled={loading}>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {error && <div className="vp-alert vp-alert-error">{error}</div>}

      {!loading && changes.length === 0 && !error && (
        <div className="vp-empty-state">
          <div className="vp-empty-icon">✓</div>
          <h2>No pending changes</h2>
          <p>All Google Sheet data matches the database.</p>
        </div>
      )}

      {!loading && changes.length > 0 && (
        <p className="vp-count">
          {changes.length} pending {changes.length === 1 ? 'change' : 'changes'}
        </p>
      )}

      <div className="vp-list">
        {changes.map(c => (
          <ChangeCard
            key={c.empId}
            change={c}
            onApprove={handleApprove}
            onReject={handleReject}
          />
        ))}
      </div>

      {toast && <div className="vp-toast">{toast}</div>}
    </div>
  );
}
