// fal.mjs: pick an image model on fal.ai and run it. Node 18 or later, no installs.
//
//   node fal.mjs models [--all] [--q text] [--category text-to-image]
//       fal's live model list, newest first, and the three it recommends for logo sheets.
//       Public: no key needed.
//   node fal.mjs schema <endpoint>
//       the model's exact inputs (names, types, defaults, allowed values), from fal's public spec.
//   node fal.mjs price <endpoint>
//       what fal bills per unit, when it publishes it (needs FAL_KEY).
//   node fal.mjs run <endpoint> --prompt-file p.txt --out dir/ [--set key=value ...] [--image a.png ...]
//       queues one request, waits, downloads every image into dir/, and appends a line to
//       dir/../ledger.md (time, model, inputs, files, request id). Needs FAL_KEY.
//       --set takes JSON values when they parse (num_images=2, image_size={"width":2048,"height":2048}).
//       --image passes a local file as a data URI under image_url (one) or image_urls (several;
//       override the key with --image-key).
//
// The key comes only from the FAL_KEY environment variable and is never printed or written.
// Nothing here decides to spend: run only after the user said yes to the stated cost.
import { readFileSync, writeFileSync, mkdirSync, appendFileSync, existsSync } from "node:fs";
import { dirname, join, extname, basename, resolve } from "node:path";

const API = "https://api.fal.ai/v1";
const args = process.argv.slice(2);
const cmd = args[0];
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const flags = (name) => args.flatMap((a, i) => (a === name ? [args[i + 1]] : []));
const has = (name) => args.includes(name);
const key = () => {
  const k = process.env.FAL_KEY;
  if (!k) { console.error("FAL_KEY is not set. Create a key at https://fal.ai/dashboard/keys and export FAL_KEY in this shell."); process.exit(2); }
  return k;
};
const getJSON = async (url, auth) => {
  const res = await fetch(url, { headers: auth ? { Authorization: `Key ${key()}` } : {} });
  if (!res.ok) throw new Error(`${res.status} from ${url.split("?")[0]}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
};

// What makes a model good for logo sheets: it spells (numbers and the wordmark), it draws flat
// vector-like art, and the license allows commercial use. Recency breaks ties: models move fast.
const SKIP = /lora|rgbd|depth|long-image|upscal|inpaint|outpaint|try-?on|face|avatar|video|3d/i;
function score(m) {
  const md = m.metadata || {};
  const text = `${m.endpoint_id} ${md.display_name} ${(md.tags || []).join(" ")} ${md.description || ""}`.toLowerCase();
  const why = [];
  let s = 0;
  if (/typograph|text render|text-render|lettering/.test(text)) { s += 3; why.push("renders text"); }
  if (/\bsvg\b|vector|logo/.test(text)) { s += 3; why.push("vector or logo work"); }
  if (/transparent/.test(text)) { s += 2; why.push("transparent backgrounds"); }
  if (/graphic design|illustration|flat|stylized/.test(text)) { s += 1; why.push("graphic styles"); }
  const days = (Date.now() - Date.parse(md.date || 0)) / 864e5;
  if (days < 60) { s += 2; why.push("released in the last two months"); } else if (days < 180) s += 1;
  if (/\bfast\b|turbo|flash|highspeed|schnell/.test(text)) s -= 1; // drafts, not the sheet you judge
  return { s, why };
}

async function models() {
  const category = flag("--category") || "text-to-image";
  const q = flag("--q");
  let cursor = null, all = [];
  for (let i = 0; i < 20; i++) {
    const u = `${API}/models?category=${encodeURIComponent(category)}&limit=100${q ? `&q=${encodeURIComponent(q)}` : ""}${cursor ? `&cursor=${cursor}` : ""}`;
    const d = await getJSON(u);
    all.push(...d.models);
    if (!d.has_more) break;
    cursor = d.next_cursor;
  }
  const active = all.filter((m) => m.metadata?.status === "active")
    .sort((a, b) => String(b.metadata.date).localeCompare(String(a.metadata.date)));
  // A model with no license on record is listed below but never recommended.
  const usable = active.filter((m) => !SKIP.test(m.endpoint_id) && m.metadata.license_type === "commercial");
  const ranked = usable.map((m) => ({ m, ...score(m) })).sort((a, b) => b.s - a.s || String(b.m.metadata.date).localeCompare(String(a.m.metadata.date)));
  // One pick per provider, so the three are three real choices (not one model's fast/pro/edit).
  const fam = (id) => id.replace(/^fal-ai\//, "").split("/")[0];
  const picks = [];
  for (const r of ranked) if (!picks.some((p) => fam(p.m.endpoint_id) === fam(r.m.endpoint_id))) { picks.push(r); if (picks.length === 3) break; }
  console.log(`${active.length} active ${category} models on fal${q ? ` matching "${q}"` : ""} (${usable.length} with a commercial license${category === "text-to-image" ? " and fit for logos" : ""}).\n`);
  if (category !== "text-to-image") {
    // Vectorizers and other image-to-image tools: no sheet recommendation, just the commercial matches.
    console.log("Commercial matches, newest first (check each one's page: some only remove backgrounds):");
    for (const m of usable.slice(0, 12)) console.log(`  ${String(m.metadata.date).slice(0, 10)}  ${m.endpoint_id}  (${m.metadata.display_name}) · ${(m.metadata.tags || []).slice(0, 4).join(", ")}`);
    return;
  }
  console.log("Recommended for logo sheets right now:");
  for (const p of picks) console.log(`  ${p.m.endpoint_id}  (${p.m.metadata.display_name}, ${String(p.m.metadata.date).slice(0, 10)}): ${p.why.join(", ") || "recent"}`);
  const vec = usable.filter((m) => /\bsvg\b|vector/i.test(`${m.endpoint_id} ${(m.metadata.tags || []).join(" ")}`)).slice(0, 3);
  if (vec.length) {
    console.log("\nWrites SVG directly (cleaner to keep, usually weaker ideas; good for round 2 or a single mark):");
    for (const m of vec) console.log(`  ${m.endpoint_id}  (${m.metadata.display_name}, ${String(m.metadata.date).slice(0, 10)})`);
  }
  console.log(`\n${has("--all") ? "Every model" : "Newest 25"} (date · endpoint · tags · license):`);
  for (const m of (has("--all") ? active : active.slice(0, 25)))
    console.log(`  ${String(m.metadata.date).slice(0, 10)}  ${m.endpoint_id}  · ${(m.metadata.tags || []).slice(0, 5).join(", ")} · ${m.metadata.license_type || "?"}`);
  if (!has("--all")) console.log("\n(--all for the full list; --q <text> to search, e.g. --q vector)");
}

async function schema(endpoint) {
  const spec = await getJSON(`https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=${encodeURIComponent(endpoint)}`);
  const schemas = spec.components?.schemas || {};
  const input = Object.entries(schemas).find(([k]) => /Input$/.test(k));
  if (!input) { console.log(JSON.stringify(schemas, null, 2).slice(0, 4000)); return; }
  const [name, s] = input;
  const resolveRef = (p) => (p.$ref ? schemas[p.$ref.split("/").pop()] : p);
  console.log(`${endpoint} inputs (${name}); required: ${(s.required || []).join(", ") || "none"}\n`);
  for (const [k, p0] of Object.entries(s.properties || {})) {
    const p = resolveRef(p0.allOf ? p0.allOf[0] : p0.anyOf ? p0.anyOf.find((x) => x.type !== "null") || p0.anyOf[0] : p0);
    const enumv = p.enum || p0.enum;
    const bits = [p.type || p0.type || (p.properties ? "object" : "")];
    if (enumv) bits.push(`one of ${enumv.join(" | ")}`);
    if (p0.default !== undefined) bits.push(`default ${JSON.stringify(p0.default)}`);
    if (p0.minimum !== undefined || p0.maximum !== undefined) bits.push(`${p0.minimum ?? ""}..${p0.maximum ?? ""}`);
    console.log(`  ${k}: ${bits.filter(Boolean).join(", ")}${p0.description ? `\n      ${p0.description.replace(/\s+/g, " ").slice(0, 180)}` : ""}`);
  }
  console.log(`\nModel page (pricing in words, examples): https://fal.ai/models/${endpoint}`);
}

async function price(endpoint) {
  const d = await getJSON(`${API}/models/pricing?endpoint_id=${encodeURIComponent(endpoint)}`, true);
  const p = d.prices?.[0];
  if (!p) { console.log(`no published price for ${endpoint}; read https://fal.ai/models/${endpoint}`); return; }
  if (p.unit === "images" || p.unit === "image") console.log(`${endpoint}: $${p.unit_price} per image (exact).`);
  else console.log(`${endpoint}: billed as "${p.unit_price} USD per ${String(p.unit).replace(/s$/, "")}", which is not a per-image price. Token- or compute-billed models cost more for bigger images, higher quality and every reference image. Read the page's pricing for a per-size estimate and state a range: https://fal.ai/models/${endpoint}`);
}

const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };
const dataUri = (f) => `data:${MIME[extname(f).toLowerCase()] || "application/octet-stream"};base64,${readFileSync(f).toString("base64")}`;

async function run(endpoint) {
  const out = flag("--out");
  const promptFile = flag("--prompt-file");
  if (!out || (!promptFile && !flag("--prompt") && !flags("--image").length)) {
    console.error("usage: node fal.mjs run <endpoint> --prompt-file p.txt --out dir/ [--set key=value ...] [--image file ...]"); process.exit(1);
  }
  const body = {};
  if (promptFile) body.prompt = readFileSync(promptFile, "utf8").trim();
  else if (flag("--prompt")) body.prompt = flag("--prompt");
  for (const kv of flags("--set")) {
    const i = kv.indexOf("="); const k = kv.slice(0, i), v = kv.slice(i + 1);
    try { body[k] = JSON.parse(v); } catch { body[k] = v; }
  }
  const imgs = flags("--image");
  if (imgs.length) body[flag("--image-key") || (imgs.length === 1 ? "image_url" : "image_urls")] = imgs.length === 1 ? dataUri(imgs[0]) : imgs.map(dataUri);
  const headers = { Authorization: `Key ${key()}`, "Content-Type": "application/json" };
  const started = Date.now();
  const sub = await fetch(`https://queue.fal.run/${endpoint}`, { method: "POST", headers, body: JSON.stringify(body) });
  if (!sub.ok) throw new Error(`${sub.status} submitting: ${(await sub.text()).slice(0, 300)}`);
  const { request_id, status_url, response_url } = await sub.json();
  process.stdout.write(`queued ${request_id} `);
  // Written now, so a request that times out or fails is on record too; updated when the files land.
  mkdirSync(dirname(resolve(out)), { recursive: true });
  const ledger = join(dirname(resolve(out)), "ledger.md");
  if (!existsSync(ledger)) writeFileSync(ledger, "# Generation ledger\n\nOne line per request. fal's Usage page has the billed amount.\n\n| When (UTC) | Model | Inputs | Files | Seconds | Request |\n|---|---|---|---|---|---|\n");
  const inputs = Object.entries(body).filter(([k]) => k !== "prompt" && !/image_url/.test(k)).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(" ");
  const line = (got, secs) => `| ${new Date(started).toISOString().slice(0, 16).replace("T", " ")} | ${endpoint} | ${inputs}${promptFile ? ` prompt=${basename(promptFile)}` : ""}${imgs.length ? ` images=${imgs.length}` : ""} | ${got} | ${secs} | ${request_id} |\n`;
  appendFileSync(ledger, line("no result yet", ""));
  for (;;) {
    await new Promise((r) => setTimeout(r, 2000));
    const st = await (await fetch(status_url, { headers })).json();
    if (st.status === "COMPLETED") break;
    if (st.status && !/IN_QUEUE|IN_PROGRESS/.test(st.status)) throw new Error(`request ${request_id} ended as ${st.status}`);
    process.stdout.write(".");
    if (Date.now() - started > 15 * 60e3) throw new Error(`still running after 15 minutes: ${request_id}`);
  }
  const result = await (await fetch(response_url, { headers })).json();
  if (result.detail) throw new Error(`model error: ${JSON.stringify(result.detail).slice(0, 300)}`);
  mkdirSync(out, { recursive: true });
  const files = [];
  const found = [...(result.images || []), ...(result.image ? [result.image] : []), ...(result.files || [])];
  for (const [i, f] of found.entries()) {
    const res = await fetch(f.url);
    const ext = (f.content_type || "").includes("svg") ? ".svg" : (f.content_type || "").includes("jpeg") ? ".jpg" : (f.content_type || "").includes("webp") ? ".webp" : extname(new URL(f.url).pathname) || ".png";
    const name = `${basename(resolve(out))}-${String(i + 1).padStart(2, "0")}${ext}`;
    writeFileSync(join(out, name), Buffer.from(await res.arrayBuffer()));
    files.push(name);
  }
  const secs = Math.round((Date.now() - started) / 1000);
  console.log(`\ndone in ${secs}s: ${files.map((f) => join(out, f)).join(", ") || "no image files in the response"}`);
  writeFileSync(ledger, readFileSync(ledger, "utf8").replace(line("no result yet", ""), () => line(files.join(", "), secs)));
}

try {
  if (cmd === "models") await models();
  else if (cmd === "schema" && args[1]) await schema(args[1]);
  else if (cmd === "price" && args[1]) await price(args[1]);
  else if (cmd === "run" && args[1]) await run(args[1]);
  else { console.error(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(0, 19).map((l) => l.replace(/^\/\/ ?/, "")).join("\n")); process.exit(1); }
} catch (e) { console.error(String(e.message || e)); process.exit(1); }
