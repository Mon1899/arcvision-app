'use client';
import { useState } from 'react';
import { todayStr } from '@/lib/helpers';

export default function AiModeFab({ project, categories, onExpenseSuggestion, onPaymentSuggestion, onRefundSuggestion }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit() {
    if (!text.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/ai-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          categories: categories.map(c => c.name),
          currency: project.currency,
          todayDate: todayStr()
        })
      });
      const parsed = await res.json();
      if (parsed.error) throw new Error(parsed.error);
      setOpen(false);
      setText('');
      if (parsed.type === 'payment') onPaymentSuggestion(parsed);
      else if (parsed.type === 'refund') onRefundSuggestion(parsed);
      else onExpenseSuggestion(parsed);
    } catch (e) {
      setError("Couldn't understand that — try rephrasing, or enter it manually.");
    }
    setBusy(false);
  }

  return (
    <>
      <button id="aiFab" onClick={() => setOpen(true)}>✦ AI mode</button>
      {open && (
        <div className="overlay">
          <div className="modal">
            <h3>✦ Add with AI</h3>
            <div className="hint">Describe what happened in plain language. Claude will work out whether it&apos;s an expense, a payment, or a refund, and pre-fill the form — you always review before saving.</div>
            <div className="field"><textarea rows={4} value={text} onChange={e => setText(e.target.value)} placeholder="e.g. Paid 3,500 EGP to the electrician yesterday, client covered it directly" /></div>
            {busy && <div className="ocr-status"><div className="spinner" /> Reading…</div>}
            {error && <div className="ocr-status" style={{ color: 'var(--red)' }}>{error}</div>}
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn btn-primary" disabled={busy} onClick={handleSubmit}>Interpret entry</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
