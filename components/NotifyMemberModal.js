'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { showToast } from '@/lib/toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function NotifyMemberModal({ member, onClose, onSent }) {
  const { t } = useLanguage();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSend() {
    if (!title.trim()) { showToast('Enter a title.'); return; }
    setSaving(true);
    try {
      const { data: userData, error: authError } = await supabase.auth.getUser();
      if (authError || !userData?.user?.id) throw new Error('Please sign in again.');
      const { error } = await supabase.from('notifications').insert({
        recipient_id: member.member_id, sender_id: userData.user.id, type: 'message',
        title: title.trim(), message: message.trim()
      });
      if (error) throw error;
      showToast('Sent.'); onSent();
    } catch (error) { showToast(error?.message || 'Could not send notification.'); }
    finally { setSaving(false); }
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{t('sendNotification')}</h3>
        <div className="hint">{member.email}</div>
        <div className="field"><label>{t('notificationTitle')}</label><input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. New quotation ready" /></div>
        <div className="field"><label>{t('notificationMessage')}</label><textarea rows={3} value={message} onChange={e => setMessage(e.target.value)} /></div>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" disabled={saving} onClick={handleSend}>{saving ? t('saving') : t('send')}</button>
        </div>
      </div>
    </div>
  );
}
