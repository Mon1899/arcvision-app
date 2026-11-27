'use client';

export default function ContactsTab({ contacts, onAdd, onEdit, onDelete, t }) {
  const contractors = contacts.filter(c => c.contact_type === 'contractor');
  const suppliers = contacts.filter(c => c.contact_type === 'supplier');

  return (
    <>
      <div className="ledger-toolbar">
        <div style={{ fontSize: 13, color: 'var(--ink-soft)' }} />
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => onAdd('supplier')}>{t('addSupplier')}</button>
          <button className="btn btn-amber btn-sm" onClick={() => onAdd('contractor')}>{t('addContractor')}</button>
        </div>
      </div>

      <div className="section-title">{t('contractors')}</div>
      <ContactGrid list={contractors} emptyLabel={t('noContractorsYet')} onEdit={onEdit} onDelete={onDelete} t={t} />

      <div className="section-title">{t('suppliers')}</div>
      <ContactGrid list={suppliers} emptyLabel={t('noSuppliersYet')} onEdit={onEdit} onDelete={onDelete} t={t} />
    </>
  );
}

function ContactGrid({ list, emptyLabel, onEdit, onDelete, t }) {
  if (!list.length) return <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{emptyLabel}</div>;
  return (
    <div className="doc-grid">
      {list.map(c => (
        <div className="doc-card" key={c.id} style={{ textAlign: 'center' }}>
          {c.photo_url ? (
            <img src={c.photo_url} alt={c.name} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: '50%', margin: '0 auto 8px auto', display: 'block', border: '1px solid var(--line)' }} />
          ) : (
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--surface-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px auto', fontFamily: 'var(--display)', fontWeight: 700, fontSize: 20, color: 'var(--ink-soft)' }}>
              {(c.name || '?').trim().charAt(0).toUpperCase()}
            </div>
          )}
          <div className="doc-name" style={{ fontWeight: 600 }}>{c.name}</div>
          {c.id_number && <div className="doc-meta">{t('idNumber')}: {c.id_number}</div>}
          {c.phone ? (
            <a href={`tel:${c.phone}`} className="doc-meta" style={{ display: 'block', color: 'var(--blue)' }}>{c.phone}</a>
          ) : <div className="doc-meta">—</div>}
          <div className="doc-actions" style={{ justifyContent: 'center', marginTop: 8 }}>
            <button className="link-btn" onClick={() => onEdit(c)}>{t('edit')}</button>
            <button className="link-btn del" onClick={() => onDelete(c.id)}>{t('delete')}</button>
          </div>
        </div>
      ))}
    </div>
  );
}
