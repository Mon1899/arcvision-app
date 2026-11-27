'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { CURRENCIES } from '@/lib/currency';
import { todayStr, DEFAULT_CATEGORIES } from '@/lib/helpers';

export default function NewProjectModal({ onClose, onCreated }) {
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [address, setAddress] = useState('');
  const [currency, setCurrency] = useState('EGP');
  const [startDate, setStartDate] = useState(todayStr());
  const [feePercent, setFeePercent] = useState(15);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleCreate() {
    setSaving(true);
    setError('');
    try {
      const { data: userData, error: authErr } = await supabase.auth.getUser();
      if (authErr || !userData?.user?.id) throw new Error('Your session has expired. Please sign in again.');
      const { data: project, error: projErr } = await supabase.from('projects').insert({
        user_id: userData.user.id,
        name: name.trim() || 'Untitled Project',
        client_name: clientName.trim(),
        address: address.trim(),
        currency,
        start_date: startDate,
        fee_percent: Number(feePercent) || 0
      }).select().single();

      if (projErr) throw projErr;

      const catRows = DEFAULT_CATEGORIES.map((n, i) => ({ project_id: project.id, name: n, sort_order: i }));
      const { error: catErr } = await supabase.from('categories').insert(catRows);
      if (catErr) {
        // Roll back the just-created project so users are not left with a broken empty ledger.
        await supabase.from('projects').delete().eq('id', project.id);
        throw new Error(`Project created, but its default categories could not be created: ${catErr.message}`);
      }

      setSaving(false);
      onCreated(project.id);
    } catch (err) {
      setError(err?.message || 'Could not create project.');
      setSaving(false);
    }
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>New project</h3>
        <div className="hint">Open a fresh ledger for a client or apartment. You can rename categories later.</div>
        <div className="field"><label>Project name</label><input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Maadi Apartment — 3rd Floor" /></div>
        <div className="field-row">
          <div className="field"><label>Client name</label><input value={clientName} onChange={e => setClientName(e.target.value)} /></div>
          <div className="field"><label>Currency</label>
            <select value={currency} onChange={e => setCurrency(e.target.value)}>
              {Object.keys(CURRENCIES).map(code => <option key={code} value={code}>{CURRENCIES[code].label}</option>)}
            </select>
          </div>
        </div>
        <div className="field"><label>Address</label><input value={address} onChange={e => setAddress(e.target.value)} /></div>
        <div className="field-row">
          <div className="field"><label>Start date</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
          <div className="field"><label>Engineer fee %</label><input type="number" step="0.5" value={feePercent} onChange={e => setFeePercent(e.target.value)} /></div>
        </div>
        <div className="auth-error">{error}</div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={saving} onClick={handleCreate}>{saving ? 'Creating…' : 'Create ledger'}</button>
        </div>
      </div>
    </div>
  );
}
