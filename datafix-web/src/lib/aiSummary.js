/**
 * Calls the Netlify Function that proxies to Groq using a server-side
 * API key (see netlify/functions/generate-summary.js). The key never
 * touches the browser. If the function isn't deployed, isn't configured
 * with a key, or the call fails for any reason, this resolves to null —
 * the caller already has the rule-based summary as the default, so
 * there's nothing to fall back to here; it's the function's job.
 */
export async function fetchAiEnhancedSummary(stats) {
  try {
    const response = await fetch("/.netlify/functions/generate-summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stats }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data.summary || null;
  } catch {
    return null;
  }
}
