'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import Sidebar from '@/components/Sidebar';

export default function AppLayout({ children }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      if (!data?.user) {
        router.replace('/login');
        return;
      }
      // Claim any pending team invite that matches this account's email.
      try {
        await supabase.from('team_members')
          .update({ member_id: data.user.id, status: 'active', joined_at: new Date().toISOString() })
          .eq('email', data.user.email)
          .is('member_id', null);
      } catch (e) { /* best-effort */ }
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace('/login');
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, [router]);

  if (!ready) {
    return <div style={{ padding: 60, textAlign: 'center', color: 'var(--ink-soft)' }}>Loading…</div>;
  }

  return (
    <div id="engineerShell">
      <Sidebar />
      <div id="main">{children}</div>
    </div>
  );
}
