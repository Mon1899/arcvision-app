'use client';
import { fmtMoney } from '@/lib/currency';

const PALETTE = ['#161616', '#3D5A80', '#1E8E5A', '#C0392B', '#D97706', '#7C3AED', '#0EA5E9', '#DB2777', '#65A30D', '#9AA0A6'];

export default function PieChart({ data, currency }) {
  const rows = (data || []).filter(d => d.total > 0);
  const total = rows.reduce((s, d) => s + d.total, 0);
  if (!total) return <div className="hint" style={{ fontSize: 13, color: 'var(--ink-soft)' }}>No spending recorded yet.</div>;

  let cumulative = 0;
  const stops = rows.map((d, i) => {
    const pct = (d.total / total) * 100;
    const start = cumulative;
    cumulative += pct;
    return `${PALETTE[i % PALETTE.length]} ${start}% ${cumulative}%`;
  }).join(', ');

  return (
    <div style={{ display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
      <div
        style={{
          width: 170, height: 170, borderRadius: '50%', flexShrink: 0,
          background: `conic-gradient(${stops})`,
          boxShadow: 'inset 0 0 0 1px var(--line)'
        }}
      />
      <div style={{ flex: 1, minWidth: 200 }}>
        {rows.map((d, i) => (
          <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, marginBottom: 7 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: PALETTE[i % PALETTE.length], flexShrink: 0 }} />
            <span style={{ flex: 1, color: 'var(--ink-soft)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
            <span style={{ fontFamily: 'var(--mono)', color: 'var(--ink)' }}>{fmtMoney(d.total, currency)}</span>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-faint)', width: 36, textAlign: 'right' }}>{((d.total / total) * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
