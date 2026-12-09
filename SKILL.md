---
name: token-wrapped
description: Use when someone says "token wrapped", "/token-wrapped", "how many tokens did I use", "my Claude tokens this year", "what would my Claude usage cost at API prices", or asks for a Wrapped-style recap of their Claude Code token usage and its API-equivalent cost. Reads the local Claude Code history on this computer (stats-cache totals plus session transcripts) and builds a story page with music, in French or English. Nothing is uploaded.
---

# Token Wrapped

One command turns a person's Claude Code token usage into a Spotify Wrapped style story: total tokens, the split between cache and output, what Claude wrote, the hungriest model, the API-price value, where the money went, cost per model, and how they compare. Everything runs on their computer.

## Why the numbers are better than a transcript-only count

Claude Code deletes session transcripts after 30 days by default (`cleanupPeriodDays`), but `~/.claude/stats-cache.json` keeps cumulative per-model token totals up to its `lastComputedDate`. Those totals, like Claude Code's `/stats`, count each response about twice: Claude Code logs a response once per content block, each line repeating the same usage, and stats-cache adds up every line. The script counts each request once from the transcripts that survive, and for deleted sessions takes what stats-cache counted beyond them, divided by the duplication ratio measured on the surviving transcripts. So its total is lower than `/stats`, and the counter slide says why. Prompt history (`~/.claude/history.jsonl`) gives the active days and flags days whose transcripts are gone; for those it gives a rough estimate at the same spend per prompt.

## Run it

1. Check Node 18 or newer: `node --version`. If it's missing, tell them to install Node LTS from nodejs.org and stop.
2. Run it, passing any options they gave:

   ```bash
   node "<this skill folder>/scripts/token-wrapped.mjs" [--lang fr|en] [--name Alex]
   ```

   - The language follows the system locale (French if it starts with `fr`, English otherwise). `--lang` forces it.
   - `--out <dir>` changes where files go (default `~/claude-wrapped/`). `--no-open` skips opening the browser. `--json` prints the numbers only.
   - It prints a summary to stderr and the page path to stdout, then opens the page.
3. Give them a short teaser from the summary line (total tokens and API value), the page path, and tell them to turn the sound on and tap through.
4. If the summary has a "Note:" about missing days, tell them in one line: those days' transcripts were deleted, so their tokens are only estimated, and adding `"cleanupPeriodDays": 400` to `~/.claude/settings.json` keeps a full year next time. Don't change their settings unless they ask.

## Privacy

It reads `~/.claude/stats-cache.json`, `~/.claude/projects/**/*.jsonl` and `~/.claude/history.jsonl` (or `CLAUDE_CONFIG_DIR`). Nothing leaves the machine. The page shows no prompt text and no project names. The only network request is to Google Fonts, for the typefaces.

## Estimates

- Value is token counts times Anthropic list prices per model. It is not what a subscriber paid. Haiku 5.5 requests whose prompt is over 100K tokens use its higher rate card (5x), when the transcript shows it.
- When fewer than 100 requests survive in transcripts, the duplication ratio can't be measured, so stats-cache totals are divided by 2.
- Cache writes cost 1.25x input for the 5-minute TTL and 2x for the 1-hour TTL. Transcripts record the split; stats-cache only has the total, so that part gets the 1-hour share seen in the transcripts. That share is an estimate, and the bill slide says so.
- The big token total is mostly cache reads: every request re-reads the whole conversation from the cache. The counter slide also shows the total without cache reads.
- "Days" are the days with token data; the per-day figures use those days only.
- The comparison uses the same log-normal fit as claude-wrapped to Anthropic's published Claude Code figure (about $13 per active day on average, under $30 for 90% of users).

## Files

- `scripts/token-wrapped.mjs`: collects tokens, prices them, writes `token-wrapped-<year>.html` and `.json`.
- `assets/slides.js`: the slides, in French and English.
- `assets/template.html`: styles, generated music and story player, adapted from claude-wrapped by Nate Herk (MIT).
