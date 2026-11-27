import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { computeTotals, categorySubtotals } from '@/lib/totals';
import ClientReportView from '@/components/ClientReportView';
import ClientCodeNotFound from '@/components/ClientCodeNotFound';

export const dynamic = 'force-dynamic';

export default async function ClientReportPage({ params }) {
  const code = decodeURIComponent(params.code).toUpperCase();
  const admin = supabaseAdmin();

  const { data: project } = await admin.from('projects').select('*').eq('share_code', code).maybeSingle();

  if (!project) {
    return <ClientCodeNotFound />;
  }

  const [{ data: categories }, { data: expenses }, { data: payments }, { data: refunds }] = await Promise.all([
    admin.from('categories').select('*').eq('project_id', project.id),
    admin.from('expenses').select('*').eq('project_id', project.id).order('date', { ascending: false }),
    admin.from('payments').select('*').eq('project_id', project.id),
    admin.from('refunds').select('*').eq('project_id', project.id).order('date', { ascending: false })
  ]);

  const totals = computeTotals({ expenses: expenses || [], payments: payments || [], refunds: refunds || [], feePercent: project.fee_percent });
  const catSubs = categorySubtotals(categories || [], expenses || []);

  return (
    <ClientReportView
      project={project}
      totals={totals}
      catSubs={catSubs}
      expenses={expenses || []}
      refunds={refunds || []}
      categories={categories || []}
      code={code}
    />
  );
}
