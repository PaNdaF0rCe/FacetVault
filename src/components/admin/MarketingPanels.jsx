import { useState } from "react";

// Calendar, Campaigns and Results tabs. Data and actions come in as props.

const CARD = "rounded-3xl border border-white/8 bg-white/3";
const LABEL = "text-[10px] uppercase tracking-[0.22em] text-white/40";
const INPUT = "w-full rounded-xl border border-white/10 bg-obsidian-800 px-3 py-2.5 text-base sm:text-sm text-white/80 outline-none focus:border-amber-300/40 [color-scheme:dark]";
const BUTTON = "rounded-2xl border border-amber-300/25 bg-amber-300/8 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-200 transition hover:bg-amber-300/14 disabled:opacity-50";

const WEEKDAYS = [[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]];

const lka = (ts, options) => (ts?.toDate ? ts.toDate().toLocaleString("en-GB", { timeZone: "Asia/Colombo", ...options }) : "");
const DATE = { weekday: "short", day: "numeric", month: "short" };
const TIME = { hour: "numeric", minute: "2-digit", hour12: true };

function Empty({ children }) {
  return <p className={`${CARD} px-6 py-12 text-center text-sm text-white/50`}>{children}</p>;
}

function Thumb({ draft }) {
  const src = draft.brandedImageUrl || draft.originalImageUrl;
  return src
    ? <img src={src} alt="" loading="lazy" className="h-14 w-12 shrink-0 rounded-lg object-cover" />
    : <span className="flex h-14 w-12 shrink-0 items-center justify-center rounded-lg bg-white/4 text-white/20">◇</span>;
}

// ── calendar ─────────────────────────────────────────────────────────────────

export function CalendarPanel({ drafts, typeLabels, renderCard }) {
  const [openId, setOpenId] = useState(null);
  const upcoming = drafts
    .filter((d) => ["pending", "approved", "publishing", "awaiting_image", "awaiting_question_selection"].includes(d.status) && d.scheduledPostTime?.toDate)
    .sort((a, b) => a.scheduledPostTime.toDate() - b.scheduledPostTime.toDate());

  if (!upcoming.length) return <Empty>Nothing is scheduled. Plan a campaign to fill the calendar.</Empty>;

  return (
    <ul className="mx-auto max-w-2xl space-y-2">
      {upcoming.map((d) => (
        <li key={d.id} className={CARD}>
          <button type="button" aria-expanded={openId === d.id} onClick={() => setOpenId(openId === d.id ? null : d.id)} className="flex w-full items-center gap-3 p-3 text-left">
            <Thumb draft={d} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-white/85">{lka(d.scheduledPostTime, DATE)} · {lka(d.scheduledPostTime, TIME)}</span>
              <span className="block truncate text-xs text-white/45">
                {typeLabels[d.postType] || d.postType}{d.stoneName ? ` · ${d.stoneName}` : ""}{d.campaignName ? ` · ${d.campaignName}` : ""}
              </span>
            </span>
            <span className="shrink-0 text-[10px] uppercase tracking-[0.18em] text-amber-300/70">{openId === d.id ? "Close" : "Edit"}</span>
          </button>
          {openId === d.id && <div className="p-2 pt-0">{renderCard(d)}</div>}
        </li>
      ))}
    </ul>
  );
}

// ── campaigns ────────────────────────────────────────────────────────────────

function groupCampaigns(drafts) {
  const byId = new Map();
  for (const d of drafts) {
    const c = byId.get(d.campaignId) || { id: d.campaignId, name: d.campaignName, goal: d.campaignGoal, ads: d.campaignAds, drafts: [] };
    c.drafts.push(d);
    byId.set(d.campaignId, c);
  }
  return [...byId.values()].sort((a, b) => b.id.localeCompare(a.id));
}

export function CampaignPanel({ drafts, onPlan, onCancel, onCopy }) {
  const [form, setForm] = useState({ name: "", goal: "", start: "", end: "", days: [1, 4] });
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const toggle = (day) => setForm((f) => ({ ...f, days: f.days.includes(day) ? f.days.filter((d) => d !== day) : [...f.days, day] }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await onPlan(form)) setForm((f) => ({ ...f, name: "", goal: "" }));
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <form onSubmit={submit} className={`${CARD} space-y-4 p-5`}>
        <label className="block space-y-1.5">
          <span className={LABEL}>Campaign name</span>
          <input required maxLength={80} value={form.name} onChange={set("name")} className={INPUT} placeholder="Birthstone season" />
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Goal</span>
          <textarea required maxLength={500} rows={3} value={form.goal} onChange={set("goal")} className={`${INPUT} resize-none`} placeholder="Get people asking about January garnets as gifts" />
          <span className="block text-xs text-white/35">Put any offer or deadline here. The bot will not make one up.</span>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className={LABEL}>First day</span>
            <input required type="date" value={form.start} onChange={set("start")} className={INPUT} />
          </label>
          <label className="block space-y-1.5">
            <span className={LABEL}>Last day</span>
            <input required type="date" min={form.start} value={form.end} onChange={set("end")} className={INPUT} />
          </label>
        </div>
        <fieldset>
          <legend className={`${LABEL} mb-2`}>Post on</legend>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map(([day, label]) => (
              <label key={day} className="cursor-pointer rounded-xl border border-white/10 px-3 py-2 text-xs text-white/50 has-[:checked]:border-amber-300/50 has-[:checked]:bg-amber-300/12 has-[:checked]:text-amber-200 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-amber-300">
                <input type="checkbox" className="sr-only" checked={form.days.includes(day)} onChange={() => toggle(day)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" disabled={busy} className={`${BUTTON} w-full`}>{busy ? "Planning…" : "Plan campaign"}</button>
        <p className="text-xs text-white/35">Up to 20 posts. They go out automatically unless you cancel them in the calendar.</p>
      </form>

      {groupCampaigns(drafts).map((c) => {
        const open = c.drafts.filter((d) => ["pending", "approved"].includes(d.status));
        const posted = c.drafts.filter((d) => d.status === "posted").length;
        return (
          <section key={c.id} className={`${CARD} space-y-3 p-5`}>
            <div>
              <h2 className="text-base font-semibold text-white">{c.name}</h2>
              <p className="text-xs text-white/45">{c.goal}</p>
              <p className="mt-1 text-xs text-amber-300/70">{open.length} to come · {posted} posted</p>
            </div>
            {c.ads && (
              <details>
                <summary className={`${LABEL} cursor-pointer`}>Ad wording</summary>
                <p className="mt-3 text-xs text-white/50">Audience: {c.ads.audience}</p>
                {c.ads.variations.map((v) => (
                  <div key={v.headline} className="mt-3 rounded-2xl border border-white/8 p-3">
                    <p className="text-sm font-semibold text-white/85">{v.headline}</p>
                    <p className="mt-1 text-xs leading-relaxed text-white/60">{v.text}</p>
                    {v.warnings?.map((w) => <p key={w} className="mt-1 text-xs text-amber-300/80">Check: {w}</p>)}
                    <button type="button" onClick={() => onCopy(`${v.headline}\n\n${v.text}`)} className="mt-2 text-[10px] uppercase tracking-[0.18em] text-amber-300/80 hover:text-amber-200">Copy</button>
                  </div>
                ))}
              </details>
            )}
            {open.length > 0 && (
              <button type="button" onClick={() => onCancel(c, open)} className="text-[10px] uppercase tracking-[0.18em] text-red-300/70 hover:text-red-300">
                Cancel {open.length} remaining
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

// ── results ──────────────────────────────────────────────────────────────────

// Reach is null when the Meta token lacks the insights permission.
function totals(metrics) {
  const platforms = [metrics?.ig, metrics?.fb].filter(Boolean);
  const reached = platforms.filter((p) => p.reach != null);
  return {
    reach: reached.length ? reached.reduce((n, p) => n + p.reach, 0) : null,
    reactions: platforms.reduce((n, p) => n + p.likes + p.comments + (p.shares || 0), 0),
  };
}

const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : "–");

export function ResultsPanel({ posted, typeLabels, onRefresh }) {
  const [busy, setBusy] = useState(false);
  const recent = posted
    .filter((d) => d.postedAt?.toDate && Date.now() - d.postedAt.toDate() < 30 * 864e5)
    .sort((a, b) => b.postedAt.toDate() - a.postedAt.toDate());
  const measured = recent.filter((d) => d.metrics);
  const byType = [...new Set(measured.map((d) => d.postType))]
    .map((type) => {
      const all = measured.filter((d) => d.postType === type).map((d) => totals(d.metrics));
      return { type, posts: all.length, reach: average(all.map((t) => t.reach).filter((n) => n != null)), reactions: average(all.map((t) => t.reactions)) };
    })
    .sort((a, b) => (b.reach || 0) - (a.reach || 0) || (b.reactions || 0) - (a.reactions || 0));
  const notes = [...new Set(measured.flatMap((d) => d.metrics.notes || []))].slice(0, 3);

  const refresh = async () => {
    setBusy(true);
    await onRefresh();
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-white/45">Posts from the last 30 days, Instagram and Facebook added together.</p>
        <button type="button" onClick={refresh} disabled={busy} className={`${BUTTON} shrink-0`}>{busy ? "Checking…" : "Refresh"}</button>
      </div>

      {notes.length > 0 && (
        <div className="rounded-2xl border border-amber-300/25 bg-amber-300/6 px-4 py-3 text-xs text-amber-200/80">
          <p className="font-semibold">Some numbers could not be read from Meta:</p>
          {notes.map((n) => <p key={n} className="mt-1 break-words">{n}</p>)}
        </div>
      )}

      {byType.length > 0 && (
        <table className={`${CARD} w-full text-left text-sm text-white/70`}>
          <thead>
            <tr className={LABEL}>
              <th className="p-3 font-normal">Post type</th><th className="p-3 font-normal">Posts</th>
              <th className="p-3 font-normal">Avg reach</th><th className="p-3 font-normal">Avg reactions</th>
            </tr>
          </thead>
          <tbody>
            {byType.map((t) => (
              <tr key={t.type} className="border-t border-white/8">
                <td className="p-3">{typeLabels[t.type] || t.type}</td><td className="p-3">{t.posts}</td>
                <td className="p-3">{t.reach}</td><td className="p-3">{t.reactions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!recent.length && <Empty>No posts in the last 30 days.</Empty>}

      <ul className="space-y-2">
        {recent.map((d) => {
          const t = d.metrics && totals(d.metrics);
          return (
            <li key={d.id} className={`${CARD} flex items-center gap-3 p-3`}>
              <Thumb draft={d} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-white/85">{typeLabels[d.postType] || d.postType}{d.stoneName ? ` · ${d.stoneName}` : ""}</p>
                <p className="text-xs text-white/40">{lka(d.postedAt, DATE)}{d.storyIgId || d.storyFbId ? " · story posted" : ""}</p>
                {d.storyError && <p className="break-words text-xs text-amber-300/80">Story: {d.storyError}</p>}
              </div>
              <p className="shrink-0 text-right text-xs text-white/55">
                {t ? <>{t.reach ?? "–"} reach<br />{t.reactions} reactions</> : "Not checked yet"}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
