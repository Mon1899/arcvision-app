'use client';
import { fmtMoney } from '@/lib/currency';
import { fmtDate } from '@/lib/helpers';

export default function ClientDetailLists({ expenses, refunds, categories, currency, t }) {
  return (
    <>
      <div className="section-title">{t('allExpenses')}</div>
      {expenses.length ? (
        <table className="ledger">
          <thead><tr><th>{t('date')}</th><th>{t('category')}</th><th>{t('description')}</th><th>{t('paidBy')}</th><th>{t('receipt')}</th><th style={{ textAlign: 'right' }}>{t('amount')}</th></tr></thead>
          <tbody>
            {expenses.map(e => {
              const cat = categories.find(c => c.id === e.category_id);
              return (
                <tr key={e.id}>
                  <td>{fmtDate(e.date)}</td>
                  <td>{cat ? cat.name : 'Uncategorized'}</td>
                  <td>{e.description || '—'}</td>
                  <td><span className="paidby-badge">{e.paid_by === 'client-direct' ? t('clientDirect') : t('viaEngineer')}</span></td>
                  <td>{e.receipt_url ? <a href={e.receipt_url} target="_blank" rel="noreferrer"><img className="receipt-thumb" src={e.receipt_url} alt="Receipt" /></a> : <span style={{ color: 'var(--ink-faint)', fontSize: 11 }}>—</span>}</td>
                  <td className="amt-cell">{fmtMoney(e.amount, currency)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noItemsYet')}</div>}

      <div className="section-title">{t('allRefunds')}</div>
      {refunds.length ? (
        <table className="ledger">
          <thead><tr><th>{t('date')}</th><th>{t('description')}</th><th>{t('proof')}</th><th style={{ textAlign: 'right' }}>{t('amount')}</th></tr></thead>
          <tbody>
            {refunds.map(r => (
              <tr key={r.id}>
                <td>{fmtDate(r.date)}</td>
                <td>{r.description || '—'}</td>
                <td>{r.doc_url ? <a href={r.doc_url} target="_blank" rel="noreferrer"><img className="receipt-thumb" src={r.doc_url} alt="Proof" /></a> : <span style={{ color: 'var(--ink-faint)', fontSize: 11 }}>—</span>}</td>
                <td className="amt-cell neg">-{fmtMoney(r.amount, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noItemsYet')}</div>}
    </>
  );
}
