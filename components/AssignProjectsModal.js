'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { showToast } from '@/lib/toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export default function AssignProjectsModal({ member, onClose, onChanged }) {
  const { t } = useLanguage();
  const [projects, setProjects] = useState([]);
  const [assignedIds, setAssignedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    const { data: myProjects } = await supabase.from('projects').select('*').eq('user_id', userData.user.id).is('archived_at', null).order('name');
    const { data: assignments } = await supabase.from('project_members').select('*').eq('member_id', member.member_id);
    setProjects(myProjects || []);
    setAssignedIds(new Set((assignments || []).map(a => a.project_id)));
    setLoading(false);
  }

  async function toggle(project) {
    setBusyId(project.id);
    try {
      const { data: userData, error: authError } = await supabase.auth.getUser();
      if (authError || !userData?.user?.id) throw new Error('Please sign in again.');
      if (assignedIds.has(project.id)) {
        const { error } = await supabase.from('project_members').delete().eq('project_id', project.id).eq('member_id', member.member_id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('project_members').insert({ project_id: project.id, member_id: member.member_id, email: member.email, assigned_by: userData.user.id });
        if (error) throw error;
        const { error: noticeError } = await supabase.from('notifications').insert({ recipient_id: member.member_id, sender_id: userData.user.id, project_id: project.id, type: 'assigned', title: t('addedToProjectTitle'), message: t('addedToProjectMsg', { name: project.name }) });
        if (noticeError) showToast('Project assigned, but notification could not be sent.');
      }
      await load(); onChanged();
    } catch (error) { showToast(error?.message || 'Could not update assignment.'); }
    finally { setBusyId(null); }
  }

  return (
    <div className="overlay">
      <div className="modal">
        <h3>{t('assignProjects')}</h3>
        <div className="hint">{member.email}</div>
        {loading ? <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>…</p> : projects.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--ink-soft)' }}>{t('noProjectsYet')}</p>
        ) : (
          <div className="cat-manage-list">
            {projects.map(p => {
              const checked = assignedIds.has(p.id);
              return (
                <label key={p.id} className="cat-manage-row" style={{ cursor: 'pointer', justifyContent: 'space-between' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input type="checkbox" checked={checked} disabled={busyId === p.id} onChange={() => toggle(p)} />
                    {p.name}
                  </span>
                  <span className="cat-count">{checked ? '✓' : ''}</span>
                </label>
              );
            })}
          </div>
        )}
        <div className="modal-actions">
          <button className="btn btn-primary" onClick={onClose}>{t('save')}</button>
        </div>
      </div>
    </div>
  );
}
