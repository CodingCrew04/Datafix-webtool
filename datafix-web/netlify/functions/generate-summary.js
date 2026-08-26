// Netlify Function — optional AI-enhanced summary.
//
// This exists for exactly one reason: the Groq API key must never be
// visible in browser JavaScript. Everything else in DataFix (cleaning,
// stats, CSV/Excel/PDF export) runs entirely client-side and never
// touches this function.
//
// Configure GROQ_API_KEY in the Netlify dashboard under
// Site settings -> Environment variables. Never put it in the repo,
// in this file, or in a committed .env file.
//
// If GROQ_API_KEY isn't set, or the Groq call fails for any reason,
// this returns a 200 with summary: null — the frontend already has a
// rule-based summary displayed instantly and just keeps showing it.

export async function handler(event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary: null, reason: "no_api_key_configured" }),
    };
  }

  let stats;
  try {
    ({ stats } = JSON.parse(event.body || "{}"));
    if (!stats || typeof stats !== "object") throw new Error("missing stats");
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid request body" }) };
  }

  const prompt =
    "You are a helpful business analyst. Based on the following sales " +
    "statistics, write a short, plain-English summary (4-6 sentences) " +
    "for a small business owner with no technical background. Be " +
    "specific with numbers, mention growth/decline, top product, top " +
    "city, and one practical suggestion. Do not use jargon.\n\n" +
    `Stats: ${JSON.stringify(stats)}`;

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300,
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      return {
        statusCode: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary: null, reason: "groq_request_failed" }),
      };
    }

    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content?.trim();

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary: text || null }),
    };
  } catch {
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ summary: null, reason: "groq_call_errored" }),
    };
  }
}
