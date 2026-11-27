'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { fmtDate } from '@/lib/helpers';
import { showToast } from '@/lib/toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import ConfirmModal from '@/components/ConfirmModal';

export default function ArchivedPage() {
  const { t } = useLanguage();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('projects').select('*').not('archived_at', 'is', null).order('archived_at', { ascending: false });
    setProjects(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function restore(id) {
    const { error } = await supabase.from('projects').update({ archived_at: null }).eq('id', id);
    if (error) { showToast(error.message || 'Could not restore project.'); return; }
    showToast('Restored.')
    load();
  }

  async function deletePermanently(project) {
    setBusy(true);
    const { error } = await supabase.from('projects').delete().eq('id', project.id);
    setBusy(false);
    if (error) { showToast(error.message || 'Could not delete project.'); return; }
    setConfirmDelete(null);
    showToast('Deleted.');
    load();
  }

  return (
    <>
      <div id="topbar">
        <div className="row1">
          <div><h1 id="projTitle">{t('archivedProjects')}</h1></div>
        </div>
      </div>
      <div id="content">
        {loading ? (
          <div className="empty-state"><p>…</p></div>
        ) : projects.length === 0 ? (
          <div className="empty-state"><p>{t('noArchivedProjects')}</p></div>
        ) : (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, overflow: 'hidden' }}>
            {projects.map(p => (
              <div className="proj-row" key={p.id} style={{ cursor: 'default' }}>
                <div>
                  <div className="pname">{p.name}</div>
                  <div className="pclient">{p.client_name || '—'} · {t('archivedOn')} {p.archived_at ? fmtDate(p.archived_at.slice(0, 10)) : '—'}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-ghost btn-sm" onClick={() => restore(p.id)}>{t('restore')}</button>
                  <button className="link-btn del" onClick={() => setConfirmDelete(p)}>{t('deletePermanently')}</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {confirmDelete && (
        <ConfirmModal
          title={t('confirmDeleteTitle')}
          message={t('confirmDeleteMsg', { name: confirmDelete.name })}
          confirmLabel={t('deletePermanently')}
          danger
          busy={busy}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={() => deletePermanently(confirmDelete)}
        />
      )}
    </>
  );
}
