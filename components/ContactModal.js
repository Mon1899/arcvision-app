'use client';
import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { uid } from '@/lib/helpers';
import { showToast } from '@/lib/toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function ContactModal({ project, contactType, editing, onClose, onSaved }) {
  const { t } = useLanguage();
  const [name, setName] = useState(editing?.name || '');
  const [idNumber, setIdNumber] = useState(editing?.id_number || '');
  const [phone, setPhone] = useState(editing?.phone || '');
  const [notes, setNotes] = useState(editing?.notes || '');
  const [photoUrl, setPhotoUrl] = useState(editing?.photo_url || null);
  const [photoPreview, setPhotoPreview] = useState(editing?.photo_url || null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const canImportContacts = typeof window !== 'undefined' && 'contacts' in navigator && 'ContactsManager' in window;

  async function handleImportContact() {
    if (!canImportContacts) {
      showToast(t('contactImportUnsupported'));
      return;
    }
    try {
      const results = await navigator.contacts.select(['name', 'tel'], { multiple: false });
      if (results && results.length) {
        const c = results[0];
        if (c.name && c.name[0]) setName(c.name[0]);
        if (c.tel && c.tel[0]) setPhone(c.tel[0]);
      }
    } catch (err) {
      showToast(t('contactImportUnsupported'));
    }
  }

  async function handlePhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 3.5 * 1024 * 1024) { showToast('That file is too large (max ~3.5 MB).'); return; }
    setPhotoPreview(URL.createObjectURL(file));
    setUploading(true);
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user?.id) { setUploading(false); showToast('Please sign in again.'); return; }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${userData.user.id}/${project.id}/contacts/${uid()}-${safeName}`;
    const { error: upErr } = await supabase.storage.from('attachments').upload(path, file);
    if (!upErr) {
      const { data: pub } = supabase.storage.from('attachments').getPublicUrl(path);
      setPhotoUrl(pub.publicUrl);
    } else {
      showToast('Could not upload the photo.');
    }
    setUploading(false);
  }

  async function handleSave() {
    if (!name.trim()) { showToast('Enter a name.'); return; }
    setSaving(true);
    const payload = {
      project_id: project.id,
      contact_type: contactType,
      name: name.trim(),
      id_number: idNumber.trim(),
      phone: phone.trim(),
      notes: notes.trim(),
      photo_url: photoUrl
    };
    try {
      const result = editing
        ? await supabase.from('project_contacts').update(payload).eq('id', editing.id)
        : await supabase.from('project_contacts').insert(payload);
      if (result.error) throw result.error;
      showToast('Saved.');
      onSaved();
    } catch (error) { showToast(error?.message || 'Could not save contact.'); }
    finally { setSaving(false); }
  }

  const title = contactType === 'supplier'
    ? (editing ? t('edit') + ' ' + t('suppliers') : t('addSupplier'))
    : (editing ? t('edit') + ' ' + t('contractors') : t('addContractor'));

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{title}</h3>

        <div className="ocr-box">
          <span className="lbl">{t('photo')}</span>
          <input type="file" accept="image/*" onChange={handlePhoto} />
          {uploading && <div className="ocr-status"><div className="spinner" /> …</div>}
          {photoPreview && (
            <img src={photoPreview} alt={name} style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: '50%', marginTop: 8, border: '1px solid var(--line)' }} />
          )}
          <div style={{ marginTop: 10 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleImportContact}>{t('importFromContacts')}</button>
          </div>
        </div>

        <div className="field"><label>{t('name')}</label><input value={name} onChange={e => setName(e.target.value)} /></div>
        <div className="field-row">
          <div className="field"><label>{t('idNumber')}</label><input value={idNumber} onChange={e => setIdNumber(e.target.value)} /></div>
          <div className="field"><label>{t('phone')}</label><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} /></div>
        </div>
        <div className="field"><label>{t('notes')}</label><textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} /></div>

        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={onClose}>{t('cancel')}</button>
          <button className="btn btn-primary" disabled={saving || uploading} onClick={handleSave}>{saving ? t('saving') : t('save')}</button>
        </div>
      </div>
    </div>
  );
}
