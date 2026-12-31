import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { auth, db } from "../../lib/firebase/config";
import { summarizeInvoices } from "../../lib/invoice-totals";

const INVOICE_APP = "https://facetvault-invoice-app.vercel.app";
const AMBRIX = "https://ambrix-growth.onrender.com/money";

const money = (amount) => `Rs. ${amount.toLocaleString("en-LK", { maximumFractionDigits: 2 })}`;

const invoicesOf = async (company) => {
  const snap = await getDocs(query(collection(db, "invoices"), where("companyId", "==", company.id)));
  return summarizeInvoices(snap.docs.map((d) => ({ ...d.data(), id: d.id })));
};

/** What customers have paid and still owe, from the shared invoice app. */
export default function InvoiceMoney() {
  const [data, setData] = useState(null); // { store, both } or { failed: true }

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const mine = await getDocs(
        query(collection(db, "companies"), where("ownerUids", "array-contains", auth.currentUser?.uid ?? ""))
      );
      const named = (name) => mine.docs.find((d) => d.data().name?.toLowerCase().includes(name));
      const [storeDoc, ambrixDoc] = [named("facetvault"), named("ambrix")];
      if (!storeDoc) throw new Error("This login is not an owner of FacetVault in the invoice app.");
      const [store, ambrix] = await Promise.all([invoicesOf(storeDoc), ambrixDoc && invoicesOf(ambrixDoc)]);
      if (!cancelled) {
        setData({
          store,
          both: ambrix && { paid: store.paid + ambrix.paid, unpaid: store.unpaid + ambrix.unpaid },
        });
      }
    })().catch((err) => {
      console.error("Invoice load error:", err);
      if (!cancelled) setData({ failed: true });
    });

    return () => { cancelled = true; };
  }, []);

  const store = data?.store;

  return (
    <section className="rounded-[22px] border border-white/8 bg-[linear-gradient(180deg,rgba(13,27,42,0.96),rgba(17,35,56,0.97))] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-white">Invoices</h2>
        <div className="flex flex-wrap gap-2">
          <a href={INVOICE_APP} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-2xl border border-white/15 px-4 text-sm font-semibold text-white/80 transition hover:bg-white/5">
            Invoice app
          </a>
          <a href={AMBRIX} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-2xl border border-white/15 px-4 text-sm font-semibold text-white/80 transition hover:bg-white/5">
            Ambrix dashboard
          </a>
        </div>
      </div>

      {!data && <p className="mt-4 text-sm text-white/55">Loading invoices…</p>}
      {data?.failed && (
        <p className="mt-4 text-sm leading-6 text-white/70">
          The invoices could not be loaded. If this keeps happening, add this login as an owner of FacetVault in the invoice app.
        </p>
      )}

      {store && (
        <>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            <Figure label="Not paid yet" value={money(store.unpaid)} />
            <Figure label="Overdue" value={money(store.overdue)} alert={store.overdue > 0} />
            <Figure label="Paid this month" value={money(store.paid)} />
            <Figure label="Drafts to finish" value={store.drafts} />
          </dl>
          {store.other > 0 && (
            <p className="mt-3 text-sm text-white/55">{store.other} more in other currencies, not counted here.</p>
          )}
          {store.open.length > 0 && (
            <ul className="mt-4 divide-y divide-white/8 border-t border-white/8">
              {store.open.slice(0, 5).map((invoice) => (
                <li key={invoice.id}>
                  <a
                    href={`${INVOICE_APP}/#open=invoice:${encodeURIComponent(invoice.id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-14 items-center justify-between gap-4 py-2 transition hover:bg-white/[0.03]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-white">{invoice.customer?.name || "No name"}</span>
                      <span className={`text-sm ${invoice.state === "overdue" ? "text-red-300" : "text-white/55"}`}>
                        {invoice.state === "draft" ? "Draft to finish" : invoice.state === "overdue" ? "Overdue" : "Waiting for payment"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-white">
                      {invoice.currency && invoice.currency !== "LKR" ? `${invoice.currency} ${invoice.total.toLocaleString("en-LK")}` : money(invoice.total)}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
          {data.both && (
            <p className="mt-4 border-t border-white/8 pt-4 text-sm leading-6 text-white/70">
              With Ambrix: {money(data.both.paid)} paid this month, {money(data.both.unpaid)} not paid yet.
            </p>
          )}
        </>
      )}
    </section>
  );
}

function Figure({ label, value, alert }) {
  return (
    <div>
      <dt className="text-sm text-white/55">{label}</dt>
      <dd className={`mt-1 text-lg font-semibold ${alert ? "text-red-300" : "text-white"}`}>{value}</dd>
    </div>
  );
}
