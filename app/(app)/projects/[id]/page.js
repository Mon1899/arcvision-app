'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';
import { fmtMoney } from '@/lib/currency';
import { computeTotals, categorySubtotals } from '@/lib/totals';
import { fmtDate, makeShareCode } from '@/lib/helpers';
import { showToast } from '@/lib/toast';
import ExpenseModal from '@/components/ExpenseModal';
import PaymentModal from '@/components/PaymentModal';
import RefundModal from '@/components/RefundModal';
import AiModeFab from '@/components/AiModeFab';
import PieChart from '@/components/PieChart';
import ClientDetailLists from '@/components/ClientDetailLists';
import ArchiveOrDeleteModal from '@/components/ArchiveOrDeleteModal';
import ContactsTab from '@/components/ContactsTab';
import ContactModal from '@/components/ContactModal';
import QuotationTab from '@/components/QuotationTab';
import QuotationItemModal from '@/components/QuotationItemModal';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function ProjectPage() {
  const { id } = useParams();
  const router = useRouter();
  const { t } = useLanguage();
  const [project, setProject] = useState(null);
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [refunds, setRefunds] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [quotationItems, setQuotationItems] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('dashboard');
  const [expenseFilterCat, setExpenseFilterCat] = useState('all');

  const [showExpenseModal, setShowExpenseModal] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(null);
  const [showRefundModal, setShowRefundModal] = useState(null);
  const [aiInitial, setAiInitial] = useState({ expense: null, payment: null, refund: null });
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(null);
  const [showQuotationModal, setShowQuotationModal] = useState(null); // 'new' | item | null

  const load = useCallback(async () => {
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    setCurrentUserId(userData?.user?.id || null);
    const { data: proj } = await supabase.from('projects').select('*').eq('id', id).single();
    setProject(proj);
    const [{ data: cats }, { data: exps }, { data: pays }, { data: refs }, { data: docs }, { data: cons }, { data: quotes }] = await Promise.all([
      supabase.from('categories').select('*').eq('project_id', id).order('sort_order'),
      supabase.from('expenses').select('*').eq('project_id', id).order('date'),
      supabase.from('payments').select('*').eq('project_id', id).order('date'),
      supabase.from('refunds').select('*').eq('project_id', id).order('date'),
      supabase.from('documents').select('*').eq('project_id', id).order('added_date', { ascending: false }),
      supabase.from('project_contacts').select('*').eq('project_id', id).order('name'),
      supabase.from('quotation_items').select('*').eq('project_id', id).order('sort_order')
    ]);
    setCategories(cats || []);
    setExpenses(exps || []);
    setPayments(pays || []);
    setRefunds(refs || []);
    setDocuments(docs || []);
    setContacts(cons || []);
    setQuotationItems(quotes || []);
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (loading || !project) {
    return (<><div id="topbar" /><div id="content"><div className="empty-state"><p>…</p></div></div></>);
  }

  const totals = computeTotals({ expenses, payments, refunds, feePercent: project.fee_percent });
  const catSubs = categorySubtotals(categories, expenses);
  const isOwner = currentUserId && project.user_id === currentUserId;

  const tabs = [
    ['dashboard', t('dashboard')], ['expenses', t('expenses')], ['payments', t('paymentsRefunds')],
    ['quotation', t('quotation')], ['documents', t('documents')], ['contacts', t('contacts')],
    ['categories', t('categories')],
    ...(isOwner ? [['client', t('clientLink')]] : [])
  ];

  return (
    <>
      <div id="topbar">
        <div className="row1">
          <div>
            <h1 id="projTitle">{project.name}</h1>
            <div id="projMeta">{project.client_name || '—'}{project.address ? ` · ${project.address}` : ''} · {fmtDate(project.start_date)} · {project.fee_percent}%</div>
          </div>
          <div className="topbar-actions">
            {isOwner && <button className="icon-btn" onClick={() => setShowSettingsModal(true)}>⚙ {t('settings')}</button>}
            <button className="icon-btn" onClick={() => window.print()}>{t('exportReport')}</button>
          </div>
        </div>
        <div id="navtabs">
          {tabs.map(([key, label]) => (
            <button key={key} className={`navtab ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>
      </div>

      <div id="content">
        {tab === 'dashboard' && (
          <DashboardTab project={project} totals={totals} catSubs={catSubs} categories={categories} expenses={expenses} payments={payments} refunds={refunds} t={t} />
        )}
        {tab === 'expenses' && (
          <ExpensesTab
            project={project} categories={categories} expenses={expenses}
            filterCat={expenseFilterCat} setFilterCat={setExpenseFilterCat}
            onAdd={() => setShowExpenseModal('new')}
            onEdit={(e) => setShowExpenseModal(e)}
            onDelete={async (eid) => { const { error } = await supabase.from('expenses').delete().eq('id', eid); if (error) { showToast(error.message || 'Could not delete expense.'); return; } showToast('Deleted.'); load(); }}
            t={t}
          />
        )}
        {tab === 'payments' && (
          <PaymentsTab
            project={project} payments={payments} refunds={refunds} expenses={expenses}
            onAddPayment={() => setShowPaymentModal('new')}
            onEditPayment={(p) => setShowPaymentModal(p)}
            onDeletePayment={async (pid) => { const { error } = await supabase.from('payments').delete().eq('id', pid); if (error) { showToast(error.message || 'Could not delete payment.'); return; } showToast('Deleted.'); load(); }}
            onAddRefund={() => setShowRefundModal('new')}
            onEditRefund={(r) => setShowRefundModal(r)}
            onDeleteRefund={async (rid) => { const { error } = await supabase.from('refunds').delete().eq('id', rid); if (error) { showToast(error.message || 'Could not delete refund.'); return; } showToast('Deleted.'); load(); }}
            t={t}
          />
        )}
        {tab === 'quotation' && (
          <QuotationTab
            project={project} categories={categories} items={quotationItems} catSubs={catSubs}
            onAdd={() => setShowQuotationModal('new')}
            onEdit={(i) => setShowQuotationModal(i)}
            onDelete={async (qid) => { const { error } = await supabase.from('quotation_items').delete().eq('id', qid); if (error) { showToast(error.message || 'Could not delete item.'); return; } showToast('Deleted.'); load(); }}
            t={t}
          />
        )}
        {tab === 'documents' && (
          <DocumentsTab project={project} documents={documents} onChanged={load} t={t} />
        )}
        {tab === 'contacts' && (
          <ContactsTab
            contacts={contacts}
            onAdd={(type) => setShowContactModal({ type, editing: null })}
            onEdit={(c) => setShowContactModal({ type: c.contact_type, editing: c })}
            onDelete={async (cid) => { const { error } = await supabase.from('project_contacts').delete().eq('id', cid); if (error) { showToast(error.message || 'Could not delete contact.'); return; } showToast('Deleted.'); load(); }}
            t={t}
          />
        )}
        {tab === 'categories' && (
          <CategoriesTab project={project} categories={categories} catSubs={catSubs} onChanged={load} t={t} />
        )}
        {tab === 'client' && (
          <ClientTab project={project} totals={totals} catSubs={catSubs} expenses={expenses} categories={categories} refunds={refunds} onChanged={load} t={t} />
        )}
      </div>

      <AiModeFab
        project={project}
        categories={categories}
        onExpenseSuggestion={(parsed) => setAiInitial(prev => ({ ...prev, expense: parsed }))}
        onPaymentSuggestion={(parsed) => setAiInitial(prev => ({ ...prev, payment: parsed }))}
        onRefundSuggestion={(parsed) => setAiInitial(prev => ({ ...prev, refund: parsed }))}
      />

      {(showExpenseModal || aiInitial.expense) && (
        <ExpenseModal
          project={project} categories={categories}
          editing={showExpenseModal && showExpenseModal !== 'new' ? showExpenseModal : null}
          initial={aiInitial.expense}
          onClose={() => { setShowExpenseModal(null); setAiInitial(prev => ({ ...prev, expense: null })); }}
          onSaved={() => { setShowExpenseModal(null); setAiInitial(prev => ({ ...prev, expense: null })); load(); }}
        />
      )}
      {(showPaymentModal || aiInitial.payment) && (
        <PaymentModal
          project={project}
          editing={showPaymentModal && showPaymentModal !== 'new' ? showPaymentModal : null}
          initial={aiInitial.payment}
          onClose={() => { setShowPaymentModal(null); setAiInitial(prev => ({ ...prev, payment: null })); }}
          onSaved={() => { setShowPaymentModal(null); setAiInitial(prev => ({ ...prev, payment: null })); load(); }}
        />
      )}
      {(showRefundModal || aiInitial.refund) && (
        <RefundModal
          project={project} expenses={expenses}
          editing={showRefundModal && showRefundModal !== 'new' ? showRefundModal : null}
          initial={aiInitial.refund}
          onClose={() => { setShowRefundModal(null); setAiInitial(prev => ({ ...prev, refund: null })); }}
          onSaved={() => { setShowRefundModal(null); setAiInitial(prev => ({ ...prev, refund: null })); load(); }}
        />
      )}
      {showSettingsModal && (
        <ProjectSettingsModal project={project} onClose={() => setShowSettingsModal(false)} onSaved={() => { setShowSettingsModal(false); load(); }} t={t} />
      )}
      {showContactModal && (
        <ContactModal
          project={project}
          contactType={showContactModal.type}
          editing={showContactModal.editing}
          onClose={() => setShowContactModal(null)}
          onSaved={() => { setShowContactModal(null); load(); }}
        />
      )}
      {showQuotationModal && (
        <QuotationItemModal
          project={project}
          categories={categories}
          editing={showQuotationModal !== 'new' ? showQuotationModal : null}
          onClose={() => setShowQuotationModal(null)}
          onSaved={() => { setShowQuotationModal(null); load(); }}
        />
      )}
    </>
  );
}

/* ---------- Dashboard ---------- */
function DashboardTab({ project, totals, catSubs, categories, expenses, payments, refunds, t }) {
  const tt = totals;
  const activity = [
    ...expenses.map(e => ({ ...e, type: 'expense' })),
    ...payments.map(p => ({ ...p, type: 'payment' })),
    ...refunds.map(r => ({ ...r, type: 'refund' }))
  ].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 8);

  const overallProgress = categories.length
    ? Math.round(categories.reduce((s, c) => s + (Number(c.progress_percent) || 0), 0) / categories.length)
    : 0;

  return (
    <>
      <div className="stamp-card">
        <div className="stamp-top">
          <div>
            <div className="stamp-label">{t('runningBalance')}</div>
            <div className={`stamp-balance ${tt.balance < 0 ? 'neg' : 'pos'}`}>{fmtMoney(tt.balance, project.currency)}</div>
            <div className="stamp-sub">{tt.balance < 0 ? t('balanceOwed') : t('balanceHeld')}</div>
          </div>
          <div className="stamp-serial">No. {project.id.slice(0, 8).toUpperCase()}</div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card"><div className="lbl">{t('receivedFromClient')}</div><div className="val green">{fmtMoney(tt.totalPayments, project.currency)}</div></div>
        <div className="stat-card"><div className="lbl">{t('spentViaYou')}</div><div className="val">{fmtMoney(tt.engineerPaidSpend, project.currency)}</div></div>
        <div className="stat-card"><div className="lbl">{t('paidByClientDirectly')}</div><div className="val" style={{ color: 'var(--ink-soft)' }}>{fmtMoney(tt.clientDirectSpend, project.currency)}</div></div>
        <div className="stat-card"><div className="lbl">{t('engineerFee')} ({project.fee_percent}%)</div><div className="val">{fmtMoney(tt.engineerFee, project.currency)}</div></div>
        <div className="stat-card"><div className="lbl">{t('refundsIssued')}</div><div className="val red">{fmtMoney(tt.totalRefunds, project.currency)}</div></div>
        <div className="stat-card"><div className="lbl">{t('overallProgress')}</div><div className="val green">{overallProgress}%</div></div>
      </div>

      <div className="section-title">{t('spendByCategory')}</div>
      <PieChart data={catSubs} currency={project.currency} />

      <div className="section-title">{t('categoryProgress')}</div>
      {categories.length ? (
        <div className="cat-bars">
          {categories.map(c => {
            const pct = Number(c.progress_percent) || 0;
            return (
              <div className="cat-bar-row" key={c.id}>
                <div className="cname" title={c.name}>{c.name}</div>
                <div className="cat-bar-track"><div className="cat-bar-fill" style={{ width: `${pct}%`, background: 'var(--green)' }} /></div>
                <div className="camt">{pct}%</div>
              </div>
            );
          })}
        </div>
      ) : <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noExpensesYet')}</div>}

      <div className="section-title">{t('recentActivity')}</div>
      {activity.length ? (
        <div className="activity-list">
          {activity.map(a => (
            <div className="activity-row" key={a.type + a.id}>
              <div className="left">
                <span className={`tag ${a.type}`}>{a.type}</span>
                <span className="desc">{a.description || '—'}</span>
              </div>
              <div style={{ display: 'flex', gap: 14, alignItems: 'baseline', flexShrink: 0 }}>
                <span className="date">{fmtDate(a.date)}</span>
                <span className="amt" style={{ color: a.type === 'expense' ? 'var(--red)' : a.type === 'refund' ? 'var(--blue)' : 'var(--green)' }}>
                  {a.type === 'payment' ? '+' : '-'}{fmtMoney(a.amount, project.currency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noExpensesYet')}</div>}
    </>
  );
}

/* ---------- Expenses ---------- */
function ExpensesTab({ project, categories, expenses, filterCat, setFilterCat, onAdd, onEdit, onDelete, t }) {
  const filtered = expenses.filter(e => filterCat === 'all' ? true : e.category_id === filterCat)
    .slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  return (
    <>
      <div className="ledger-toolbar">
        <div className="chip-row">
          <button className={`filter-chip ${filterCat === 'all' ? 'active' : ''}`} onClick={() => setFilterCat('all')}>{t('all')}</button>
          {categories.map(c => (
            <button key={c.id} className={`filter-chip ${filterCat === c.id ? 'active' : ''}`} onClick={() => setFilterCat(c.id)}>{c.name}</button>
          ))}
        </div>
        <button className="btn btn-amber btn-sm" onClick={onAdd}>{t('addExpenseBtn')}</button>
      </div>
      {filtered.length ? (
        <table className="ledger">
          <thead><tr><th>No.</th><th>{t('date')}</th><th>{t('category')}</th><th>{t('description')}</th><th>{t('paidBy')}</th><th>{t('receipt')}</th><th style={{ textAlign: 'right' }}>{t('amount')}</th><th></th></tr></thead>
          <tbody>
            {filtered.map((e, i) => {
              const cat = categories.find(c => c.id === e.category_id);
              return (
                <tr key={e.id}>
                  <td className="serial-no">{String(i + 1).padStart(3, '0')}</td>
                  <td>{fmtDate(e.date)}</td>
                  <td>{cat ? cat.name : 'Uncategorized'}</td>
                  <td>{e.description || '—'}</td>
                  <td><span className="paidby-badge">{e.paid_by === 'client-direct' ? t('clientDirect') : t('viaEngineer')}</span></td>
                  <td>{e.receipt_url ? <a href={e.receipt_url} target="_blank" rel="noreferrer"><img className="receipt-thumb" src={e.receipt_url} alt="Receipt" /></a> : <span style={{ color: 'var(--ink-faint)', fontSize: 11 }}>—</span>}</td>
                  <td className="amt-cell">{fmtMoney(e.amount, project.currency)}</td>
                  <td><div className="row-actions">
                    <button className="link-btn" onClick={() => onEdit(e)}>{t('edit')}</button>
                    <button className="link-btn del" onClick={() => onDelete(e.id)}>{t('delete')}</button>
                  </div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <div className="empty-state" style={{ padding: 40 }}>
          <p>{t('noExpensesYet')}</p>
          <button className="btn btn-amber" onClick={onAdd}>{t('addExpenseBtn')}</button>
        </div>
      )}
    </>
  );
}

/* ---------- Payments & Refunds ---------- */
function PaymentsTab({ project, payments, refunds, expenses, onAddPayment, onEditPayment, onDeletePayment, onAddRefund, onEditRefund, onDeleteRefund, t }) {
  const sortedPayments = payments.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const sortedRefunds = refunds.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  return (
    <>
      <div className="ledger-toolbar">
        <div style={{ fontSize: 13, color: 'var(--ink-soft)' }} />
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={onAddRefund}>{t('addRefund')}</button>
          <button className="btn btn-amber btn-sm" onClick={onAddPayment}>{t('addPayment')}</button>
        </div>
      </div>

      <div className="section-title">{t('clientPayments')}</div>
      {sortedPayments.length ? (
        <table className="ledger">
          <thead><tr><th>No.</th><th>{t('date')}</th><th>{t('description')}</th><th>{t('proof')}</th><th style={{ textAlign: 'right' }}>{t('amount')}</th><th></th></tr></thead>
          <tbody>
            {sortedPayments.map((p, i) => (
              <tr key={p.id}>
                <td className="serial-no">{String(i + 1).padStart(3, '0')}</td>
                <td>{fmtDate(p.date)}</td>
                <td>{p.description || '—'}</td>
                <td>{p.doc_url ? <a className="link-btn" href={p.doc_url} target="_blank" rel="noreferrer">{t('download')}</a> : <span style={{ color: 'var(--ink-faint)', fontSize: 11 }}>—</span>}</td>
                <td className="amt-cell pos">+{fmtMoney(p.amount, project.currency)}</td>
                <td><div className="row-actions">
                  <button className="link-btn" onClick={() => onEditPayment(p)}>{t('edit')}</button>
                  <button className="link-btn del" onClick={() => onDeletePayment(p.id)}>{t('delete')}</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noPaymentsYet')}</div>}

      <div className="section-title">{t('refunds')}</div>
      {sortedRefunds.length ? (
        <table className="ledger">
          <thead><tr><th>No.</th><th>{t('date')}</th><th>{t('description')}</th><th>{t('linkedExpense')}</th><th>{t('proof')}</th><th style={{ textAlign: 'right' }}>{t('amount')}</th><th></th></tr></thead>
          <tbody>
            {sortedRefunds.map((r, i) => {
              const linked = expenses.find(e => e.id === r.linked_expense_id);
              return (
                <tr key={r.id}>
                  <td className="serial-no">{String(i + 1).padStart(3, '0')}</td>
                  <td>{fmtDate(r.date)}</td>
                  <td>{r.description || '—'}</td>
                  <td>{linked ? (linked.description || 'Expense') : <span style={{ color: 'var(--ink-faint)' }}>—</span>}</td>
                  <td>{r.doc_url ? <a className="link-btn" href={r.doc_url} target="_blank" rel="noreferrer">{t('download')}</a> : <span style={{ color: 'var(--ink-faint)', fontSize: 11 }}>—</span>}</td>
                  <td className="amt-cell neg">-{fmtMoney(r.amount, project.currency)}</td>
                  <td><div className="row-actions">
                    <button className="link-btn" onClick={() => onEditRefund(r)}>{t('edit')}</button>
                    <button className="link-btn del" onClick={() => onDeleteRefund(r.id)}>{t('delete')}</button>
                  </div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noRefundsYet')}</div>}
    </>
  );
}

/* ---------- Documents ---------- */
function DocumentsTab({ project, documents, onChanged, t }) {
  const totalBytes = documents.reduce((s, d) => s + (d.size_bytes || 0), 0);

  const [uploading, setUploading] = useState(false);

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3.5 * 1024 * 1024) { showToast('That file is too large (max ~3.5 MB).'); e.target.value = ''; return; }
    setUploading(true);
    let uploadedPath = null;
    try {
      const { data: userData, error: authError } = await supabase.auth.getUser();
      if (authError || !userData?.user?.id) throw new Error('Your session has expired. Please sign in again.');
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      uploadedPath = `${userData.user.id}/${project.id}/docs-${Date.now()}-${safeName}`;
      const { error: upErr } = await supabase.storage.from('attachments').upload(uploadedPath, file);
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from('attachments').getPublicUrl(uploadedPath);
      const { error: rowError } = await supabase.from('documents').insert({
        project_id: project.id, name: file.name, file_url: pub.publicUrl,
        file_type: file.type === 'application/pdf' ? 'pdf' : 'image', size_bytes: file.size
      });
      if (rowError) {
        await supabase.storage.from('attachments').remove([uploadedPath]);
        throw rowError;
      }
      showToast('File added.');
      e.target.value = '';
      await onChanged();
    } catch (err) {
      showToast(err?.message || 'Could not upload the file.');
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id) {
    const doc = documents.find(item => item.id === id);
    const { error } = await supabase.from('documents').delete().eq('id', id);
    if (error) { showToast(error.message || 'Could not remove file.'); return; }
    if (doc?.file_url) {
      const marker = '/storage/v1/object/public/attachments/';
      const index = doc.file_url.indexOf(marker);
      if (index >= 0) {
        const storagePath = decodeURIComponent(doc.file_url.slice(index + marker.length));
        await supabase.storage.from('attachments').remove([storagePath]);
      }
    }
    showToast('Removed.');
    onChanged();
  }

  return (
    <>
      <div className="ledger-toolbar">
        <div style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{(totalBytes / 1024 / 1024).toFixed(1)} MB</div>
        <div>
          <input type="file" id="docFileInput" accept="application/pdf,image/*" style={{ display: 'none' }} onChange={handleUpload} />
          <button className="btn btn-amber btn-sm" disabled={uploading} onClick={() => document.getElementById('docFileInput').click()}>{uploading ? t('saving') : t('uploadFile')}</button>
        </div>
      </div>
      {documents.length ? (
        <div className="doc-grid">
          {documents.map(d => (
            <div className="doc-card" key={d.id}>
              {d.file_type === 'pdf' ? <div className="doc-icon">PDF</div> : <img className="doc-thumb" src={d.file_url} alt={d.name} />}
              <div className="doc-name" title={d.name}>{d.name}</div>
              <div className="doc-meta">{fmtDate(d.added_date)} · {((d.size_bytes || 0) / 1024).toFixed(0)} KB</div>
              <div className="doc-actions">
                <a className="link-btn" href={d.file_url} target="_blank" rel="noreferrer">{t('download')}</a>
                <button className="link-btn del" onClick={() => handleDelete(d.id)}>{t('delete')}</button>
              </div>
            </div>
          ))}
        </div>
      ) : <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noDocumentsYet')}</div>}
    </>
  );
}

/* ---------- Categories ---------- */
function CategoriesTab({ project, categories, catSubs, onChanged, t }) {
  const subMap = {};
  catSubs.forEach(s => { subMap[s.id] = s.total; });

  async function addCategory() {
    const { error } = await supabase.from('categories').insert({ project_id: project.id, name: 'New category', sort_order: categories.length });
    if (error) { showToast(error.message || 'Could not add category.'); return; }
    onChanged();
  }
  async function renameCategory(id, name) {
    const { error } = await supabase.from('categories').update({ name: name.trim() || 'Category' }).eq('id', id);
    if (error) { showToast(error.message || 'Could not rename category.'); return; }
    onChanged();
  }
  async function removeCategory(id) {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) { showToast(error.message || 'Could not remove category.'); return; }
    showToast('Removed.');
    onChanged();
  }
  async function updateProgress(id, value) {
    let v = Number(value);
    if (isNaN(v)) v = 0;
    v = Math.max(0, Math.min(100, v));
    const { error } = await supabase.from('categories').update({ progress_percent: v }).eq('id', id);
    if (error) { showToast(error.message || 'Could not update progress.'); return; }
    onChanged();
  }

  return (
    <>
      <div className="ledger-toolbar">
        <div style={{ fontSize: 13, color: 'var(--ink-soft)' }} />
        <button className="btn btn-amber btn-sm" onClick={addCategory}>+ {t('category')}</button>
      </div>
      <div className="cat-manage-list">
        {categories.map(c => {
          const pct = Number(c.progress_percent) || 0;
          return (
            <div className="cat-manage-row" key={c.id} style={{ flexWrap: 'wrap' }}>
              <input defaultValue={c.name} onBlur={(e) => { if (e.target.value !== c.name) renameCategory(c.id, e.target.value); }} style={{ minWidth: 100 }} />
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 130 }}>
                <div style={{ flex: 1, height: 8, background: 'var(--surface-muted)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--green)' }} />
                </div>
                <input
                  type="number" min="0" max="100" defaultValue={pct}
                  onBlur={(e) => { if (Number(e.target.value) !== pct) updateProgress(c.id, e.target.value); }}
                  style={{ width: 46, fontSize: 11, padding: '3px 5px', border: '1px solid var(--line)', borderRadius: 4, textAlign: 'center' }}
                />
                <span style={{ fontSize: 10, color: 'var(--ink-faint)' }}>%</span>
              </div>
              <span className="cat-count">{fmtMoney(subMap[c.id] || 0, project.currency)}</span>
              <button className="link-btn del" onClick={() => removeCategory(c.id)}>{t('delete')}</button>
            </div>
          );
        })}
      </div>
    </>
  );
}

/* ---------- Client link tab ---------- */
function ClientTab({ project, totals, catSubs, expenses, categories, refunds, onChanged, t }) {
  const tt = totals;
  const [codeBusy, setCodeBusy] = useState(false);

  async function createOrRegenerate(regenerate) {
    if (codeBusy) return;
    setCodeBusy(true);
    try {
      const code = makeShareCode();
      const { data, error } = await supabase
        .from('projects')
        .update({ share_code: code })
        .eq('id', project.id)
        .select('share_code')
        .single();
      if (error) throw error;
      if (!data?.share_code) throw new Error('The client access code was not confirmed by the database.');
      showToast(regenerate ? t('regenerateClientCode') : t('createClientAccess'));
      await onChanged();
    } catch (error) {
      showToast(error?.message || 'Could not create client access code.');
    } finally {
      setCodeBusy(false);
    }
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(project.share_code);
      showToast(t('copyClientCode'));
    } catch {
      showToast('Code: ' + project.share_code);
    }
  }

  async function copyClientLink() {
    const link = `${window.location.origin}/c`;
    try {
      await navigator.clipboard.writeText(link);
      showToast(t('copyClientLink'));
    } catch {
      showToast(link);
    }
  }

  const sortedExpenses = expenses.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const sortedRefunds = refunds.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return (
    <>
      {project.share_code ? (
        <div className="share-box">
          <span className="lbl">{t('clientAccessLive')}</span>
          <div className="share-code-display">{project.share_code}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
            <button className="btn btn-ghost btn-sm" onClick={copyCode}>{t('copyClientCode')}</button>
            <button className="btn btn-ghost btn-sm" onClick={copyClientLink}>{t('copyClientLink')}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => createOrRegenerate(true)} disabled={codeBusy}>{codeBusy ? t('saving') : t('regenerateClientCode')}</button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--ink-soft)', margin: '10px 0 0 0' }}>{t('clientCodeInstructions')}</p>
        </div>
      ) : (
        <div className="share-box">
          <span className="lbl">{t('noClientAccess')}</span>
          <button className="btn btn-amber btn-sm" onClick={() => createOrRegenerate(false)} disabled={codeBusy}>{codeBusy ? t('saving') : t('createClientAccess')}</button>
        </div>
      )}

      <div className="client-banner"><span>{t('clientPreviewNote')}</span></div>

      <div className="stamp-card">
        <div className="stamp-top">
          <div>
            <div className="stamp-label">{t('runningBalance')}</div>
            <div className={`stamp-balance ${tt.balance < 0 ? 'neg' : 'pos'}`}>{fmtMoney(tt.balance, project.currency)}</div>
          </div>
          <div className="stamp-serial">{project.name}</div>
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

      <ClientDetailLists expenses={sortedExpenses} refunds={sortedRefunds} categories={categories} currency={project.currency} t={t} />
    </>
  );
}
/* ---------- Project settings ---------- */
function ProjectSettingsModal({ project, onClose, onSaved, t }) {
  const router = useRouter();
  const [name, setName] = useState(project.name);
  const [clientName, setClientName] = useState(project.client_name || '');
  const [address, setAddress] = useState(project.address || '');
  const [startDate, setStartDate] = useState(project.start_date || '');
  const [feePercent, setFeePercent] = useState(project.fee_percent);
  const [saving, setSaving] = useState(false);
  const [showArchiveDelete, setShowArchiveDelete] = useState(false);
  const [teamOnProject, setTeamOnProject] = useState([]);

  useEffect(() => {
    supabase.from('project_members').select('*').eq('project_id', project.id).then(({ data }) => setTeamOnProject(data || []));
  }, [project.id]);

  async function handleSave() {
    setSaving(true);
    try {
      const { error } = await supabase.from('projects').update({
        name: name.trim() || project.name,
        client_name: clientName.trim(),
        address: address.trim(),
        start_date: startDate,
        fee_percent: Math.max(0, Number(feePercent) || 0)
      }).eq('id', project.id);
      if (error) throw error;
      showToast('Saved.');
      onSaved();
    } catch (error) { showToast(error?.message || 'Could not save project.'); }
    finally { setSaving(false); }
  }

  async function handleArchive() {
    const { error } = await supabase.from('projects').update({ archived_at: new Date().toISOString() }).eq('id', project.id);
    if (error) { showToast(error.message || 'Could not archive project.'); return; }
    router.push('/dashboard');
  }

  async function handleDeletePermanently() {
    const { error } = await supabase.from('projects').delete().eq('id', project.id);
    if (error) { showToast(error.message || 'Could not delete project.'); return; }
    router.push('/dashboard');
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{t('settings')}</h3>
        <div className="field"><label>{t('projectName')}</label><input value={name} onChange={e => setName(e.target.value)} /></div>
        <div className="field-row">
          <div className="field"><label>{t('clientName')}</label><input value={clientName} onChange={e => setClientName(e.target.value)} /></div>
          <div className="field"><label>{t('currency')}</label><input value={project.currency} disabled /></div>
        </div>
        <div className="field"><label>{t('address')}</label><input value={address} onChange={e => setAddress(e.target.value)} /></div>
        <div className="field-row">
          <div className="field"><label>{t('startDate')}</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
          <div className="field"><label>{t('feePercentLabel')}</label><input type="number" step="0.5" value={feePercent} onChange={e => setFeePercent(e.target.value)} /></div>
        </div>

        <div className="field">
          <label>{t('assignedTeamOnProject')}</label>
          {teamOnProject.length ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {teamOnProject.map(m => <span key={m.id} className="paidby-badge">{m.email}</span>)}
            </div>
          ) : (
            <div className="hint" style={{ margin: 0 }}>{t('noTeamYet')}</div>
          )}
          <div className="hint" style={{ marginTop: 6, marginBottom: 0 }}>
            <Link href="/team">{t('manageOnTeamPage')}</Link>
          </div>
        </div>

        <div className="modal-actions">
          <button className="link-btn del" onClick={() => setShowArchiveDelete(true)}>{t('archiveOrDelete')}</button>
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" disabled={saving} onClick={handleSave}>{saving ? t('saving') : t('save')}</button>
        </div>
      </div>

      {showArchiveDelete && (
        <ArchiveOrDeleteModal
          projectName={project.name}
          onArchive={handleArchive}
          onDeletePermanently={handleDeletePermanently}
          onCancel={() => setShowArchiveDelete(false)}
        />
      )}
    </div>
  );
}
