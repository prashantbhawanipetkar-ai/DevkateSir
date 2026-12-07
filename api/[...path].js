// Vercel catch-all function for the public library and teacher dashboard API.
import { del } from "@vercel/blob";
import { handleUpload } from "@vercel/blob/client";
import { handle } from "../lib/core.js";

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  let raw;
  if (req.method !== "GET" && req.method !== "HEAD") {
    try {
      const body = req.body;
      if (body !== undefined && body !== null) {
        raw = typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body);
      }
    } catch {
      // Fall back to reading the raw request stream.
    }
    if (raw === undefined) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      raw = Buffer.concat(chunks);
    }
  }

  const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0];
  const headers = new Headers();
  for (const key of Object.keys(req.headers)) {
    const value = req.headers[key];
    if (value != null) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }

  const request = new Request(proto + "://" + (req.headers.host || "localhost") + req.url, {
    method: req.method,
    headers,
    body: raw && raw.length ? raw : undefined,
  });

  const response = await handle(request, process.env, { del, handleUpload });
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    if (key !== "set-cookie") res.setHeader(key, value);
  });
  const cookies = response.headers.getSetCookie ? response.headers.getSetCookie() : [];
  if (cookies.length) res.setHeader("set-cookie", cookies);
  res.end(Buffer.from(await response.arrayBuffer()));
}
