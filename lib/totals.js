// Expenses the engineer paid subtract fully from the balance.
// Expenses the client paid directly do NOT subtract their full cost —
// only the engineer's fee percentage on them does, since that money
// never passed through the engineer's pooled funds.
export function computeTotals({ expenses = [], payments = [], refunds = [], feePercent = 0 }) {
  const engineerPaidSpend = expenses
    .filter(e => e.paid_by !== 'client-direct')
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  const clientDirectSpend = expenses
    .filter(e => e.paid_by === 'client-direct')
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  const totalSpendAll = engineerPaidSpend + clientDirectSpend;
  const totalPaymentsGross = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const totalRefunds = refunds.reduce((s, r) => s + Number(r.amount || 0), 0);
  const totalPayments = totalPaymentsGross - totalRefunds;
  const engineerFee = (Number(feePercent || 0) / 100) * totalSpendAll;
  const balance = totalPayments - engineerPaidSpend - engineerFee;

  return { engineerPaidSpend, clientDirectSpend, totalSpendAll, totalPaymentsGross, totalRefunds, totalPayments, engineerFee, balance };
}

export function categorySubtotals(categories = [], expenses = []) {
  const map = {};
  categories.forEach(c => { map[c.id] = { id: c.id, name: c.name, total: 0 }; });
  expenses.forEach(e => {
    if (map[e.category_id]) {
      map[e.category_id].total += Number(e.amount || 0);
    } else {
      if (!map.__uncat) map.__uncat = { id: '__uncat', name: 'Uncategorized', total: 0 };
      map.__uncat.total += Number(e.amount || 0);
    }
  });
  return Object.values(map).sort((a, b) => b.total - a.total);
}
