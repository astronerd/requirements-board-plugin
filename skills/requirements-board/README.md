# Requirements Board (CC skill)

A portable requirements-tracking toolkit for Claude Code projects.

- **Airtable-style local editor** — runs zero-dep on `node` only, no install.
- **Single source of truth** — `requirements.json` in your repo. Commit it.
- **AI Handoff queue** — flag any requirement with `verify` / `review` / `write_req` / `write_spec` / `discuss`. The server regenerates `AI_HANDOFF.md` after every edit; Claude reads it when you say "看下待办" / "check the handoffs".

## Install (Claude Code plugin)

Drop the `requirements-board/` folder under your CC plugin's `skills/` directory, or copy the whole directory into `~/.claude/skills/`. CC picks the skill up by reading `SKILL.md` — no manifest registration needed.

Inside CC, the skill auto-activates on phrases like:
- "看下需求" / "open requirements" / "open the board"
- "看下待办" / "check the handoffs"
- "加一条需求" / "mark X as done" / "defer Y"

## First-time setup in a project

```bash
# 1. Scaffold an empty requirements.json (refuses to overwrite an existing one)
node path/to/requirements-board/tools/init.mjs

# 2. Launch the editor (port 4275, atomic JSON writes)
node path/to/requirements-board/tools/server.mjs

# 3. Open http://localhost:4275/
```

`requirements.json` and `AI_HANDOFF.md` both land in the cwd. Override via `REQUIREMENTS_FILE=/abs/path/requirements.json node tools/server.mjs`.

## How the data model works

Every item carries:

| field | values |
|---|---|
| `id` | string, unique. Auto-mints `U1, U2…` for items created in the editor. |
| `title` | short label |
| `category` | grouping bucket (free-form) |
| `category_icon` | optional emoji, legacy field — UI now maps category name → lucide icon |
| `type` | `spec-driven` / `正常做` / `需设计师` / `null` |
| `priority` | `P1` / `P2` / `P3` / `null` |
| `status` | `planned` / `in_progress` / `ongoing` / `spec_written` / `deferred` / `designer_owned` / `completed` / `deprecated` |
| `status_note` | short trailing remark next to status |
| `handoff` | `null` / `verify` / `review` / `write_req` / `write_spec` / `discuss` — the ask for Claude |
| `completed_at` | ISO date. Auto-stamps today when status flips to `completed` without one. |
| `notes` | free-form markdown |

## AI handoff workflow

1. In the editor, click the **Handoff** pill on any row and pick an action.
2. Save — the server atomically rewrites `requirements.json` and `AI_HANDOFF.md`.
3. In CC, say "看下待办" / "check the handoffs". Claude reads `AI_HANDOFF.md` and dispatches per action (verify implementation, review validity, write a spec, etc.).
4. After Claude proposes a change, clear the handoff in the editor (or ask Claude to do it).

## Operational notes

- The server is **single-writer**. Don't run two instances pointing at the same file.
- Writes are atomic (`tmp` file + `rename`). If the process is killed mid-save, the canonical JSON is untouched.
- `AI_HANDOFF.md` is **generated** — `.gitignore` is your call. If you want PR reviewers to see pending handoffs, commit it; otherwise add it to `.gitignore`.
- The HTTP server binds `127.0.0.1` only.

## Sharing with a colleague

Zip just the `requirements-board/` directory and send it. They can drop it under any CC plugin's `skills/` directory and immediately have:

- The same editor
- The same handoff vocab
- The same AI-side behavior (their Claude will read `AI_HANDOFF.md` the same way)
