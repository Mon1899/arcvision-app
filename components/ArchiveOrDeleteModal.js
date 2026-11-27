'use client';
import { useState } from 'react';
import ConfirmModal from '@/components/ConfirmModal';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function ArchiveOrDeleteModal({ projectName, onArchive, onDeletePermanently, onCancel }) {
  const { t } = useLanguage();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleArchive() {
    setBusy(true);
    await onArchive();
  }

  async function handleDelete() {
    setBusy(true);
    await onDeletePermanently();
  }

  if (confirmingDelete) {
    return (
      <ConfirmModal
        title={t('confirmDeleteTitle')}
        message={t('confirmDeleteMsg', { name: projectName })}
        confirmLabel={t('deletePermanently')}
        danger
        busy={busy}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={handleDelete}
      />
    );
  }

  return (
    <div className="overlay">
      <div className="modal" style={{ maxWidth: 420 }}>
        <h3>{t('archiveOrDelete')}</h3>
        <div className="hint" style={{ marginBottom: 20 }}>{t('archiveExplain')}</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="btn btn-amber" style={{ justifyContent: 'center' }} disabled={busy} onClick={handleArchive}>
            🗄 {t('archiveProject')}
          </button>
          <button className="btn" style={{ justifyContent: 'center', background: 'var(--red)', color: '#fff' }} disabled={busy} onClick={() => setConfirmingDelete(true)}>
            {t('deletePermanently')}
          </button>
          <button className="btn btn-ghost" style={{ justifyContent: 'center' }} disabled={busy} onClick={onCancel}>
            {t('cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
