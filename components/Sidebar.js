'use client';
import { useEffect, useState, useCallback } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import NewProjectModal from '@/components/NewProjectModal';
import LanguageToggle from '@/components/LanguageToggle';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const [projects, setProjects] = useState([]);
  const [showNewModal, setShowNewModal] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadProjects = useCallback(async () => {
    const { data } = await supabase.from('projects').select('*').is('archived_at', null).order('updated_at', { ascending: false });
    setProjects(data || []);
  }, []);

  const loadUnread = useCallback(async () => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData?.user) return;
    const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('recipient_id', userData.user.id).eq('is_read', false);
    setUnreadCount(count || 0);
  }, []);

  useEffect(() => { loadProjects(); loadUnread(); }, [loadProjects, loadUnread]);
  useEffect(() => { loadUnread(); }, [pathname, loadUnread]);

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.replace('/login');
  }

  const activeProjectId = pathname.startsWith('/projects/') ? pathname.split('/')[2] : null;
  const isHome = pathname === '/dashboard';
  const isOverview = pathname === '/overview';
  const isWallet = pathname === '/wallet';
  const isArchived = pathname === '/archived';
  const isTeam = pathname === '/team';
  const isNotifications = pathname === '/notifications';

  return (
    <div id="sidebar">
      <div className="brand" onClick={() => router.push('/dashboard')}>
        <img src="/logo.png" alt="Arc Vision Design & Construction" />
        <small>ONE PLATFORM. COMPLETE CONTROL.</small>
      </div>

      <button className={`mode-btn ${isHome ? 'active' : ''}`} onClick={() => router.push('/dashboard')}>⌂ {t('home')}</button>
      <button className={`mode-btn ${isOverview ? 'active' : ''}`} onClick={() => router.push('/overview')}>◧ {t('overview')}</button>
      <button className={`mode-btn ${isWallet ? 'active' : ''}`} onClick={() => router.push('/wallet')}>◎ {t('myWallet')}</button>
      <button className={`mode-btn ${isTeam ? 'active' : ''}`} onClick={() => router.push('/team')}>👥 {t('team')}</button>
      <button className={`mode-btn ${isNotifications ? 'active' : ''}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} onClick={() => router.push('/notifications')}>
        <span>🔔 {t('notifications')}</span>
        {unreadCount > 0 && <span style={{ background: 'var(--red)', color: '#fff', borderRadius: 10, fontSize: 10, fontWeight: 700, padding: '1px 6px', fontFamily: 'var(--mono)' }}>{unreadCount}</span>}
      </button>
      <button className={`mode-btn ${isArchived ? 'active' : ''}`} onClick={() => router.push('/archived')}>🗄 {t('archived')}</button>

      <div className="section-label">{t('projects')}</div>
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {projects.length === 0 && <div style={{ fontSize: 12, color: 'var(--ink-faint)', padding: '8px 12px' }}>{t('noProjectsYet')}</div>}
        {projects.map(p => (
          <button
            key={p.id}
            className={`tab-item ${activeProjectId === p.id ? 'active' : ''}`}
            onClick={() => router.push(`/projects/${p.id}`)}
          >
            <div>{p.name}</div>
            <span className="sub">{p.currency}</span>
          </button>
        ))}
      </div>

      <button id="newProjectBtn" onClick={() => setShowNewModal(true)}>{t('newProject')}</button>
      <div id="sidebarFoot" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <LanguageToggle />
        <button className="link-btn" style={{ padding: 0, color: 'var(--ink-faint)', textAlign: 'start' }} onClick={handleSignOut}>{t('signOut')}</button>
      </div>

      {showNewModal && (
        <NewProjectModal
          onClose={() => setShowNewModal(false)}
          onCreated={(id) => { setShowNewModal(false); loadProjects(); router.push(`/projects/${id}`); }}
        />
      )}
    </div>
  );
}
