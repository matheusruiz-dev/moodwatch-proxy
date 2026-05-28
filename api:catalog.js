// api/catalog.js — Vercel Serverless Function
// Proxies requests to api.movieofthenight.com to avoid CORS in the browser.

const MOTN_API_KEY = "motn-key-v4-H3ukognZkjqLlM7eawicuXpYtNzA5JuG";
const MOTN_BASE    = "https://api.movieofthenight.com/v4";

module.exports = async function handler(req, res) {
  // CORS headers — allow requests from any origin (including claude.ai)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // Handle preflight
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Build upstream URL forwarding all query params
  const params = new URLSearchParams(req.query);
  const upstream = `${MOTN_BASE}/shows/search/filters?${params}`;

  try {
    const response = await fetch(upstream, {
      headers: { "X-API-Key": MOTN_API_KEY },
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data });
    }

    // Cache response for 5 minutes on Vercel
    res.setHeader("Cache-Control", "s-maxage=300");
    return res.status(200).json(data);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
};
