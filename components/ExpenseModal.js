'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { fmtMoney } from '@/lib/currency';
import { todayStr, uid } from '@/lib/helpers';
import { showToast } from '@/lib/toast';

export default function ExpenseModal({ project, categories, editing, initial, onClose, onSaved }) {
  const src = editing || initial || {};
  const [date, setDate] = useState(src.date || todayStr());
  const [amount, setAmount] = useState(src.amount ?? '');
  const [description, setDescription] = useState(src.description || '');
  const [categoryId, setCategoryId] = useState(src.category_id || (categories[0]?.id || ''));
  const [paidBy, setPaidBy] = useState(src.paid_by || 'engineer');
  const [notes, setNotes] = useState(src.notes || '');
  const [receiptUrl, setReceiptUrl] = useState(editing?.receipt_url || null);
  const [receiptPreview, setReceiptPreview] = useState(editing?.receipt_url || null);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrMsg, setOcrMsg] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3.5 * 1024 * 1024) { showToast('That file is too large (max ~3.5 MB).'); return; }

    setReceiptPreview(URL.createObjectURL(file));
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
      setReceiptUrl(pub.publicUrl);
    } else {
      showToast('Could not upload the receipt.');
    }
    setUploading(false);

    setOcrBusy(true);
    setOcrMsg(null);
    try {
      const base64 = await fileToBase64(file);
      const res = await fetch('/api/ocr-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64.split(',')[1],
          mediaType: file.type || 'image/jpeg',
          categories: categories.map(c => c.name),
          currency: project.currency
        })
      });
      const parsed = await res.json();
      if (parsed.error) throw new Error(parsed.error);
      setOcrMsg(parsed);
    } catch (err) {
      setOcrMsg({ failed: true });
    }
    setOcrBusy(false);
  }

  function applyOcr() {
    if (!ocrMsg || ocrMsg.failed) return;
    if (ocrMsg.amount != null) setAmount(ocrMsg.amount);
    if (ocrMsg.date) setDate(ocrMsg.date);
    if (ocrMsg.description_guess) setDescription(ocrMsg.description_guess);
    if (ocrMsg.category_guess) {
      const m = categories.find(c => c.name.toLowerCase() === String(ocrMsg.category_guess).toLowerCase());
      if (m) setCategoryId(m.id);
    }
    showToast('Suggested values filled in — review before saving.');
  }

  async function handleSave() {
    const amt = Number(amount);
    if (!amt || amt <= 0) { showToast('Enter an amount greater than 0.'); return; }
    setSaving(true);
    const payload = {
      project_id: project.id,
      date, amount: amt,
      description: description.trim(),
      category_id: categoryId || null,
      paid_by: paidBy,
      notes: notes.trim(),
      receipt_url: receiptUrl
    };
    try {
      const result = editing
        ? await supabase.from('expenses').update(payload).eq('id', editing.id)
        : await supabase.from('expenses').insert(payload);
      if (result.error) throw result.error;
      const { error: touchError } = await supabase.from('projects').update({ updated_at: new Date().toISOString() }).eq('id', project.id);
      if (touchError) throw touchError;
      showToast('Expense saved.');
      onSaved();
    } catch (err) {
      showToast(err?.message || 'Could not save expense.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{editing ? 'Edit expense' : 'Add expense'}</h3>
        <div className="hint">Attach a receipt photo and Claude will suggest the amount, date and category — you review before saving.</div>

        <div className="ocr-box">
          <span className="lbl">Receipt photo (optional)</span>
          <input type="file" accept="image/*" onChange={handleFile} />
          {uploading && <div className="ocr-status"><div className="spinner" /> Uploading…</div>}
          {ocrBusy && <div className="ocr-status"><div className="spinner" /> Reading receipt…</div>}
          {ocrMsg && ocrMsg.failed && <div className="ocr-status" style={{ color: 'var(--red)' }}>Couldn&apos;t read this receipt automatically — enter the values by hand.</div>}
          {ocrMsg && !ocrMsg.failed && (
            <div className="ocr-suggest">
              <b>Suggested:</b> {ocrMsg.amount != null ? fmtMoney(ocrMsg.amount, project.currency) : 'amount unclear'}
              {ocrMsg.date ? ` · ${ocrMsg.date}` : ''}{ocrMsg.category_guess ? ` · ${ocrMsg.category_guess}` : ''}
              <div style={{ marginTop: 8 }}><button type="button" className="btn btn-ghost btn-sm" onClick={applyOcr}>Fill form with these values</button></div>
            </div>
          )}
          {receiptPreview && <img src={receiptPreview} alt="Receipt" style={{ maxWidth: 120, borderRadius: 6, marginTop: 8, border: '1px solid var(--line)' }} />}
        </div>

        <div className="field-row">
          <div className="field"><label>Date</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
          <div className="field"><label>Amount</label><input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" /></div>
        </div>
        <div className="field"><label>Description</label><input value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Cement — 20 bags" /></div>
        <div className="field"><label>Category</label>
          <select value={categoryId} onChange={e => setCategoryId(e.target.value)}>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Paid by</label>
          <div className="radio-row">
            <label className="radio-opt"><input type="radio" checked={paidBy === 'engineer'} onChange={() => setPaidBy('engineer')} /> Via engineer</label>
            <label className="radio-opt"><input type="radio" checked={paidBy === 'client-direct'} onChange={() => setPaidBy('client-direct')} /> Client paid directly</label>
          </div>
        </div>
        <div className="field"><label>Notes (optional)</label><textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} /></div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving || uploading} onClick={handleSave}>{saving ? 'Saving…' : 'Save expense'}</button>
        </div>
      </div>
    </div>
  );
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
