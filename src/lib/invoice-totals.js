/** Same sum as invoiceMath.js in the invoice app and money.py in Ambrix Growth. */
export function invoiceTotal({ items = [], discount, discountType, taxRate }) {
  const n = (value) => Number(value) || 0;
  const subtotal = items.reduce((sum, item) => sum + n(item.price) * n(item.quantity), 0);
  const off = discountType === "percent" ? (subtotal * n(discount)) / 100 : n(discount);
  return Math.round((subtotal - off) * (1 + n(taxRate) / 100) * 100) / 100;
}

/** Rupees only; anything in another currency is counted in `other`. `today` is YYYY-MM-DD, local time. */
export function summarizeInvoices(invoices, today = new Date().toLocaleDateString("en-CA")) {
  const sums = { paid: 0, unpaid: 0, overdue: 0, drafts: 0, other: 0, open: [] };
  for (const invoice of invoices) {
    const late = invoice.status === "pending" && invoice.dueDate && invoice.dueDate < today;
    const state = late ? "overdue" : invoice.status || "draft";
    const total = invoiceTotal(invoice);
    if (state !== "paid") sums.open.push({ ...invoice, state, total });
    if (state === "draft") {
      sums.drafts += 1;
    } else if (state === "paid" && (invoice.paidOn || invoice.issuedDate || "").slice(0, 7) !== today.slice(0, 7)) {
      continue;
    } else if (invoice.currency && invoice.currency !== "LKR") {
      sums.other += 1;
    } else if (state === "paid") {
      sums.paid += total;
    } else {
      sums.unpaid += total;
      if (state === "overdue") sums.overdue += total;
    }
  }
  const order = { overdue: 0, pending: 1, draft: 2 };
  sums.open.sort((a, b) => order[a.state] - order[b.state] || (b.issuedDate || "").localeCompare(a.issuedDate || ""));
  return sums;
}
