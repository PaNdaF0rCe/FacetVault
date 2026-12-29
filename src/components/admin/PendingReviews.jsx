import { useEffect, useState } from "react";
import { getPendingReviews, approveReview, deleteReview } from "../../lib/firebase/reviews";

// Customer reviews wait here until approved; nothing renders when there are none.
export default function PendingReviews() {
  const [reviews, setReviews] = useState([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getPendingReviews().then(setReviews).catch(() => setError("Couldn't load new reviews."));
  }, []);

  const act = async (id, action) => {
    setBusy(id);
    setError("");
    try {
      await action(id);
      setReviews((list) => list.filter((r) => r.id !== id));
    } catch {
      setError("That didn't save. Please try again.");
    } finally {
      setBusy("");
    }
  };

  if (!reviews.length && !error) return null;

  return (
    <section className="rounded-[22px] border border-amber-300/20 bg-white/[0.025] p-4 sm:p-5">
      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-white/35">
        Reviews waiting for approval
      </p>
      {error && <p role="alert" className="mb-2 text-[13px] text-red-300">{error}</p>}
      <ul className="flex flex-col gap-2">
        {reviews.map((r) => (
          <li key={r.id} className="rounded-xl border border-white/8 px-4 py-3">
            <p className="text-[12px] text-white/50">
              <span className="text-amber-300" aria-label={`${r.rating} out of 5 stars`}>{"★".repeat(r.rating)}</span>
              {" "}{r.name}{r.location ? `, ${r.location}` : ""}
            </p>
            <p className="mt-1 whitespace-pre-wrap break-words text-[14px] text-white/80">{r.text}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={busy === r.id} onClick={() => act(r.id, approveReview)} className="lux-button-primary px-4 py-2 text-[12px] disabled:opacity-60">
                Approve
              </button>
              <button
                type="button"
                disabled={busy === r.id}
                onClick={() => window.confirm("Delete this review? This can't be undone.") && act(r.id, deleteReview)}
                className="lux-button-secondary px-4 py-2 text-[12px] disabled:opacity-60"
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
