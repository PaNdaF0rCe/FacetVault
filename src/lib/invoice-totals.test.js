import assert from "node:assert/strict";
import test from "node:test";
import { invoiceTotal, summarizeInvoices } from "./invoice-totals.js";

const one = (price, rest = {}) => ({ items: [{ price, quantity: 1 }], currency: "LKR", issuedDate: "2027-01-02", ...rest });

test("total matches the invoice app", () => {
  const items = [{ price: 100, quantity: 2 }, { price: "50", quantity: 1 }];
  assert.equal(invoiceTotal({ items, discount: 10, discountType: "percent", taxRate: 18 }), 265.5);
  assert.equal(invoiceTotal({ items, discount: 50, discountType: "fixed" }), 200);
  assert.equal(invoiceTotal({}), 0);
});

test("sums by state, month and currency", () => {
  const sums = summarizeInvoices([
    one(10, { status: "pending", dueDate: "2027-01-04" }),
    one(20, { status: "pending", dueDate: "2027-01-05" }),
    one(5, { status: "overdue" }),
    one(100, { status: "paid", paidOn: "2027-01-01", issuedDate: "2026-12-01" }),
    one(1000, { status: "paid", paidOn: "2026-12-31" }),
    one(40, { status: "paid" }),
    one(7, { status: "draft" }),
    one(300, { status: "pending", currency: "USD" }),
  ], "2027-01-05");
  assert.deepEqual([sums.unpaid, sums.overdue, sums.paid, sums.drafts, sums.other], [35, 15, 140, 1, 1]);
  assert.deepEqual(sums.open.map((i) => i.state), ["overdue", "overdue", "pending", "pending", "draft"]);
});
