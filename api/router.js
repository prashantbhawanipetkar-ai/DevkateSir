// Single Vercel Function for all API endpoints in this non-Next.js project.
// vercel.json rewrites /api/* requests here and passes the original API path in ?route=.
import { del } from "@vercel/blob";
import { handleUpload } from "@vercel/blob/client";
import { handle } from "../lib/core.js";

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  try {
    const proto = String(req.headers["x-forwarded-proto"] || "https").split(",")[0];
    const host = req.headers.host || "localhost";
    const incoming = new URL(req.url || "/", proto + "://" + host);
    const query = req.query || {};
    const routeValue = query.route !== undefined ? query.route : incoming.searchParams.get("route");
    const route = (Array.isArray(routeValue) ? routeValue.join("/") : String(routeValue || ""))
      .replace(/^\/+|\/+$/g, "");

    // Only route known, path-like identifiers through to the application router.
    if (!route || !/^[A-Za-z0-9/_-]+$/.test(route)) {
      res.statusCode = 404;
      res.setHeader("content-type", "application/json; charset=utf-8");
      res.end(JSON.stringify({ error: "Not found." }));
      return;
    }

    const target = new URL("/api/" + route, proto + "://" + host);
    Object.keys(query).forEach((key) => {
      if (key === "route" || query[key] == null) return;
      const values = Array.isArray(query[key]) ? query[key] : [query[key]];
      values.forEach((value) => target.searchParams.append(key, String(value)));
    });
    incoming.searchParams.forEach((value, key) => {
      if (key !== "route" && !Object.prototype.hasOwnProperty.call(query, key)) {
        target.searchParams.append(key, value);
      }
    });

    const headers = new Headers();
    for (const key of Object.keys(req.headers)) {
      const value = req.headers[key];
      if (value != null) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
    }

    let raw;
    if (req.method !== "GET" && req.method !== "HEAD") {
      const body = req.body;
      if (body !== undefined && body !== null) {
        raw = typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body);
      } else {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        raw = Buffer.concat(chunks);
      }
    }

    const request = new Request(target, {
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
  } catch (error) {
    console.error("API router error:", error);
    res.statusCode = 500;
    res.setHeader("content-type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "The API router encountered a server error. Please try again." }));
  }
}
