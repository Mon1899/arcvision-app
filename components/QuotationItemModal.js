'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { showToast } from '@/lib/toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function QuotationItemModal({ project, categories, editing, onClose, onSaved }) {
  const { t } = useLanguage();
  const [categoryId, setCategoryId] = useState(editing?.category_id || (categories[0]?.id || ''));
  const [description, setDescription] = useState(editing?.description || '');
  const [quantity, setQuantity] = useState(editing?.quantity ?? 1);
  const [unitPrice, setUnitPrice] = useState(editing?.unit_price ?? '');
  const [notes, setNotes] = useState(editing?.notes || '');
  const [saving, setSaving] = useState(false);

  const lineTotal = (Number(quantity) || 0) * (Number(unitPrice) || 0);

  async function handleSave() {
    if (!description.trim()) { showToast('Enter a description.'); return; }
    setSaving(true);
    const payload = {
      project_id: project.id,
      category_id: categoryId || null,
      description: description.trim(),
      quantity: Number(quantity) || 0,
      unit_price: Number(unitPrice) || 0,
      notes: notes.trim()
    };
    try {
      const result = editing
        ? await supabase.from('quotation_items').update(payload).eq('id', editing.id)
        : await supabase.from('quotation_items').insert(payload);
      if (result.error) throw result.error;
      showToast('Saved.');
      onSaved();
    } catch (error) { showToast(error?.message || 'Could not save quotation item.'); }
    finally { setSaving(false); }
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{editing ? t('edit') : t('addQuotationItem')}</h3>
        <div className="field"><label>{t('description')}</label><input value={description} onChange={e => setDescription(e.target.value)} placeholder="e.g. Ceramic tiling — living room" /></div>
        <div className="field"><label>{t('category')}</label>
          <select value={categoryId} onChange={e => setCategoryId(e.target.value)}>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="field-row">
          <div className="field"><label>{t('quantity')}</label><input type="number" step="0.01" value={quantity} onChange={e => setQuantity(e.target.value)} /></div>
          <div className="field"><label>{t('unitPrice')}</label><input type="number" step="0.01" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} placeholder="0.00" /></div>
        </div>
        <div className="hint" style={{ marginBottom: 14 }}>{t('lineTotal')}: {fmtNum(lineTotal)}</div>
        <div className="field"><label>{t('notes')}</label><textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} /></div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" disabled={saving} onClick={handleSave}>{saving ? t('saving') : t('save')}</button>
        </div>
      </div>
    </div>
  );
}

function fmtNum(n) {
  return (Math.round((n || 0) * 100) / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
