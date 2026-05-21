---
name: requirements-board
description: "Use for requirements management, requirement tracking, opening / launching the requirements editor, adding or changing a requirement, marking a requirement done, deferring or deprecating items, AI handoffs, and checking the handoff queue. Activate on phrases like '看下需求' / '看下待办' / '看下 handoff' / 'check todos' / 'open requirements board' / 'add a requirement' / '记录一下需求' / 'mark X as done' / 'review the backlog'."
---

# Requirements Board

A portable requirements-tracking toolkit with a local Airtable-style editor and an AI Handoff queue that Claude reads back.

## What lives where

- **`requirements.json`** at the project root — single source of truth. Schema lives at `tools/server.mjs`.
- **`AI_HANDOFF.md`** at the project root — **generated artifact**, never edit by hand. Regenerated atomically every time the editor saves.
- **`tools/server.mjs`** (in this skill) — local zero-dep HTTP server, port 4275.
- **`tools/editor.html`** (in this skill) — the editor SPA the server serves at `/`.
- **`tools/init.mjs`** (in this skill) — one-shot bootstrap to create an empty `requirements.json` in a new project.

## When the user asks you to open the board

1. If `<project>/requirements.json` does **not** exist: run `node <skill_dir>/tools/init.mjs` from the project root. Confirm the file was created.
2. Spawn the server in the background: `node <skill_dir>/tools/server.mjs` from the project root. The server logs the URL it listens on.
3. Reply with the URL (`http://localhost:4275/`) — do not try to open the browser for the user unless they ask.

## When the user says "看下待办" / "check handoffs" / "what's on the AI queue"

1. Read `<project>/AI_HANDOFF.md`. If missing or empty, say there are no pending handoffs and stop.
2. For each item in the file, dispatch on the handoff **action**:
   - **`verify`** — verify completion. Read the relevant code, decide if the requirement is implemented end-to-end, and report Done / Partial / Not Done with evidence (file:line citations). If Done, propose marking the requirement `status: completed`. **Do not auto-mark** — propose first.
   - **`review`** — review whether the requirement is still valid given current code and product direction. Output: still valid / needs rewording / obsolete. Propose either a `status` change or a `notes` rewrite.
   - **`write_req`** — flesh out the requirement. The `title` and `notes` are the user's seed; produce a tightened title + structured notes (problem / proposed behavior / acceptance). Propose the patch.
   - **`write_spec`** — author a full spec under `specs/<slug>/` (or wherever the project's spec convention lives). Use existing spec skills if available; otherwise follow standard requirements → design → tasks layout.
   - **`discuss`** — surface the open questions to the user. Do not write code. List the decision points and your recommendation per `tech-choice-framing`-style three-axis breakdown if applicable.
3. After each item, ask whether to (a) clear the handoff, (b) apply the proposed change, or (c) leave it as-is.

## When the user asks to add / edit / mark a requirement done

Direct them to the editor (it's faster than CLI). Only edit `requirements.json` directly when:
- The editor is not running and the user wants a one-shot change.
- You're scripting a batch operation.

**Direct-edit safety**: the server uses an atomic `tmp + rename` write; if you bypass it, do the same dance so no concurrent reader sees a half-written file. Also remember to regenerate `AI_HANDOFF.md` if you changed any `handoff` field — the server does this automatically; manual edits skip it.

## Status & handoff vocab

**Status** (lifecycle of the requirement itself):
- `planned` — captured, not started
- `in_progress` — actively being built
- `ongoing` — long-running / evergreen work, no completion date
- `spec_written` — full spec exists, awaiting build
- `deferred` — paused on purpose
- `designer_owned` — handed to design / non-engineering
- `completed` — done; auto-stamps `completed_at` when set
- `deprecated` — dropped on purpose; never delete history

**Handoff** (explicit ask to Claude, orthogonal to status):
- `verify`, `review`, `write_req`, `write_spec`, `discuss`

A `completed` item can still carry a `verify` handoff — the user wants you to double-check the claim. Treat `handoff` as a TODO flag layered on top of `status`.

## Don'ts

- Never mark a requirement `completed` on the user's behalf without an explicit ask, even if the code looks done. Propose first.
- Never delete items unless explicitly asked. Set `status: deprecated` with a `notes` line explaining why.
- Never write to `AI_HANDOFF.md`; it's overwritten on every save.
- Don't re-run `init.mjs` against an existing `requirements.json` — it refuses and that's correct.
