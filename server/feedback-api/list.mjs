// Show stored bug reports:
//   docker exec public_feedback_api node --experimental-sqlite /app/list.mjs            -> new reports
//   docker exec public_feedback_api node --experimental-sqlite /app/list.mjs all        -> all reports
//   docker exec public_feedback_api node --experimental-sqlite /app/list.mjs done 12    -> mark #12 as done
//   ... list.mjs code 12       -> translated Python code and warnings of a translation report
//   ... list.mjs project 12    -> its structograms as .stgp (redirect into a file and open it in the app)
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(process.env.DB_PATH || "/data/feedback.db");
const [cmd = "new", arg] = process.argv.slice(2);

if (cmd === "done" || cmd === "new-again") {
  const id = Number(arg);
  if (!Number.isInteger(id)) {
    console.error("Usage: list.mjs done <id>");
    process.exit(1);
  }
  const status = cmd === "done" ? "done" : "new";
  const r = db.prepare("UPDATE reports SET status = ? WHERE id = ?").run(status, id);
  console.log(r.changes ? `#${id} -> ${status}` : `#${id} not found`);
  process.exit(0);
}

if (cmd === "code" || cmd === "project") {
  const row = db.prepare("SELECT attachment FROM reports WHERE id = ?").get(Number(arg));
  if (!row?.attachment) {
    console.error(`#${arg}: kein Anhang`);
    process.exit(1);
  }
  const data = JSON.parse(row.attachment);
  if (cmd === "project") {
    console.log(JSON.stringify(data.project, null, 2));
  } else {
    console.log(data.python);
    console.log("-".repeat(72));
    console.log(`Optionen: ${JSON.stringify(data.options)}`);
    for (const w of data.warnings ?? []) console.log(`Warnung (${w.kind}, ${w.diagram}): ${w.text}`);
  }
  process.exit(0);
}

const rows =
  cmd === "all"
    ? db.prepare("SELECT * FROM reports ORDER BY id DESC LIMIT 200").all()
    : db.prepare("SELECT * FROM reports WHERE status = 'new' ORDER BY id DESC").all();

if (!rows.length) console.log("Keine Berichte.");
for (const r of rows) {
  const d = JSON.parse(r.diagnostics || "{}");
  console.log("=".repeat(72));
  console.log(`#${r.id} [${r.status}] ${r.app}/${r.type} · ${r.created_at}`);
  console.log(`Titel: ${r.title || "-"}`);
  if (r.contact) console.log(`Kontakt: ${r.contact}`);
  console.log(`\nWas ist passiert?\n${r.description}`);
  if (r.steps) console.log(`\nSchritte:\n${r.steps}`);
  if (r.expected) console.log(`\nErwartet:\n${r.expected}`);
  console.log(
    `\nv${d.version ?? "?"} · ${d.platform ?? "?"} · ${d.language ?? "?"} · Exam ${d.examMode ? "on" : "off"} · ${d.screen ?? "?"}`
  );
  if (d.userAgent) console.log(d.userAgent);
  if (r.attachment) console.log(`Anhang: ${Math.ceil(r.attachment.length / 1024)} KB -> list.mjs code ${r.id} | list.mjs project ${r.id}`);
}
