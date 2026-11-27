'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { fmtMoney, CURRENCIES } from '@/lib/currency';
import { todayStr, fmtDate } from '@/lib/helpers';
import { showToast } from '@/lib/toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function WalletPage() {
  const { t } = useLanguage();
  const [userId, setUserId] = useState(null);
  const [settings, setSettings] = useState({ starting_cash: 0, currency: 'EGP' });
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showEntry, setShowEntry] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user?.id) { setEntries([]); setLoading(false); showToast('Please sign in again.'); return; }
    const uid = userData.user.id;
    setUserId(uid);
    const { data: s } = await supabase.from('wallet_settings').select('*').eq('user_id', uid).maybeSingle();
    if (s) setSettings(s);
    const { data: e } = await supabase.from('wallet_entries').select('*').eq('user_id', uid).order('date', { ascending: false });
    setEntries(e || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const income = entries.filter(e => e.kind === 'income').reduce((s, e) => s + Number(e.amount || 0), 0);
  const expense = entries.filter(e => e.kind === 'expense').reduce((s, e) => s + Number(e.amount || 0), 0);
  const cash = Number(settings.starting_cash || 0) + income - expense;

  async function deleteEntry(id) {
    const { error } = await supabase.from('wallet_entries').delete().eq('id', id);
    if (error) { showToast(error.message || 'Could not remove entry.'); return; }
    showToast('Removed.');
    load();
  }

  return (
    <>
      <div id="topbar">
        <div className="row1">
          <div><h1 id="projTitle">{t('myWallet')}</h1><div id="projMeta">{t('walletSubtitle')}</div></div>
        </div>
      </div>
      <div id="content">
        {loading ? <div className="empty-state"><p>…</p></div> : (
          <>
            <div className="stamp-card">
              <div className="stamp-top">
                <div>
                  <div className="stamp-label">{t('inYourPocket')}</div>
                  <div className={`stamp-balance ${cash < 0 ? 'neg' : 'pos'}`}>{fmtMoney(cash, settings.currency)}</div>
                </div>
                <button className="icon-btn" onClick={() => setShowSettings(true)}>⚙ {t('settings')}</button>
              </div>
            </div>
            <div className="stat-grid">
              <div className="stat-card"><div className="lbl">{t('startingCash')}</div><div className="val">{fmtMoney(settings.starting_cash || 0, settings.currency)}</div></div>
              <div className="stat-card"><div className="lbl">{t('added')}</div><div className="val green">{fmtMoney(income, settings.currency)}</div></div>
              <div className="stat-card"><div className="lbl">{t('spent')}</div><div className="val red">{fmtMoney(expense, settings.currency)}</div></div>
            </div>
            <div className="ledger-toolbar">
              <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('walletSubtitle')}</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowEntry('income')}>{t('addMoney')}</button>
                <button className="btn btn-amber btn-sm" onClick={() => setShowEntry('expense')}>{t('addExpense')}</button>
              </div>
            </div>
            {entries.length === 0 ? (
              <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('nothingLoggedYet')}</div>
            ) : (
              <table className="ledger">
                <thead><tr><th>{t('date')}</th><th>{t('description')}</th><th>{t('category')}</th><th style={{ textAlign: 'right' }}>{t('amount')}</th><th></th></tr></thead>
                <tbody>
                  {entries.map(e => (
                    <tr key={e.id}>
                      <td>{fmtDate(e.date)}</td>
                      <td>{e.description || '—'}</td>
                      <td>{e.category || '—'}</td>
                      <td className={`amt-cell ${e.kind === 'expense' ? 'neg' : 'pos'}`}>{e.kind === 'expense' ? '-' : '+'}{fmtMoney(e.amount, settings.currency)}</td>
                      <td><div className="row-actions"><button className="link-btn del" onClick={() => deleteEntry(e.id)}>{t('delete')}</button></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}
      </div>

      {showEntry && (
        <WalletEntryModal
          kind={showEntry}
          onClose={() => setShowEntry(null)}
          onSaved={() => { setShowEntry(null); load(); }}
          userId={userId}
          t={t}
        />
      )}
      {showSettings && (
        <WalletSettingsModal
          settings={settings}
          userId={userId}
          onClose={() => setShowSettings(false)}
          onSaved={() => { setShowSettings(false); load(); }}
          t={t}
        />
      )}
    </>
  );
}

function WalletEntryModal({ kind, onClose, onSaved, userId, t }) {
  const isExpense = kind === 'expense';
  const [date, setDate] = useState(todayStr());
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    const amt = Number(amount);
    if (!amt || amt <= 0) { showToast('Enter an amount greater than 0.'); return; }
    setSaving(true);
    try {
      const { error } = await supabase.from('wallet_entries').insert({
        user_id: userId, kind, date, amount: amt, description: description.trim(), category: isExpense ? category.trim() : ''
      });
      if (error) throw error;
      showToast('Saved.');
      onSaved();
    } catch (error) { showToast(error?.message || 'Could not save entry.'); }
    finally { setSaving(false); }
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{isExpense ? t('addExpense') : t('addMoney')}</h3>
        <div className="field-row">
          <div className="field"><label>{t('date')}</label><input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
          <div className="field"><label>{t('amount')}</label><input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="0.00" /></div>
        </div>
        <div className="field"><label>{t('description')}</label><input value={description} onChange={e => setDescription(e.target.value)} /></div>
        {isExpense && <div className="field"><label>{t('category')}</label><input value={category} onChange={e => setCategory(e.target.value)} /></div>}
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" disabled={saving} onClick={handleSave}>{saving ? t('saving') : t('save')}</button>
        </div>
      </div>
    </div>
  );
}

function WalletSettingsModal({ settings, userId, onClose, onSaved, t }) {
  const [startingCash, setStartingCash] = useState(settings.starting_cash || 0);
  const [currency, setCurrency] = useState(settings.currency || 'EGP');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      const { error } = await supabase.from('wallet_settings').upsert({ user_id: userId, starting_cash: Number(startingCash) || 0, currency });
      if (error) throw error;
      showToast('Saved.');
      onSaved();
    } catch (error) { showToast(error?.message || 'Could not save settings.'); }
    finally { setSaving(false); }
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{t('settings')}</h3>
        <div className="field-row">
          <div className="field"><label>{t('startingCash')}</label><input type="number" step="0.01" value={startingCash} onChange={e => setStartingCash(e.target.value)} /></div>
          <div className="field"><label>{t('currency')}</label>
            <select value={currency} onChange={e => setCurrency(e.target.value)}>
              {Object.keys(CURRENCIES).map(code => <option key={code} value={code}>{CURRENCIES[code].label}</option>)}
            </select>
          </div>
        </div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" disabled={saving} onClick={handleSave}>{saving ? t('saving') : t('save')}</button>
        </div>
      </div>
    </div>
  );
}
