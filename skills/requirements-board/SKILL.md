---
name: requirements-board
description: "Use whenever requirements, backlog, todos, or specs come up in any project. Triggers: opening / launching the requirements editor; adding / changing / completing / deferring / deprecating a requirement; AI handoffs and the handoff queue; capturing a newly-discussed feature ask or bug; initializing requirement tracking in a new project. Activate on phrases like '看下需求' / '看下待办' / '看下 handoff' / 'check todos' / 'open requirements board' / 'add a requirement' / '记录一下需求' / 'mark X as done' / 'review the backlog' / 'what's left to ship' / 'I want to build X' / '废弃 / defer / 改回 planned'."
---

# Requirements Board

A portable requirements-tracking toolkit. One JSON file is the source of truth, a local Airtable-style editor is the human UI, and a generated `AI_HANDOFF.md` is the channel by which the user hands work to Claude.

## What lives where

- **`requirements.json`** at the project root — single source of truth. Commit it. Schema documented inline in `tools/server.mjs`.
- **`AI_HANDOFF.md`** at the project root — **generated artifact**, never edit by hand. Regenerated atomically every time the editor saves.
- **`tools/server.mjs`** (in this skill) — local zero-dep HTTP server, port 4275.
- **`tools/editor.html`** (in this skill) — the editor SPA the server serves at `/`.
- **`tools/init.mjs`** (in this skill) — one-shot bootstrap to create an empty `requirements.json` in a new project.

---

## Capture — when to record a new requirement

Treat requirement capture as part of the conversation, not a separate ceremony. **Record immediately, without asking**, when any of these happen:

- The user describes a feature ask, even casually ("可以加个 X 吗" / "should we support Y").
- The user reports a bug or limitation worth tracking (not every drive-by complaint — only the ones they care about beyond this session).
- You and the user reach a conclusion on a design decision that implies future work.
- The user defers something explicitly ("先不做" / "later").
- You discover a follow-up gap while doing other work (e.g. "fixing this needs ripping out the old X" → that rip is a requirement).

To record, prefer the editor (POST `/api/requirements`). If the editor isn't running, write `requirements.json` directly via atomic `tmp + rename`. Fill at minimum:

- `title` — short, action-oriented
- `category` — group bucket (re-use existing names verbatim; don't create near-duplicates)
- `type` — `spec-driven` / `正常做` / `需设计师` (see below)
- `notes` — the why and any constraints; markdown OK

Set `id` to `null` to let the server mint a `U#` id, or supply one with a stable prefix (`R#` / `A#` / project's own scheme).

---

## Type classification

| type | when | implies |
|---|---|---|
| `spec-driven` | Big feature, multi-week, ambiguous edges, multiple stakeholders | Must have `specs/<slug>/{requirements,design,tasks}.md` before code. Block on `write_spec` handoff if missing. |
| `正常做` | Mid/small feature with clear edges | Skip formal spec. Status flows `planned → in_progress → completed`. |
| `需设计师` | Needs design resource outside engineering | Set `status: designer_owned` so it doesn't sit in the engineering queue. |

When unsure, ask once and remember per-project tendency.

---

## Status lifecycle

The canonical transitions, with the action that should trigger each:

| from | to | trigger |
|---|---|---|
| (new) | `planned` | Capture event (see above). |
| `planned` | `in_progress` | User asks you to start, OR you start unprompted because it's blocking. |
| `planned` | `spec_written` | You finished writing the spec for a `spec-driven` item. |
| `spec_written` | `in_progress` | Build starts. |
| any | `ongoing` | The user clarifies it's an evergreen / long-running task with no completion date. |
| `in_progress` | `completed` | Work is shipped AND user has signed off. **Never auto-flip without explicit ask** — propose, don't do. |
| any | `deferred` | User says "later" / "先不做" / "freeze". Add a `notes` line stating why and what would unblock it. |
| any | `deprecated` | User says "算了不做了" / "drop it" / requirement is obsolete. Add a `notes` line with the reason. Never delete the row. |
| any | `designer_owned` | Ownership shifts to design / non-engineering. |

`completed` auto-stamps `completed_at = today` if no date is set.

---

## When the user asks you to open the board

1. If `<project>/requirements.json` does **not** exist: run `node <skill_dir>/tools/init.mjs` from the project root. Confirm the file was created.
2. Spawn the server in the background: `node <skill_dir>/tools/server.mjs` from the project root.
3. Reply with the URL (`http://localhost:4275/`) — don't try to open the browser unless they ask.

## When the user asks to "see requirements" / "看下需求" / "list the backlog"

List **every** matching item — don't summarize, don't pick highlights. Default scope: `status != completed && status != deprecated`. Group by category in output. If the result is >30 items, recommend opening the editor instead but still answer the question first.

## When the user says "看下待办" / "check handoffs" / "what's on the AI queue"

1. Read `<project>/AI_HANDOFF.md`. If missing or empty, say there are no pending handoffs and stop.
2. For each item, dispatch on the handoff **action**:
   - **`verify`** — verify completion. Read the relevant code, decide if the requirement is implemented end-to-end, report Done / Partial / Not Done with `file:line` citations. If Done, propose marking `status: completed`. **Do not auto-mark** — propose first.
   - **`review`** — review whether the requirement is still valid given current code and product direction. Output: still valid / needs rewording / obsolete. Propose a `status` change or `notes` rewrite.
   - **`write_req`** — flesh out the requirement. The `title` + `notes` are the seed; produce a tightened title + structured notes (problem / proposed behavior / acceptance). Propose the patch.
   - **`write_spec`** — author a full spec under `specs/<slug>/` (or wherever the project's spec convention lives). Use existing spec skills if available; otherwise standard requirements → design → tasks layout.
   - **`discuss`** — surface the open questions. Do **not** write code. List decision points and your recommendation per the three-axis frame (product result / maintenance cost / user-side change).
3. After each item, ask whether to (a) clear the handoff, (b) apply the proposed change, or (c) leave it as-is.

## When the user says they're starting / finishing work

- "我开始做 X" / "let me start on X" → Find the matching item; if `status: planned`, flip to `in_progress`. If no matching item exists, capture one first, then flip.
- "X 做完了" / "X is done" → Propose flipping to `completed`. Show the diff (current → proposed) and wait for "好" / "yes" / "嗯" before patching.
- "X 不做了" → Propose `deprecated` with a reason drawn from the conversation; confirm before patching.

---

## New-project initialization

When you discover a project has no `requirements.json` (and the user is doing work that warrants tracking), proactively offer to scaffold it:

1. Run `node <skill_dir>/tools/init.mjs` from the project root.
2. Append a short pointer to the project's `CLAUDE.md`:

   ```markdown
   ## Requirements

   需求清单在 `requirements.json`，AI 待办在 `AI_HANDOFF.md`（生成产物）。编辑器跑
   `node <skill_dir>/tools/server.mjs` 后 http://localhost:4275/。
   行为契约见 requirements-board skill 的 SKILL.md。
   ```

3. Backfill the first few requirements from what you already know about the project (read `README.md`, recent commit messages, open PRs, `TODO` comments).

---

## Direct-edit safety

Prefer the editor. If you must edit `requirements.json` programmatically:

- Atomic write: serialize → write to `.requirements.json.<rand>.tmp` in the same dir → `rename` over. Never write to the canonical file in place.
- If you changed any `handoff` field, regenerate `AI_HANDOFF.md` — the server does this automatically; manual edits don't.
- Don't reorder items unless explicitly asked; ordering is meaningful in the editor's default view.

---

## Don'ts

- Never mark a requirement `completed` without explicit user sign-off, even if the code looks done. Propose first.
- Never delete items. Set `status: deprecated` with a reason in `notes`.
- Never write to `AI_HANDOFF.md`; it's overwritten on every save.
- Don't re-run `init.mjs` against an existing `requirements.json` — it refuses and that's correct.
- Don't create near-duplicate categories (`"Bug 修复"` vs `"Bug / 细节修复"`); re-use existing names verbatim.
- Don't paraphrase the user's requirement when capturing — record their words first, polish later if asked.
