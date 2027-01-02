// Server logic for the website (runs as a Vercel Function).
//
// Public:  GET  /api/library            lessons for the website
// Teacher: POST /api/admin/login        (password login, signed cookie)
//          /api/admin/...               topics, videos, notes, settings
//          POST /api/admin/blob         gives the browser permission to upload ONE file straight to Vercel Blob
//
// Settings it reads (see README):
//   BLOB_READ_WRITE_TOKEN                      (added by Vercel when you create the Blob store)
//   KV_REST_API_URL + KV_REST_API_TOKEN        (added by the Upstash Redis store; UPSTASH_REDIS_REST_* also works)
//   ADMIN_PASSWORD, SESSION_SECRET, ADMIN_USER (optional, default "sir")

import { createHmac, timingSafeEqual, createHash } from "node:crypto";

const SESSION_DAYS = 7;
const DB_KEY = "devkatte:library";
const KEY_RE = /^(video|thumb|notes|photo)\/[a-z0-9-]{36}\.[a-z0-9]{1,5}$/;
const CLASSES = ["11th", "12th"];
const LANGS = ["", "English", "Hindi", "Marathi"];
const TYPES = ["Theory", "Experiment"];
const MB = 1024 * 1024;

const IMG = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const KINDS = {
  video: { exts: { mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", mov: "video/quicktime" }, max: 5 * 1024 * MB, hint: "Videos must be MP4, WebM or MOV. MKV and AVI do not play in browsers, so convert them to MP4 first." },
  thumb: { exts: IMG, max: 8 * MB, hint: "Pictures must be JPG, PNG or WebP." },
  photo: { exts: IMG, max: 8 * MB, hint: "Pictures must be JPG, PNG or WebP." },
  notes: { exts: Object.assign({ pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" }, { jpg: IMG.jpg, jpeg: IMG.jpeg, png: IMG.png }), max: 90 * MB, hint: "Notes must be PDF, Word, PowerPoint or a picture." },
};

const DEFAULTS = {
  name: "Devkatte Pandurang Vitthalrao",
  cred: "M.Sc. (Chemistry), B.Ed.",
  about: "Devkatte Pandurang Vitthalrao teaches Chemistry to 11th and 12th standard students. He holds an M.Sc. in Chemistry and a B.Ed.\n\nLessons are organised topic by topic, with each topic presented as a playlist to watch in order. Theory lessons and experiments are clearly marked separately, and experiments are demonstrated on the laboratory bench wherever seeing the process makes a concept easier to understand.\n\nTeaching is available in English, Hindi and Marathi.",
  phone1: "9860100359",
  phone2: "8805094018",
  channelUrl: "https://www.youtube.com/@pandurangdevkatte1439",
  photo: "",
};

/* ---------- small helpers ---------- */
function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }, headers || {}),
  });
}
const bad = (msg, status) => json({ error: msg }, status || 400);
const now = () => new Date().toISOString();
const text = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
const int = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d || 0; };
function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const two = (n) => (n < 10 ? "0" + n : String(n));
  return h ? h + ":" + two(m) + ":" + two(s) : m + ":" + two(s);
}

/* ---------- database: Upstash Redis over its web (REST) address ---------- */
function redisConf(env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}
async function redis(env, cmd) {
  const c = redisConf(env);
  const r = await fetch(c.url, { method: "POST", headers: { authorization: "Bearer " + c.token, "content-type": "application/json" }, body: JSON.stringify(cmd) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error("redis: " + (j.error || r.status));
  return j.result;
}
const emptyDb = () => ({ nextId: 1, topics: [], videos: [], notes: [], settings: {} });
async function loadDb(env) {
  const raw = await redis(env, ["GET", DB_KEY]);
  if (!raw) return emptyDb();
  const d = JSON.parse(raw);
  return Object.assign(emptyDb(), d);
}
const saveDb = (env, db) => redis(env, ["SET", DB_KEY, JSON.stringify(db)]);
const newId = (db) => db.nextId++;

/* ---------- files in Vercel Blob ---------- */
function storeId(env) {
  const m = /^vercel_blob_rw_([A-Za-z0-9]+)_/.exec(env.BLOB_READ_WRITE_TOKEN || "");
  return m ? m[1].toLowerCase() : "";
}
// A file address is accepted only if it points into OUR Blob store and has the expected name shape.
function validUrl(env, u, prefix) {
  if (typeof u !== "string" || u.length > 400) return false;
  let p;
  try { p = new URL(u); } catch (e) { return false; }
  if (p.protocol !== "https:") return false;
  const host = p.hostname.toLowerCase();
  const id = storeId(env);
  if (id ? host !== id + ".public.blob.vercel-storage.com" : !host.endsWith(".public.blob.vercel-storage.com")) return false;
  const key = decodeURIComponent(p.pathname.replace(/^\//, ""));
  return KEY_RE.test(key) && (!prefix || key.startsWith(prefix + "/"));
}
async function removeFiles(env, deps, urls) {
  const list = urls.filter((u) => validUrl(env, u));
  if (!list.length) return;
  // Clean-up must never make the teacher wait for long, so give it at most 10 seconds.
  try { await Promise.race([deps.del(list, { token: env.BLOB_READ_WRITE_TOKEN }), new Promise((ok) => setTimeout(ok, 10000))]); } catch (e) { /* a file that is already gone is fine */ }
}

/* ---------- login session (signed cookie) ---------- */
const hmac = (secret, msg) => createHmac("sha256", secret).update(msg).digest("base64url");
function safeEqual(a, b) {
  const x = createHash("sha256").update(String(a)).digest(), y = createHash("sha256").update(String(b)).digest();
  return timingSafeEqual(x, y);
}
function makeToken(env) {
  const exp = String(Date.now() + SESSION_DAYS * 86400000);
  return exp + "." + hmac(env.SESSION_SECRET, "sid:" + exp);
}
function checkToken(env, token) {
  if (!token) return false;
  const i = token.indexOf(".");
  if (i < 1) return false;
  const exp = token.slice(0, i), sig = token.slice(i + 1);
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(sig, hmac(env.SESSION_SECRET, "sid:" + exp));
}
function getCookie(req, name) {
  const m = (req.headers.get("cookie") || "").match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? m[1] : "";
}
const cookie = (value, maxAge) => "sid=" + value + "; Path=/; Max-Age=" + maxAge + "; HttpOnly; Secure; SameSite=Strict";
function clientIp(req) {
  return (req.headers.get("x-real-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0] || "unknown").trim();
}

async function login(req, env) {
  const akey = "devkatte:attempts:" + clientIp(req);
  const n = int(await redis(env, ["GET", akey]));
  if (n >= 8) return bad("Too many wrong tries. Please wait 15 minutes and try again.", 429);
  const b = await req.json().catch(() => ({}));
  const okUser = safeEqual(text(b.user, 60).toLowerCase(), String(env.ADMIN_USER || "sir").toLowerCase());
  const okPass = safeEqual(String(b.password || ""), String(env.ADMIN_PASSWORD));
  if (!(okUser && okPass)) {
    const c = await redis(env, ["INCR", akey]);
    if (c === 1) await redis(env, ["EXPIRE", akey, 900]);
    return bad("Wrong username or password.", 401);
  }
  await redis(env, ["DEL", akey]);
  return json({ ok: true }, 200, { "set-cookie": cookie(makeToken(env), SESSION_DAYS * 86400) });
}

/* ---------- reading the library ---------- */
function readSettings(db) {
  const saved = db.settings || {};
  const s = Object.assign({}, DEFAULTS);
  Object.keys(DEFAULTS).forEach((k) => { if (typeof saved[k] === "string") s[k] = saved[k]; });
  // Upgrade the original profile defaults for sites that saved settings before these details were added.
  if (s.cred === "M.Sc. (Chem) B.Ed.") s.cred = DEFAULTS.cred;
  if (s.about === "Devkatte Pandurang Vitthalrao is a chemistry teacher who explains the 11th and 12th Chemistry syllabus topic by topic, with experiments shown wherever a concept is easier to see than to read.\n\nLessons are taught in English, Hindi and Marathi, so students can learn in the language they are most comfortable with.") s.about = DEFAULTS.about;
  // A missing flag means the old blank channel field was never configured; after this update,
  // the dashboard can still intentionally hide the channel by saving an empty value.
  if (saved.channelUrlConfigured !== true && !s.channelUrl) s.channelUrl = DEFAULTS.channelUrl;
  return s;
}
const byPos = (a, b) => a.position - b.position || a.id - b.id;
function buildLibrary(db, admin) {
  const vis = (x) => admin || x.published;
  const topics = db.topics.filter(vis).sort((a, b) => (a.cls < b.cls ? -1 : a.cls > b.cls ? 1 : byPos(a, b)));
  const settings = readSettings(db);
  return {
    settings: Object.assign({}, settings, { photoKey: settings.photo }),
    topics: topics.map((t) => ({
      id: t.id, cls: t.cls, title: t.title, about: t.about, published: !!t.published,
      notes: db.notes.filter((n) => n.topic_id === t.id).sort(byPos).map((n) => ({ id: n.id, title: n.title, url: n.file_url, size: n.size })),
      videos: db.videos.filter((v) => v.topic_id === t.id && vis(v)).sort(byPos).map((v) => ({
        id: v.id, title: v.title, description: v.description, lang: v.lang, type: v.type,
        durSec: v.duration, dur: fmtDur(v.duration), size: v.size, date: v.created_at, published: !!v.published,
        src: v.video_url, thumb: v.thumb_url,
      })),
    })),
  };
}
const nextPos = (list) => list.reduce((m, x) => Math.max(m, x.position), 0) + 1;

/* ---------- permission slip for one browser upload ---------- */
async function blobToken(req, env, deps, body) {
  if (!env.BLOB_READ_WRITE_TOKEN) return bad("The file storage is not connected yet. Follow the setup guide, step 'Create the file storage'.", 500);
  if (!body || body.type !== "blob.generate-client-token") return bad("Not allowed.", 403);
  try {
    const out = await deps.handleUpload({
      token: env.BLOB_READ_WRITE_TOKEN,
      request: req,
      body,
      onBeforeGenerateToken: async (pathname) => {
        const m = KEY_RE.exec(pathname);
        if (!m) throw new Error("Bad file name.");
        const kind = KINDS[m[1]], ext = pathname.split(".").pop();
        if (!kind || !kind.exts[ext]) throw new Error(kind ? kind.hint : "Unknown upload type.");
        return { allowedContentTypes: [kind.exts[ext]], maximumSizeInBytes: kind.max, addRandomSuffix: false, allowOverwrite: false, validUntil: Date.now() + 6 * 3600 * 1000 };
      },
    });
    return json(out);
  } catch (e) {
    return bad(String(e && e.message || "Upload not allowed.").slice(0, 200), 400);
  }
}

/* ---------- teacher actions ---------- */
async function admin(req, env, deps, parts) {
  const [, res, id] = parts;
  const method = req.method;
  const body = method === "GET" || method === "DELETE" ? {} : await req.json().catch(() => ({}));

  if (res === "me") return json({ ok: true });
  if (res === "blob" && method === "POST") return blobToken(req, env, deps, body);

  const db = await loadDb(env);
  if (res === "library" && method === "GET") return json(buildLibrary(db, true));

  // Removes a file that was uploaded but never attached to a lesson (for example after a failed upload).
  if (res === "discard" && method === "POST") {
    const u = body.url;
    const used = db.videos.some((v) => v.video_url === u || v.thumb_url === u) || db.notes.some((n) => n.file_url === u) || db.settings.photo === u;
    if (!used) await removeFiles(env, deps, [u]);
    return json({ ok: true });
  }

  if (res === "topics") {
    if (method === "POST" && !id) {
      const cls = CLASSES.includes(body.cls) ? body.cls : "11th", title = text(body.title, 120);
      if (!title) return bad("Please type a topic name.");
      const t = { id: newId(db), cls, title, about: text(body.about, 600), position: nextPos(db.topics.filter((x) => x.cls === cls)), published: 1, created_at: now() };
      db.topics.push(t); await saveDb(env, db);
      return json({ ok: true, id: t.id });
    }
    if (method === "POST" && id === "order") {
      (body.ids || []).map((x) => int(x)).forEach((x, i) => { const t = db.topics.find((y) => y.id === x); if (t) t.position = i + 1; });
      await saveDb(env, db);
      return json({ ok: true });
    }
    const tid = int(id), t = db.topics.find((y) => y.id === tid);
    if (method === "PUT" && tid) {
      const title = text(body.title, 120);
      if (!title) return bad("Please type a topic name.");
      if (!t) return bad("Topic not found.", 404);
      t.cls = CLASSES.includes(body.cls) ? body.cls : "11th"; t.title = title; t.about = text(body.about, 600); t.published = body.published === false ? 0 : 1;
      await saveDb(env, db);
      return json({ ok: true });
    }
    if (method === "DELETE" && tid) {
      const vs = db.videos.filter((v) => v.topic_id === tid), ns = db.notes.filter((n) => n.topic_id === tid);
      await removeFiles(env, deps, vs.flatMap((v) => [v.video_url, v.thumb_url]).concat(ns.map((n) => n.file_url)));
      db.videos = db.videos.filter((v) => v.topic_id !== tid); db.notes = db.notes.filter((n) => n.topic_id !== tid); db.topics = db.topics.filter((x) => x.id !== tid);
      await saveDb(env, db);
      return json({ ok: true });
    }
  }

  if (res === "videos") {
    if (method === "POST" && !id) {
      const topicId = int(body.topicId), title = text(body.title, 160);
      if (!topicId || !title) return bad("Please choose a topic and type a title.");
      if (!db.topics.some((t) => t.id === topicId)) return bad("Topic not found.", 404);
      if (!validUrl(env, body.videoKey, "video")) return bad("The video file is missing.");
      const v = {
        id: newId(db), topic_id: topicId, title, description: text(body.description, 2000), lang: LANGS.includes(body.lang) ? body.lang : "",
        type: TYPES.includes(body.type) ? body.type : "Theory", duration: Math.max(0, int(body.duration)), position: nextPos(db.videos.filter((x) => x.topic_id === topicId)),
        video_url: body.videoKey, thumb_url: validUrl(env, body.thumbKey, "thumb") ? body.thumbKey : "", size: Math.max(0, int(body.size)), published: 1, created_at: now(),
      };
      db.videos.push(v); await saveDb(env, db);
      return json({ ok: true, id: v.id });
    }
    if (method === "POST" && id === "order") {
      const topicId = int(body.topicId);
      (body.ids || []).map((x) => int(x)).forEach((x, i) => { const v = db.videos.find((y) => y.id === x && y.topic_id === topicId); if (v) v.position = i + 1; });
      await saveDb(env, db);
      return json({ ok: true });
    }
    const vid = int(id), v = db.videos.find((y) => y.id === vid);
    if (method === "PUT" && vid) {
      const title = text(body.title, 160);
      if (!title) return bad("Please type a title.");
      if (!v) return bad("Video not found.", 404);
      if (body.thumbKey !== undefined) {
        const nt = validUrl(env, body.thumbKey, "thumb") ? body.thumbKey : "";
        if (nt && nt !== v.thumb_url) { await removeFiles(env, deps, [v.thumb_url]); v.thumb_url = nt; }
      }
      v.title = title; v.description = text(body.description, 2000); v.lang = LANGS.includes(body.lang) ? body.lang : ""; v.type = TYPES.includes(body.type) ? body.type : "Theory"; v.published = body.published === false ? 0 : 1;
      await saveDb(env, db);
      return json({ ok: true });
    }
    if (method === "DELETE" && vid) {
      if (v) await removeFiles(env, deps, [v.video_url, v.thumb_url]);
      db.videos = db.videos.filter((x) => x.id !== vid);
      await saveDb(env, db);
      return json({ ok: true });
    }
  }

  if (res === "notes") {
    if (method === "POST" && !id) {
      const topicId = int(body.topicId), title = text(body.title, 160);
      if (!topicId || !title) return bad("Please choose a topic and type a title.");
      if (!db.topics.some((t) => t.id === topicId)) return bad("Topic not found.", 404);
      if (!validUrl(env, body.fileKey, "notes")) return bad("The file is missing.");
      db.notes.push({ id: newId(db), topic_id: topicId, title, file_url: body.fileKey, size: Math.max(0, int(body.size)), position: nextPos(db.notes.filter((x) => x.topic_id === topicId)), created_at: now() });
      await saveDb(env, db);
      return json({ ok: true });
    }
    const nid = int(id);
    if (method === "DELETE" && nid) {
      const n = db.notes.find((y) => y.id === nid);
      if (n) await removeFiles(env, deps, [n.file_url]);
      db.notes = db.notes.filter((x) => x.id !== nid);
      await saveDb(env, db);
      return json({ ok: true });
    }
  }

  if (res === "settings" && method === "PUT") {
    const cur = readSettings(db);
    const next = {
      name: text(body.name, 120) || DEFAULTS.name,
      cred: text(body.cred, 120),
      about: text(body.about, 3000),
      phone1: text(body.phone1, 20).replace(/[^0-9+ ]/g, ""),
      phone2: text(body.phone2, 20).replace(/[^0-9+ ]/g, ""),
      channelUrl: /^https:\/\//i.test(text(body.channelUrl, 300)) ? text(body.channelUrl, 300) : "",
      channelUrlConfigured: true,
      photo: cur.photo,
    };
    if (body.photo !== undefined) {
      const np = validUrl(env, body.photo, "photo") ? body.photo : "";
      if (np !== cur.photo) { await removeFiles(env, deps, [cur.photo]); next.photo = np; }
    }
    db.settings = next;
    await saveDb(env, db);
    return json({ ok: true });
  }

  return bad("Not found.", 404);
}

/* ---------- entry point ---------- */
export async function handle(req, env, deps) {
  if (!redisConf(env)) return bad("The database is not connected yet. Follow the setup guide, step 'Create the database'.", 500);
  try {
    const url = new URL(req.url);
    const parts = url.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);

    if (parts[0] === "library" && req.method === "GET") return json(buildLibrary(await loadDb(env), false), 200, { "x-robots-tag": "noindex" });

    if (parts[0] === "admin") {
      if (!env.ADMIN_PASSWORD || String(env.ADMIN_PASSWORD).length < 8 || !env.SESSION_SECRET || String(env.SESSION_SECRET).length < 16)
        return bad("Login is not set up yet. Add ADMIN_PASSWORD (8+ characters) and SESSION_SECRET (16+ characters) in Vercel, as in the setup guide.", 500);
      if (parts[1] === "login" && req.method === "POST") {
        if (req.headers.get("x-requested-with") !== "admin") return bad("Not allowed.", 403);
        return await login(req, env);
      }
      if (parts[1] === "logout" && req.method === "POST") return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });
      if (!checkToken(env, getCookie(req, "sid"))) return bad("Please log in.", 401);
      if (req.method !== "GET" && req.headers.get("x-requested-with") !== "admin") return bad("Not allowed.", 403);
      return await admin(req, env, deps, parts);
    }
    return bad("Not found.", 404);
  } catch (e) {
    console.error(e);
    return bad("Something went wrong on the server. Please try again.", 500);
  }
}

