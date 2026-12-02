// Best-Tools Feedback / Bug-Report API
// Stores bug reports from strukto / erm / sql in a local SQLite DB.
// Runs Docker-internal only (public_network) behind Nginx (public_web).
import http from "node:http";
import { DatabaseSync } from "node:sqlite";

const PORT = Number(process.env.PORT) || 3101;
const DB_PATH = process.env.DB_PATH || "/data/feedback.db";
const MAX_BODY_BYTES = 256 * 1024;
// "translation" reports carry the structogram and the generated Python code.
const MAX_ATTACHMENT_CHARS = 200_000;
const MAX_ATTACHMENT_TOTAL = 500 * 1024 * 1024;
const MAX_REPORTS = 50000;
const ALLOWED_APPS = new Set(["strukto", "erm", "sql"]);
const ALLOWED_TYPES = new Set(["bug", "idea", "other", "translation"]);
// Reports are deleted automatically after this period (privacy policy: max. 12 months).
const RETENTION_MS = 365 * 24 * 60 * 60 * 1000;

const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    app TEXT NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    steps TEXT NOT NULL,
    expected TEXT NOT NULL,
    contact TEXT NOT NULL,
    diagnostics TEXT NOT NULL,
    ip_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_reports_created ON reports(created_at);
  CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
`);

// Databases created before translation reports lack the column.
if (!db.prepare("PRAGMA table_info(reports)").all().some((c) => c.name === "attachment")) {
  db.exec("ALTER TABLE reports ADD COLUMN attachment TEXT NOT NULL DEFAULT ''");
}

const stmtInsert = db.prepare(
  `INSERT INTO reports (app, type, title, description, steps, expected, contact, diagnostics, ip_hash, created_at, attachment)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
);
const stmtAttachmentTotal = db.prepare("SELECT COALESCE(SUM(LENGTH(attachment)), 0) AS total FROM reports");
const stmtCount = db.prepare("SELECT COUNT(*) AS cnt FROM reports");
const stmtDeleteOldest = db.prepare(
  "DELETE FROM reports WHERE id IN (SELECT id FROM reports ORDER BY id ASC LIMIT ?)"
);
const stmtDeleteExpired = db.prepare("DELETE FROM reports WHERE created_at < ?");

function deleteExpired() {
  try {
    const r = stmtDeleteExpired.run(new Date(Date.now() - RETENTION_MS).toISOString());
    if (r.changes) console.log(`retention: deleted ${r.changes} report(s) older than 12 months`);
  } catch (err) {
    console.error("retention cleanup failed", err);
  }
}
deleteExpired();
setInterval(deleteExpired, 6 * 60 * 60 * 1000).unref();

const ipBuckets = new Map();
const globalBucket = { count: 0, resetAt: 0 };

function checkRateLimit(ip) {
  const now = Date.now();
  if (globalBucket.resetAt <= now) {
    globalBucket.count = 0;
    globalBucket.resetAt = now + 24 * 60 * 60 * 1000;
  }
  if (globalBucket.count >= 300) return false;

  const entry = ipBuckets.get(ip);
  if (!entry || entry.resetAt <= now) {
    ipBuckets.set(ip, { count: 1, resetAt: now + 60 * 60 * 1000 });
  } else {
    if (entry.count >= 5) return false;
    entry.count += 1;
  }
  globalBucket.count += 1;
  return true;
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of ipBuckets) {
    if (entry.resetAt <= now) ipBuckets.delete(ip);
  }
}, 10 * 60 * 1000).unref();

function getClientIp(req) {
  const fwd = req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) return fwd.split(",")[0].trim();
  return req.socket.remoteAddress || "unknown";
}

function getCorsOrigin(origin) {
  if (!origin) return "";
  if (
    origin === "https://strukto.best-tools.app" ||
    origin === "https://erm.best-tools.app" ||
    origin === "https://sql.best-tools.app" ||
    origin === "tauri://localhost" ||
    origin === "http://tauri.localhost" ||
    origin.startsWith("http://localhost:") ||
    origin.startsWith("http://127.0.0.1:")
  ) {
    return origin;
  }
  return "";
}

function corsHeaders(req) {
  const origin = getCorsOrigin(req.headers.origin);
  return origin
    ? {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        Vary: "Origin",
      }
    : {};
}

function sendJson(req, res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store",
    ...corsHeaders(req),
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Payload too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", () => reject(Object.assign(new Error("Read error"), { status: 400 })));
  });
}

/** Returns trimmed string, "" for missing, or null if invalid / too long. */
function str(value, max) {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  // Strip control chars except newline / tab.
  const clean = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return clean.length > max ? null : clean;
}

function sanitizeDiagnostics(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out = {};
  for (const key of ["version", "platform", "userAgent", "language", "screen"]) {
    const v = str(value[key], 400);
    if (v) out[key] = v;
  }
  if (typeof value.examMode === "boolean") out.examMode = value.examMode;
  return out;
}

const server = http.createServer(async (req, res) => {
  const path = new URL(req.url || "/", "http://localhost").pathname.replace(/\/+$/, "");

  if (req.method === "OPTIONS") {
    res.writeHead(204, { ...corsHeaders(req), "Access-Control-Max-Age": "86400" });
    res.end();
    return;
  }

  if (req.method === "GET" && (path === "/health" || path === "/api/feedback/health")) {
    sendJson(req, res, 200, { ok: true });
    return;
  }

  if (req.method === "POST" && path === "/api/feedback") {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(req, res, err.status || 400, { error: err.message });
      return;
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      sendJson(req, res, 400, { error: "Invalid payload" });
      return;
    }

    // Honeypot: real users never fill the hidden "website" field. Pretend success.
    if (typeof body.website === "string" && body.website.trim()) {
      sendJson(req, res, 201, { ok: true, id: 0 });
      return;
    }

    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      sendJson(req, res, 429, { error: "Too many reports. Try again later." });
      return;
    }

    const app = ALLOWED_APPS.has(body.app) ? body.app : null;
    const type = ALLOWED_TYPES.has(body.type) ? body.type : body.type === undefined ? "bug" : null;
    const title = str(body.title, 200);
    const description = str(body.description, 5000);
    const steps = str(body.steps, 5000);
    const expected = str(body.expected, 3000);
    const contact = str(body.contact, 200);
    // Only translation reports may carry an attachment, and they must.
    const attachment = type === "translation" ? str(body.attachment, MAX_ATTACHMENT_CHARS) : "";

    if (
      attachment === null ||
      (type === "translation" && !attachment) ||
      !app ||
      !type ||
      title === null ||
      description === null ||
      steps === null ||
      expected === null ||
      contact === null ||
      description.length < 3
    ) {
      sendJson(req, res, 400, { error: "Invalid report" });
      return;
    }

    if (attachment && stmtAttachmentTotal.get().total + attachment.length > MAX_ATTACHMENT_TOTAL) {
      sendJson(req, res, 507, { error: "Attachment storage is full" });
      return;
    }

    try {
      const { cnt } = stmtCount.get();
      if (cnt >= MAX_REPORTS) stmtDeleteOldest.run(cnt - MAX_REPORTS + 100);

      const result = stmtInsert.run(
        app,
        type,
        title,
        description,
        steps,
        expected,
        contact,
        JSON.stringify(sanitizeDiagnostics(body.diagnostics)),
        "", // ip_hash: intentionally not stored (privacy)
        new Date().toISOString(),
        attachment
      );
      console.log(`report #${result.lastInsertRowid} (${app}/${type}): ${title.slice(0, 80)}`);
      sendJson(req, res, 201, { ok: true, id: Number(result.lastInsertRowid) });
    } catch (err) {
      console.error("insert failed", err);
      sendJson(req, res, 500, { error: "Could not store report" });
    }
    return;
  }

  sendJson(req, res, 404, { error: "Not found" });
});

// 0.0.0.0 here is inside the container only: no host port is published (see compose).
server.listen(PORT, process.env.HOST || "0.0.0.0", () => {
  console.log(`feedback-api listening on :${PORT}`);
});
