# requirements-board

A Claude Code plugin that adds a portable local requirements editor and an AI handoff queue. One JSON file is the source of truth; Claude reads a generated `AI_HANDOFF.md` whenever you ask it to "看下待办" / "check the handoffs".

## Install

In Claude Code:

```
/plugin marketplace add github:<your-github-username>/requirements-board-plugin
/plugin install requirements-board@requirements-board
```

Or clone locally and install from the path:

```
git clone https://github.com/<your-github-username>/requirements-board-plugin.git
# in Claude Code:
/plugin marketplace add ~/requirements-board-plugin
/plugin install requirements-board@requirements-board
```

## What you get

- **Local editor**: zero-dep Node HTTP server, Airtable-style UI on `localhost:4275`
- **Single source of truth**: `requirements.json` in your project root
- **AI handoff queue**: flag any requirement with `verify` / `review` / `write_req` / `write_spec` / `discuss`. Server regenerates `AI_HANDOFF.md` after every save; the skill teaches Claude to read it and dispatch per action.

## First-time setup in a project

After installing the plugin, in any project root:

```bash
node ~/.claude/plugins/<marketplace>/requirements-board/skills/requirements-board/tools/init.mjs
node ~/.claude/plugins/<marketplace>/requirements-board/skills/requirements-board/tools/server.mjs
# open http://localhost:4275/
```

Or just say to Claude: "打开需求看板" / "open the requirements board" — it'll find the skill and run the right commands.

## Sharing

The skill folder `skills/requirements-board/` is fully self-contained. To bypass the plugin install you can also drop just that folder into `~/.claude/skills/`.

## License

MIT
