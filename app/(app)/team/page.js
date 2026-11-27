'use client';
import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { showToast } from '@/lib/toast';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import InviteMemberModal from '@/components/InviteMemberModal';
import AssignProjectsModal from '@/components/AssignProjectsModal';
import NotifyMemberModal from '@/components/NotifyMemberModal';

export default function TeamPage() {
  const { t } = useLanguage();
  const [members, setMembers] = useState([]);
  const [assignmentCounts, setAssignmentCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [notifyTarget, setNotifyTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    const { data: rows } = await supabase.from('team_members').select('*').eq('admin_id', userData.user.id).order('invited_at', { ascending: false });
    setMembers(rows || []);

    const { data: myProjects } = await supabase.from('projects').select('id').eq('user_id', userData.user.id);
    const myProjectIds = (myProjects || []).map(p => p.id);
    if (myProjectIds.length) {
      const { data: assignments } = await supabase.from('project_members').select('member_id').in('project_id', myProjectIds);
      const counts = {};
      (assignments || []).forEach(a => { counts[a.member_id] = (counts[a.member_id] || 0) + 1; });
      setAssignmentCounts(counts);
    } else {
      setAssignmentCounts({});
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function removeMember(member) {
    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError || !userData?.user?.id) { showToast('Please sign in again.'); return; }
    if (member.member_id) {
      const { data: myProjects } = await supabase.from('projects').select('id').eq('user_id', userData.user.id);
      const ids = (myProjects || []).map(p => p.id);
      if (ids.length) {
        const { error } = await supabase.from('project_members').delete().eq('member_id', member.member_id).in('project_id', ids);
        if (error) { showToast(error.message || 'Could not remove project assignments.'); return; }
      }
    }
    const { error } = await supabase.from('team_members').delete().eq('id', member.id);
    if (error) { showToast(error.message || 'Could not remove member.'); return; }
    showToast('Removed.');
    load();
  }

  return (
    <>
      <div id="topbar">
        <div className="row1">
          <div><h1 id="projTitle">{t('myTeam')}</h1></div>
          <div className="topbar-actions">
            <button className="btn btn-amber btn-sm" onClick={() => setShowInvite(true)}>{t('inviteByEmail')}</button>
          </div>
        </div>
      </div>
      <div id="content">
        {loading ? (
          <div className="empty-state"><p>…</p></div>
        ) : members.length === 0 ? (
          <div className="empty-state">
            <h2>{t('myTeam')}</h2>
            <p>{t('noTeamYet')}</p>
            <button className="btn btn-primary" onClick={() => setShowInvite(true)}>{t('inviteByEmail')}</button>
          </div>
        ) : (
          <table className="ledger">
            <thead><tr><th>{t('email')}</th><th>{t('active')}</th><th>{t('assignedProjects')}</th><th></th></tr></thead>
            <tbody>
              {members.map(m => (
                <tr key={m.id}>
                  <td>{m.email}</td>
                  <td>
                    {m.status === 'active' ? (
                      <span className="paidby-badge" style={{ background: 'var(--green-soft)', color: 'var(--green)' }}>{t('active')}</span>
                    ) : (
                      <span className="paidby-badge">{t('pending')}</span>
                    )}
                  </td>
                  <td>{assignmentCounts[m.member_id] || 0}</td>
                  <td>
                    <div className="row-actions">
                      {m.status === 'active' && <>
                        <button className="link-btn" onClick={() => setAssignTarget(m)}>{t('assignProjects')}</button>
                        <button className="link-btn" onClick={() => setNotifyTarget(m)}>{t('notify')}</button>
                      </>}
                      <button className="link-btn del" onClick={() => removeMember(m)}>{t('remove')}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showInvite && (
        <InviteMemberModal onClose={() => setShowInvite(false)} onInvited={() => { setShowInvite(false); load(); }} />
      )}
      {assignTarget && (
        <AssignProjectsModal member={assignTarget} onClose={() => setAssignTarget(null)} onChanged={load} />
      )}
      {notifyTarget && (
        <NotifyMemberModal member={notifyTarget} onClose={() => setNotifyTarget(null)} onSent={() => setNotifyTarget(null)} />
      )}
    </>
  );
}
