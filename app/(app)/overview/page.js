'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { fmtMoney, CURRENCIES } from '@/lib/currency';
import { computeTotals } from '@/lib/totals';
import NewProjectModal from '@/components/NewProjectModal';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { showToast } from '@/lib/toast';

export default function OverviewPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState({});
  const [showNewModal, setShowNewModal] = useState(false);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data: projects, error: projectError } = await supabase.from('projects').select('*').is('archived_at', null).order('updated_at', { ascending: false });
    if (projectError) { showToast(projectError.message || 'Could not load projects.'); setGroups({}); setLoading(false); return; }

    const result = {};
    for (const p of (projects || [])) {
      const [{ data: expenses }, { data: payments }, { data: refunds }] = await Promise.all([
        supabase.from('expenses').select('*').eq('project_id', p.id),
        supabase.from('payments').select('*').eq('project_id', p.id),
        supabase.from('refunds').select('*').eq('project_id', p.id)
      ]);
      const totals = computeTotals({ expenses: expenses || [], payments: payments || [], refunds: refunds || [], feePercent: p.fee_percent });
      const code = p.currency || 'EGP';
      if (!result[code]) result[code] = [];
      result[code].push({ project: p, totals });
    }
    setGroups(result);
    setLoading(false);
  }

  const currencyKeys = Object.keys(groups);
  const totalProjects = currencyKeys.reduce((s, k) => s + groups[k].length, 0);

  return (
    <>
      <div id="topbar">
        <div className="row1">
          <div><h1 id="projTitle">{t('portfolioOverview')}</h1><div id="projMeta">{t('allProjectsGrouped')}</div></div>
        </div>
      </div>
      <div id="content">
        {loading ? (
          <div className="empty-state"><p>…</p></div>
        ) : totalProjects === 0 ? (
          <div className="empty-state">
            <h2>{t('noProjectsYet')}</h2>
            <p>{t('noProjectsOverview')}</p>
            <button className="btn btn-primary" onClick={() => setShowNewModal(true)}>{t('newProject')}</button>
          </div>
        ) : (
          <>
            {currencyKeys.map(code => {
              const rows = groups[code];
              const agg = rows.reduce((a, r) => {
                a.totalPayments += r.totals.totalPayments;
                a.engineerPaidSpend += r.totals.engineerPaidSpend;
                a.engineerFee += r.totals.engineerFee;
                a.balance += r.totals.balance;
                return a;
              }, { totalPayments: 0, engineerPaidSpend: 0, engineerFee: 0, balance: 0 });

              return (
                <div key={code}>
                  <div className="section-title" style={{ marginTop: 8 }}>
                    {(CURRENCIES[code] || { label: code }).label} · {rows.length}
                  </div>
                  <div className="stat-grid">
                    <div className="stat-card"><div className="lbl">{t('combinedBalance')}</div><div className={`val ${agg.balance < 0 ? 'red' : 'green'}`}>{fmtMoney(agg.balance, code)}</div></div>
                    <div className="stat-card"><div className="lbl">{t('received')}</div><div className="val green">{fmtMoney(agg.totalPayments, code)}</div></div>
                    <div className="stat-card"><div className="lbl">{t('spentViaEngineer')}</div><div className="val">{fmtMoney(agg.engineerPaidSpend, code)}</div></div>
                    <div className="stat-card"><div className="lbl">{t('feesEarned')}</div><div className="val">{fmtMoney(agg.engineerFee, code)}</div></div>
                  </div>
                  <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, overflow: 'hidden', marginBottom: 8 }}>
                    {rows.map(({ project: p, totals: tt }) => (
                      <div className="proj-row" key={p.id} onClick={() => router.push(`/projects/${p.id}`)}>
                        <div>
                          <div className="pname">{p.name}</div>
                          <div className="pclient">{p.client_name || '—'} · {p.updated_at ? new Date(p.updated_at).toLocaleDateString() : '—'}</div>
                        </div>
                        <div className="pbal" style={{ color: tt.balance < 0 ? 'var(--red)' : 'var(--green)' }}>{fmtMoney(tt.balance, p.currency)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
      {showNewModal && (
        <NewProjectModal onClose={() => setShowNewModal(false)} onCreated={(id) => { setShowNewModal(false); router.push(`/projects/${id}`); }} />
      )}
    </>
  );
}
