#!/usr/bin/env node
// Token Wrapped: every token Claude Code processed for you, and its API-price value, as a story page.
// Usage: node token-wrapped.mjs [--lang fr|en] [--name Alex] [--out <dir>] [--no-open] [--json]
//
// Why two sources: Claude Code deletes session transcripts after 30 days (cleanupPeriodDays), but
// ~/.claude/stats-cache.json keeps cumulative per-model token totals up to its lastComputedDate.
//
// Those totals (and /stats) are inflated: a response is logged once per content block, each line
// repeating the same usage, and stats-cache adds up every line. Measured on a real history, its
// growth over a period matched the raw sum of transcript lines exactly, about 2x the deduplicated sum.
// So: surviving transcripts, deduplicated per request, are exact. For deleted sessions, take what
// stats-cache counted beyond the surviving transcripts and divide it by the duplication ratio
// measured on those transcripts, field by field.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const HOME = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = opt('--out') || path.join(os.homedir(), 'claude-wrapped');

const dayOf = ts => { const d = new Date(ts); return isNaN(d) ? null : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const readJSON = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

// ---------- pricing (USD per million tokens: input, output, cache read; cache writes = 1.25x input) ----------
// Same table as claude-wrapped's wrapped.mjs.
function prettyModel(id) {
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const s = id.replace(/^claude-/, '').replace(/-\d{8}$/, '').replace(/\[.*\]$/, '');
  let m = s.match(/^(opus|sonnet|haiku|fable|mythos)-(\d+)(?:-(\d{1,2}))?(?:-|$)/);
  if (m) return { family: m[1], ver: Number(m[2] + '.' + (m[3] || 0)), name: `${cap(m[1])} ${m[2]}${m[3] ? '.' + m[3] : ''}` };
  m = s.match(/^(\d+)(?:-(\d))?-(opus|sonnet|haiku)/);
  if (m) return { family: m[3], ver: Number(m[1] + '.' + (m[2] || 0)), name: `${cap(m[3])} ${m[1]}${m[2] ? '.' + m[2] : ''}` };
  return { family: 'other', ver: 0, name: id };
}
// Haiku 5.5 bills a request whose prompt is over 100K tokens at 5x its base rates (cache included)
const LONG = '[long]';
const isLong = (model, v) => { const pm = prettyModel(model); return pm.family === 'haiku' && pm.ver >= 5.5 && v[0] + v[2] + v[3] > 1e5; };
function price(family, v) {
  switch (family) {
    case 'fable': case 'mythos': return v >= 5.2 ? [8, 40, 0.2] : v >= 5.1 ? [10, 50, 0.25] : [10, 50, 1];
    case 'opus': return v >= 5.5 ? [4, 20, 0.2] : v >= 4.5 ? [5, 25, 0.5] : [15, 75, 1.5];
    case 'sonnet': return v >= 5.5 ? [2, 10, 0.1] : v >= 5 ? [2, 10, 0.2] : [3, 15, 0.3];
    case 'haiku': return v >= 5.5 ? [0.1, 0.5, 0.01] : v >= 4.5 ? [1, 5, 0.1] : v >= 3.5 ? [0.8, 4, 0.08] : [0.25, 1.25, 0.03];
    default: return [3, 15, 0.3];
  }
}

// ---------- collect tokens per model id: [input, output, cacheRead, cacheWrite 5m, cacheWrite 1h, cacheWrite unknown TTL] ----------
// Cache writes are billed 1.25x input for the 5-minute TTL and 2x for the 1-hour TTL. Transcripts give the split;
// stats-cache only has the total, so that part gets the 1-hour share seen in the transcripts (an estimate).
const usage = {};
const addU = (id, i, o, r, w5, w1, wu) => { if (!id || id === '<synthetic>') return; const u = (usage[id] ||= [0, 0, 0, 0, 0, 0]); [i, o, r, w5, w1, wu].forEach((x, n) => u[n] += x || 0); };
const days = new Set(), coveredDays = new Set(); // coveredDays: days we have token data for

const sc = readJSON(path.join(HOME, 'stats-cache.json'));
const cut = sc?.lastComputedDate || '';
for (const a of sc?.dailyActivity || []) if (a.date) { days.add(a.date); coveredDays.add(a.date); }
let since = sc?.firstSessionDate ? dayOf(sc.firstSessionDate) : null;

// transcripts: one entry per API request (message id + request id), keeping the largest usage seen
const fields = u => [u.input_tokens || 0, u.output_tokens || 0, u.cache_read_input_tokens || 0, u.cache_creation_input_tokens || 0];
const walk = d => { try { return fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.jsonl') ? [path.join(d, e.name)] : []); } catch { return []; } };
const reqs = new Map();
const raw = [0, 0, 0, 0], rawCounted = {}; // raw: every line, as stats-cache adds them; rawCounted: per model, days stats-cache covers
let anon = 0;
for (const f of walk(path.join(HOME, 'projects'))) {
  let text; try { text = fs.readFileSync(f, 'utf8'); } catch { continue; }
  for (const line of text.split('\n')) {
    if (!line.includes('"usage"')) continue;
    let j; try { j = JSON.parse(line); } catch { continue; }
    const u = j?.message?.usage, model = j?.message?.model, day = j?.timestamp && dayOf(j.timestamp);
    if (!u || !day || !model || model === '<synthetic>') continue;
    const v = fields(u);
    v.forEach((x, n) => raw[n] += x);
    if (day <= cut) { const r = (rawCounted[model] ||= [0, 0, 0, 0]); v.forEach((x, n) => r[n] += x); }
    const k = j.message.id && j.requestId ? j.message.id + '|' + j.requestId : 'anon' + anon++;
    const w1 = Math.min(v[3], u.cache_creation?.ephemeral_1h_input_tokens || 0);
    const p = reqs.get(k);
    if (!p) reqs.set(k, { model, day, v, w1 });
    else { v.forEach((x, n) => { if (x > p.v[n]) p.v[n] = x; }); if (w1 > p.w1) p.w1 = w1; }
  }
}
const dedup = [0, 0, 0, 0];
for (const { model, day, v, w1 } of reqs.values()) {
  v.forEach((x, n) => dedup[n] += x);
  addU(isLong(model, v) ? model + LONG : model, v[0], v[1], v[2], v[3] - w1, w1, 0);
  days.add(day); coveredDays.add(day);
  if (!since || day < since) since = day;
}
// lines per request, field by field. Under 100 requests the sample is too small to measure it:
// assume 2 (a long history measured 2.1, with the same tool calls per message all year).
const measured = reqs.size >= 100;
const dupRatio = raw.map((x, n) => measured && dedup[n] ? Math.max(1, x / dedup[n]) : 2);
// deleted sessions: what stats-cache counted beyond the surviving transcripts, deduplicated by the ratio
let fromStats = 0;
for (const [id, s] of Object.entries(sc?.modelUsage || {})) {
  const r = rawCounted[id] || [0, 0, 0, 0];
  const rest = [s.inputTokens, s.outputTokens, s.cacheReadInputTokens, s.cacheCreationInputTokens].map((x, n) => Math.max(0, (x || 0) - r[n]) / dupRatio[n]);
  fromStats += rest.reduce((a, b) => a + b);
  addU(id, rest[0], rest[1], rest[2], 0, 0, rest[3]);
}

// prompt history: active days, and days with prompts but no token data left anywhere
let gapDays = 0, gapPrompts = 0, knownPrompts = 0;
try {
  const histDays = new Map();
  for (const line of fs.readFileSync(path.join(HOME, 'history.jsonl'), 'utf8').split('\n')) {
    let j; try { j = JSON.parse(line); } catch { continue; }
    const d = j?.timestamp && dayOf(j.timestamp); if (!d) continue;
    histDays.set(d, (histDays.get(d) || 0) + 1); days.add(d);
    if (!since || d < since) since = d;
  }
  for (const [d, n] of histDays) { if (!coveredDays.has(d)) { gapDays++; gapPrompts += n; } else knownPrompts += n; }
} catch {}

// ---------- totals ----------
let known5 = 0, known1 = 0, unknownW = 0;
for (const u of Object.values(usage)) { known5 += u[3]; known1 += u[4]; unknownW += u[5]; }
const share1h = known5 + known1 ? known1 / (known5 + known1) : 0;
const rows = {};
const tot = [0, 0, 0, 0], byType = [0, 0, 0, 0];
let usd = 0, write1h = 0;
for (const [id, u] of Object.entries(usage)) {
  const pm = prettyModel(id), [pi, po, pr] = price(pm.family, pm.ver).map(x => id.endsWith(LONG) ? x * 5 : x);
  const w1 = u[4] + u[5] * share1h, w5 = u[3] + u[5] * (1 - share1h);
  const t = [u[0], u[1], u[2], w5 + w1];
  const c = [u[0] * pi, u[1] * po, u[2] * pr, (w5 * 1.25 + w1 * 2) * pi].map(x => x / 1e6);
  c.forEach((x, n) => { byType[n] += x; tot[n] += t[n]; });
  write1h += w1;
  const cost = c.reduce((a, b) => a + b);
  usd += cost;
  const r = (rows[pm.name] ||= { name: pm.name, tokens: 0, output: 0, usd: 0 });
  r.tokens += t.reduce((a, b) => a + b); r.output += u[1]; r.usd += cost;
}
const models = Object.values(rows).filter(r => r.tokens > 0).sort((a, b) => b.usd - a.usd);
if (!models.length) { console.error(`No Claude Code token usage found in ${HOME}. Use Claude Code for a bit, then run this again.`); process.exit(1); }

const year = new Date().getFullYear();
const sysLang = (process.env.LC_ALL || process.env.LANG || Intl.DateTimeFormat().resolvedOptions().locale || '').toLowerCase();
const lang = (opt('--lang') || (sysLang.startsWith('fr') ? 'fr' : 'en')).toLowerCase() === 'fr' ? 'fr' : 'en';
let name = opt('--name');
if (!name) { try { name = execSync('git config --global user.name', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split(/\s+/)[0]; } catch {} }

const TK = {
  lang, year, name: name || null, since, allYear: !!since && since >= `${year}-01-01`, cut: cut || null,
  days: days.size, gapDays, input: tot[0], output: tot[1], cacheRead: tot[2], cacheWrite: tot[3],
  usd, byType, models,
  // share of cache writes at the 1-hour TTL; estimated when part of the writes come from stats-cache
  cacheWrite1h: write1h, share1h, share1hEstimated: unknownW > 0,
  // how many times stats-cache (and /stats) counts each response, measured on the surviving transcripts
  dupRatio: measured ? raw.reduce((a, b) => a + b) / (dedup.reduce((a, b) => a + b) || 1) : 2, dupMeasured: measured, fromStats,
  // rough fill-in for gap days: same spend per prompt as the days we do have
  gapPrompts, estUsd: knownPrompts ? usd * gapPrompts / knownPrompts : 0,
};
if (args.includes('--json')) { console.log(JSON.stringify(TK, null, 2)); process.exit(0); }

// ---------- page ----------
const tpl = fs.readFileSync(path.join(HERE, '..', 'assets', 'template.html'), 'utf8');
const slides = fs.readFileSync(path.join(HERE, '..', 'assets', 'slides.js'), 'utf8');
const safe = JSON.stringify(TK).replace(/</g, '\\u003c');
const html = tpl
  .replace('__LANG__', lang)
  .replace('__TITLE__', `Token Wrapped ${year}`)
  .replace('/*__TOKEN_DATA__*/null', () => safe)
  .replace('/*__SLIDES__*/', () => slides);
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, `token-wrapped-${year}.html`);
fs.writeFileSync(file, html);
fs.writeFileSync(path.join(OUT, `token-wrapped-${year}.json`), JSON.stringify(TK, null, 2));

const B = n => n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : (n / 1e6).toFixed(1) + 'M';
console.error(`Done. ${B(tot.reduce((a, b) => a + b))} tokens since ${since}, ~$${Math.round(usd).toLocaleString('en-US')} at API prices, ${days.size} active days.` +
  (TK.dupRatio > 1.05 ? `\nClaude Code's /stats counts each response ~${TK.dupRatio.toFixed(1)}x (once per content block); these totals count it once.` : '') +
  (fromStats ? `\nDeleted sessions: ${B(fromStats)} tokens taken from stats-cache and divided by ${measured ? 'that ratio' : '2 (too few surviving transcripts to measure the ratio)'} (an estimate).` : '') +
  (TK.cacheWrite ? `\nCache writes: ${Math.round(share1h * 100)}% at the 1-hour TTL (2x input)${unknownW ? `, share taken from transcripts and applied to stats-cache totals up to ${cut}` : ''}.` : '') +
  (gapDays ? `\nNote: ${gapDays} active day(s) (${gapPrompts} prompts) have no transcript left (deleted by cleanupPeriodDays), so their tokens are missing: roughly $${Math.round(TK.estUsd).toLocaleString('en-US')} more at the same spend per prompt.` : ''));
console.log(file);

if (!args.includes('--no-open')) {
  const cmd = process.platform === 'darwin' ? ['open', [file]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', file]] : ['xdg-open', [file]];
  try { spawn(cmd[0], cmd[1], { detached: true, stdio: 'ignore' }).unref(); } catch {}
}
