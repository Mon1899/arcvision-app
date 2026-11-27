'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { fmtMoney } from '@/lib/currency';
import { todayStr, fmtDate, uid } from '@/lib/helpers';
import { showToast } from '@/lib/toast';

export default function RefundModal({ project, expenses, editing, initial, onClose, onSaved }) {
  const src = editing || initial || {};
  const [date, setDate] = useState(src.date || todayStr());
  const [amount, setAmount] = useState(src.amount ?? '');
  const [description, setDescription] = useState(src.description || '');
  const [linkedExpenseId, setLinkedExpenseId] = useState(editing?.linked_expense_id || '');
  const [docUrl, setDocUrl] = useState(editing?.doc_url || null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3.5 * 1024 * 1024) { showToast('That file is too large (max ~3.5 MB).'); return; }
    setUploading(true);
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user?.id) {
      setUploading(false);
      showToast('Your session has expired. Please sign in again.');
      return;
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${userData.user.id}/${project.id}/${uid()}-${safeName}`;
    const { error: upErr } = await supabase.storage.from('attachments').upload(path, file);
    if (!upErr) {
      const { data: pub } = supabase.storage.from('attachments').getPublicUrl(path);
      setDocUrl(pub.publicUrl);
      showToast('Document attached.');
    } else {
      showToast('Could not upload the file.');
    }
    setUploading(false);
  }

  async function handleSave() {
    const amt = Number(amount);
    if (!amt || amt <= 0) { showToast('Enter an amount greater than 0.'); return; }
    setSaving(true);
    const payload = {
      project_id: project.id, date, amount: amt, description: description.trim(),
      linked_expense_id: linkedExpenseId || null, doc_url: docUrl
    };
    try {
      const result = editing
        ? await supabase.from('refunds').update(payload).eq('id', editing.id)
        : await supabase.from('refunds').insert(payload);
      if (result.error) throw result.error;
      const { error: touchError } = await supabase.from('projects').update({ updated_at: new Date().toISOString() }).eq('id', project.id);
      if (touchError) throw touchError;
      showToast('Refund saved.');
      onSaved();
    } catch (err) {
      showToast(err?.message || 'Could not save refund.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{editing ? 'Edit refund' : 'Add refund'}</h3>
        <div className="hint">Use this for money returned to the client — e.g. a returned item or an overcharge correction.</div>
        <div className="field-row">
          <div className="field"><label>Date</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
          <div className="field"><label>Amount</label><input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" /></div>
        </div>
        <div className="field"><label>Description</label><input value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Returned tiles" /></div>
        <div className="field"><label>Linked expense (optional)</label>
          <select value={linkedExpenseId} onChange={e => setLinkedExpenseId(e.target.value)}>
            <option value="">No linked expense</option>
            {expenses.map(e => <option key={e.id} value={e.id}>{fmtDate(e.date)} — {e.description || 'Expense'} ({fmtMoney(e.amount, project.currency)})</option>)}
          </select>
        </div>
        <div className="field">
          <label>Proof document (optional)</label>
          <input type="file" accept="application/pdf,image/*" onChange={handleFile} />
          {uploading && <div className="ocr-status"><div className="spinner" /> Uploading…</div>}
          {docUrl && !uploading && <div style={{ marginTop: 6 }}><a className="link-btn" href={docUrl} target="_blank" rel="noreferrer">View attached file</a></div>}
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving || uploading} onClick={handleSave}>{saving ? 'Saving…' : 'Save refund'}</button>
        </div>
      </div>
    </div>
  );
}
