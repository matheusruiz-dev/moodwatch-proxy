// api/catalog.js — Vercel Edge Function
// Proxies requests to api.movieofthenight.com to avoid CORS in the browser.
// Deploy: push this file to a Vercel project. The function is available at
//   https://<your-project>.vercel.app/api/catalog

export const config = { runtime: "edge" };

const MOTN_API_KEY = "motn-key-v4-H3ukognZkjqLlM7eawicuXpYtNzA5JuG";
const MOTN_BASE    = "https://api.movieofthenight.com/v4";

// Allowed origins — add your own domain if needed
const ALLOWED_ORIGINS = ["https://claude.ai", "http://localhost:3000"];

export default async function handler(req) {
  const origin = req.headers.get("origin") || "";
  const corsOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];

  // Handle preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: corsHeaders(corsOrigin),
    });
  }

  if (req.method !== "GET") {
    return json({ error: "Method not allowed" }, 405, corsOrigin);
  }

  // Forward all query params to MOTN
  const { searchParams } = new URL(req.url);
  const upstream = `${MOTN_BASE}/shows/search/filters?${searchParams}`;

  try {
    const res = await fetch(upstream, {
      headers: { "X-API-Key": MOTN_API_KEY },
    });

    const data = await res.json();

    if (!res.ok) {
      return json({ error: data }, res.status, corsOrigin);
    }

    return json(data, 200, corsOrigin);
  } catch (e) {
    return json({ error: e.message }, 500, corsOrigin);
  }
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin":  origin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "s-maxage=300", // cache 5 min on Vercel edge
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders(origin) },
  });
}
