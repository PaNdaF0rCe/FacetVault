/**
 * Vercel Cron — bot wake-up ping
 *
 * Runs at 7:00 PM LKA (13:30 UTC), after both post times. The free Render
 * instance sleeps between requests and loses its timers; on waking, the bot
 * publishes any approved draft that is due.
 */
export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const botUrl = process.env.BOT_URL || "https://facetvaultbot.onrender.com";

  try {
    console.log(`[wake-bot] Pinging ${botUrl}/`);

    const response = await fetch(`${botUrl}/`, {
      method: "GET",
      signal: AbortSignal.timeout(20_000),
    });

    const text = await response.text();
    console.log(`[wake-bot] Bot responded: ${text}`);

    return res.status(200).json({ ok: true, botStatus: text });
  } catch (err) {
    // A timeout here just means Render is still waking — that's fine,
    // the request itself triggered the cold start.
    console.warn(`[wake-bot] Ping timed out or failed: ${err.message} (bot is waking up)`);
    return res.status(200).json({ ok: true, note: "Ping sent, bot waking up", error: err.message });
  }
}
