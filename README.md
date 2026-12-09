# Token Wrapped

Your Claude Code tokens, told like Spotify Wrapped. One command turns the token history already on your computer into a 13-slide story with music: total tokens, cache vs output, what Claude wrote, your hungriest model, what it would have cost at API prices, where the money went, and how you compare.

French or English, picked from your system language.

## Why another count

Claude Code deletes session transcripts after 30 days, so tools that only read transcripts miss most of your year. Claude Code also keeps cumulative per-model token totals in `~/.claude/stats-cache.json`. Those totals, like `/stats`, count each response about twice (once per content block). Token Wrapped counts each request once from the surviving transcripts, and for deleted sessions takes the stats-cache totals divided by the duplication ratio measured on your transcripts. Expect a total about half of what `/stats` shows. Days whose transcripts are gone are flagged, with a rough estimate.

## Install

You need [Claude Code](https://claude.com/claude-code) and Node 18 or newer.

```bash
git clone https://github.com/flaviendeseure/claude-token-wrapped.git ~/.claude/skills/token-wrapped
```

## Run

In Claude Code, type `/token-wrapped`. Or without Claude:

```bash
node ~/.claude/skills/token-wrapped/scripts/token-wrapped.mjs
```

Options: `--lang fr|en`, `--name Alex`, `--out <folder>`, `--no-open`, `--json`.

The page is saved to `~/claude-wrapped/token-wrapped-<year>.html`. Tap the right side to go forward, the left to go back, hold to pause. Arrow keys, space, `p` and `m` work on desktop.

To keep a full year of history next time, add `"cleanupPeriodDays": 400` to `~/.claude/settings.json`.

## Privacy

Everything runs locally. The page shows no prompt text and no project names. The only network request is Google Fonts.

## Estimates

The value is your token counts times Anthropic's list prices per model. It is not what you paid on a subscription.

Cache writes are priced at 1.25x input for the 5-minute TTL and 2x for the 1-hour TTL. Session transcripts record which is which; the stats-cache totals don't, so that part uses the 1-hour share seen in your transcripts.

Most of the big token total is cache reads: every request re-reads the whole conversation from the cache. The counter slide also shows the total without them.

## Credits

Design, music engine and story player adapted from [claude-wrapped](https://github.com/nateherkai/claude-wrapped) by Nate Herk (MIT). Unofficial, not affiliated with Anthropic or Spotify.
