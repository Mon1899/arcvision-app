'use client';

export default function ConfirmModal({ title, message, confirmLabel = 'Confirm', danger = false, busy = false, onConfirm, onCancel }) {
  return (
    <div className="overlay">
      <div className="modal" style={{ maxWidth: 420 }}>
        <h3>{title}</h3>
        <div className="hint" style={{ marginBottom: 20 }}>{message}</div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onCancel} disabled={busy}>Cancel</button>
          <button
            className="btn"
            style={{ background: danger ? 'var(--red)' : 'var(--ink)', color: '#fff' }}
            onClick={onConfirm}
            disabled={busy}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
