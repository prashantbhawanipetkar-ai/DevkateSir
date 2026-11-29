// Vercel Function: every address that starts with /api/ lands here.
import { del } from "@vercel/blob";
import { handleUpload } from "@vercel/blob/client";
import { handle } from "../lib/core.js";

export default async function handler(req, res) {
  let raw;
  if (req.method !== "GET" && req.method !== "HEAD") {
    try {
      const b = req.body; // Vercel may already have read the body
      if (b !== undefined && b !== null) raw = typeof b === "string" || Buffer.isBuffer(b) ? b : JSON.stringify(b);
    } catch (e) { /* empty or invalid body */ }
    if (raw === undefined) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      raw = Buffer.concat(chunks);
    }
  }
  const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0];
  const headers = new Headers();
  for (const k of Object.keys(req.headers)) { const v = req.headers[k]; if (v != null) headers.set(k, Array.isArray(v) ? v.join(", ") : v); }
  const request = new Request(proto + "://" + (req.headers.host || "localhost") + req.url, { method: req.method, headers, body: raw && raw.length ? raw : undefined });
  const out = await handle(request, process.env, { del, handleUpload });
  res.statusCode = out.status;
  out.headers.forEach((v, k) => { if (k !== "set-cookie") res.setHeader(k, v); });
  const sc = out.headers.getSetCookie ? out.headers.getSetCookie() : [];
  if (sc.length) res.setHeader("set-cookie", sc);
  res.end(Buffer.from(await out.arrayBuffer()));
}
