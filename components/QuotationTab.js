'use client';
import { fmtMoney } from '@/lib/currency';

export default function QuotationTab({ project, categories, items, catSubs, onAdd, onEdit, onDelete, t }) {
  const sorted = items.slice().sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  const grandTotal = items.reduce((s, i) => s + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0), 0);

  // quoted total per category
  const quotedByCategory = {};
  items.forEach(i => {
    const key = i.category_id || '__uncat';
    quotedByCategory[key] = (quotedByCategory[key] || 0) + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0);
  });
  const actualByCategory = {};
  catSubs.forEach(c => { actualByCategory[c.id] = c.total; });

  const compareRows = categories.map(c => ({
    id: c.id, name: c.name,
    quoted: quotedByCategory[c.id] || 0,
    actual: actualByCategory[c.id] || 0
  })).filter(r => r.quoted > 0 || r.actual > 0);
  const maxCompare = Math.max(1, ...compareRows.map(r => Math.max(r.quoted, r.actual)));

  return (
    <>
      <div className="stamp-card">
        <div className="stamp-top">
          <div>
            <div className="stamp-label">{t('quotedTotal')}</div>
            <div className="stamp-balance">{fmtMoney(grandTotal, project.currency)}</div>
          </div>
        </div>
      </div>

      <div className="ledger-toolbar">
        <div style={{ fontSize: 13, color: 'var(--ink-soft)' }} />
        <button className="btn btn-amber btn-sm" onClick={onAdd}>{t('addQuotationItem')}</button>
      </div>

      {sorted.length ? (
        <table className="ledger">
          <thead><tr><th>{t('category')}</th><th>{t('description')}</th><th style={{ textAlign: 'right' }}>{t('quantity')}</th><th style={{ textAlign: 'right' }}>{t('unitPrice')}</th><th style={{ textAlign: 'right' }}>{t('lineTotal')}</th><th></th></tr></thead>
          <tbody>
            {sorted.map(i => {
              const cat = categories.find(c => c.id === i.category_id);
              const total = (Number(i.quantity) || 0) * (Number(i.unit_price) || 0);
              return (
                <tr key={i.id}>
                  <td>{cat ? cat.name : t('uncategorizedItem')}</td>
                  <td>{i.description}</td>
                  <td className="amt-cell">{i.quantity}</td>
                  <td className="amt-cell">{fmtMoney(i.unit_price, project.currency)}</td>
                  <td className="amt-cell">{fmtMoney(total, project.currency)}</td>
                  <td><div className="row-actions">
                    <button className="link-btn" onClick={() => onEdit(i)}>{t('edit')}</button>
                    <button className="link-btn del" onClick={() => onDelete(i.id)}>{t('delete')}</button>
                  </div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noQuotationYet')}</div>}

      {compareRows.length > 0 && (
        <>
          <div className="section-title">{t('quotedVsActual')}</div>
          <div className="cat-bars">
            {compareRows.map(r => (
              <div key={r.id} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--ink-soft)', marginBottom: 4 }}>
                  <span>{r.name}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>
                    {t('quoted')}: {fmtMoney(r.quoted, project.currency)} · {t('actual')}: {fmtMoney(r.actual, project.currency)}
                  </span>
                </div>
                <div style={{ position: 'relative', height: 10, background: 'var(--surface-muted)', borderRadius: 5, overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: `${(r.quoted / maxCompare * 100).toFixed(1)}%`, background: 'var(--line-strong)' }} />
                  <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: `${(r.actual / maxCompare * 100).toFixed(1)}%`, background: r.actual > r.quoted ? 'var(--red)' : 'var(--ink)', opacity: 0.85 }} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
