'use client';
import { fmtMoney } from '@/lib/currency';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import LanguageToggle from '@/components/LanguageToggle';
import RefreshButton from '@/components/RefreshButton';
import PieChart from '@/components/PieChart';
import ClientDetailLists from '@/components/ClientDetailLists';

export default function ClientReportView({ project, totals, catSubs, expenses, refunds, categories, code }) {
  const { t } = useLanguage();
  const tt = totals;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 20px 60px 20px', background: 'var(--bg)' }}>
      <div style={{ maxWidth: 680, width: '100%' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <img src="/logo.png" alt="Arc Vision Design & Construction" style={{ height: 32 }} />
          <LanguageToggle />
        </div>

        <div className="refresh-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <span style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
            {project.name}{project.client_name ? ` · ${project.client_name}` : ''}
          </span>
          <RefreshButton label={t('refreshNow')} />
        </div>

        <div className="client-banner">
          <span>{t('readOnlySummary')}</span>
          <span><b>{t('lastUpdated')}:</b> {project.updated_at ? new Date(project.updated_at).toLocaleString() : '—'}</span>
        </div>

        <div className="stamp-card">
          <div className="stamp-top">
            <div>
              <div className="stamp-label">{t('runningBalance')}</div>
              <div className={`stamp-balance ${tt.balance < 0 ? 'neg' : 'pos'}`}>{fmtMoney(tt.balance, project.currency)}</div>
            </div>
            <div className="stamp-serial">{code}</div>
          </div>
        </div>

        <div className="stat-grid">
          <div className="stat-card"><div className="lbl">{t('youvePaid')}</div><div className="val green">{fmtMoney(tt.totalPayments, project.currency)}</div></div>
          <div className="stat-card"><div className="lbl">{t('spentViaEngineer')}</div><div className="val">{fmtMoney(tt.engineerPaidSpend, project.currency)}</div></div>
          <div className="stat-card"><div className="lbl">{t('youPaidDirectly')}</div><div className="val" style={{ color: 'var(--ink-soft)' }}>{fmtMoney(tt.clientDirectSpend, project.currency)}</div></div>
          <div className="stat-card"><div className="lbl">{t('supervisionFee')} ({project.fee_percent}%)</div><div className="val">{fmtMoney(tt.engineerFee, project.currency)}</div></div>
        </div>

        <div className="section-title">{t('spendByCategory')}</div>
        <PieChart data={catSubs} currency={project.currency} />

        <ClientDetailLists expenses={expenses} refunds={refunds} categories={categories} currency={project.currency} t={t} />

        <div style={{ textAlign: 'center', marginTop: 24 }}>
          <div className="hint" style={{ fontSize: 11.5, color: 'var(--ink-faint)' }}>{t('reloadForLatest')}</div>
        </div>
      </div>
    </div>
  );
}
