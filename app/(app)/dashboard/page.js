'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { fmtMoney } from '@/lib/currency';
import NewProjectModal from '@/components/NewProjectModal';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function HomePage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [projectCount, setProjectCount] = useState(0);
  const [recents, setRecents] = useState([]);
  const [walletCash, setWalletCash] = useState(null);
  const [walletCurrency, setWalletCurrency] = useState('EGP');
  const [showNewModal, setShowNewModal] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: userData, error: authError } = await supabase.auth.getUser();
      if (authError || !userData?.user?.id) return;
      const uid = userData.user.id;

      const { data: projects } = await supabase.from('projects').select('*').is('archived_at', null).order('updated_at', { ascending: false });
      setProjectCount((projects || []).length);
      setRecents((projects || []).slice(0, 3));

      const { data: settings } = await supabase.from('wallet_settings').select('*').eq('user_id', uid).maybeSingle();
      const { data: entries } = await supabase.from('wallet_entries').select('*').eq('user_id', uid);
      const income = (entries || []).filter(e => e.kind === 'income').reduce((s, e) => s + Number(e.amount || 0), 0);
      const expense = (entries || []).filter(e => e.kind === 'expense').reduce((s, e) => s + Number(e.amount || 0), 0);
      const starting = Number(settings?.starting_cash || 0);
      setWalletCash(starting + income - expense);
      setWalletCurrency(settings?.currency || 'EGP');
    })();
  }, []);

  return (
    <>
      <div id="topbar" />
      <div id="content">
        <div className="home-hero">
          <img src="/logo.png" alt="Arc Vision Design & Construction" />
          <h1>{t('welcomeBack')}</h1>
          <p>{t('homeSubtitle')}</p>
        </div>

        <div className="home-actions">
          <div className="home-action-card" onClick={() => setShowNewModal(true)}>
            <span className="icon">＋</span>
            <div className="label">{t('newProject').replace('+ ', '')}</div>
            <div className="sub">{t('startFreshLedger')}</div>
          </div>
          <div className="home-action-card" onClick={() => router.push('/overview')}>
            <span className="icon">◧</span>
            <div className="label">{t('overview')}</div>
            <div className="sub">{projectCount} {t('projects').toLowerCase()}</div>
          </div>
          <div className="home-action-card" onClick={() => router.push('/wallet')}>
            <span className="icon">◎</span>
            <div className="label">{t('myWallet')}</div>
            <div className="sub">{walletCash === null ? '…' : fmtMoney(walletCash, walletCurrency)} {t('onHand')}</div>
          </div>
          <div className="home-action-card" onClick={() => router.push('/c')}>
            <span className="icon">🔑</span>
            <div className="label">{t('clientCode')}</div>
            <div className="sub">{t('viewSharedSummary')}</div>
          </div>
        </div>

        {recents.length > 0 ? (
          <div className="home-recent">
            <div className="section-title" style={{ marginTop: 0 }}>{t('continueWhereLeftOff')}</div>
            <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, overflow: 'hidden' }}>
              {recents.map(p => (
                <div className="proj-row" key={p.id} onClick={() => router.push(`/projects/${p.id}`)}>
                  <div>
                    <div className="pname">{p.name}</div>
                    <div className="pclient">{p.client_name || '—'}</div>
                  </div>
                  <div className="pbal">{p.currency}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="home-recent" style={{ textAlign: 'center' }}>
            <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noProjectsCreateFirst')}</p>
          </div>
        )}
      </div>
      {showNewModal && (
        <NewProjectModal
          onClose={() => setShowNewModal(false)}
          onCreated={(id) => { setShowNewModal(false); router.push(`/projects/${id}`); }}
        />
      )}
    </>
  );
}
