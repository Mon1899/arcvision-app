'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function NotificationsPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user?.id) { setItems([]); setLoading(false); return; }
    const { data } = await supabase.from('notifications').select('*').eq('recipient_id', userData.user.id).order('created_at', { ascending: false });
    setItems(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function openItem(n) {
    if (!n.is_read) {
      const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', n.id);
      if (error) return;
    }
    if (n.project_id) {
      router.push(`/projects/${n.project_id}`);
    } else {
      load();
    }
  }

  async function markAllRead() {
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user?.id) return;
    const { error } = await supabase.from('notifications').update({ is_read: true }).eq('recipient_id', userData.user.id).eq('is_read', false);
    if (!error) load();
  }

  return (
    <>
      <div id="topbar">
        <div className="row1">
          <div><h1 id="projTitle">{t('notifications')}</h1></div>
          {items.some(i => !i.is_read) && (
            <div className="topbar-actions"><button className="icon-btn" onClick={markAllRead}>{t('markAllRead')}</button></div>
          )}
        </div>
      </div>
      <div id="content">
        {loading ? (
          <div className="empty-state"><p>…</p></div>
        ) : items.length === 0 ? (
          <div className="empty-state"><p>{t('noNotificationsYet')}</p></div>
        ) : (
          <div className="activity-list">
            {items.map(n => (
              <div
                key={n.id}
                className="activity-row"
                style={{ cursor: 'pointer', background: n.is_read ? 'transparent' : 'var(--surface-muted)', borderRadius: 8, padding: '10px 12px' }}
                onClick={() => openItem(n)}
              >
                <div className="left" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                  <span style={{ fontWeight: 600, fontSize: 13.5 }}>{n.title}</span>
                  {n.message && <span className="desc" style={{ whiteSpace: 'normal', fontSize: 12.5, color: 'var(--ink-soft)' }}>{n.message}</span>}
                </div>
                <span className="date">{new Date(n.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
