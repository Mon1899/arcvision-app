'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { showToast } from '@/lib/toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function InviteMemberModal({ onClose, onInvited }) {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleInvite() {
    const clean = email.trim().toLowerCase();
    if (!clean) { setError('Enter an email address.'); return; }
    setSaving(true);
    setError('');
    const { data: userData } = await supabase.auth.getUser();
    const { error: err } = await supabase.from('team_members').insert({
      admin_id: userData.user.id,
      email: clean
    });
    setSaving(false);
    if (err) {
      setError(err.code === '23505' ? 'You already invited this email.' : err.message);
      return;
    }
    showToast('Invited.');
    onInvited();
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{t('inviteMember')}</h3>
        <div className="hint">{t('inviteExplain')}</div>
        <div className="field"><label>{t('email')}</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="engineer@example.com" /></div>
        <div className="auth-error">{error}</div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" disabled={saving} onClick={handleInvite}>{saving ? t('saving') : t('inviteMember')}</button>
        </div>
      </div>
    </div>
  );
}
