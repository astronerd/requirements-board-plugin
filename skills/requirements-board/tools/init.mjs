#!/usr/bin/env node
/**
 * init.mjs — scaffold an empty requirements.json in the current project.
 *
 * Refuses to overwrite an existing file. Writes a starter payload with
 * one example item so the editor has something to render on first load.
 *
 * Usage:  node init.mjs
 *         REQUIREMENTS_FILE=/path/to/file.json node init.mjs
 */
import { writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const dataPath = process.env.REQUIREMENTS_FILE
  ? resolve(process.env.REQUIREMENTS_FILE)
  : resolve(process.cwd(), "requirements.json");

if (existsSync(dataPath)) {
  console.error(`[init] ${dataPath} already exists. Refusing to overwrite.`);
  process.exit(1);
}

const payload = {
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  generatedBy: "requirements-board/init.mjs",
  items: [
    {
      id: "U1",
      title: "示例需求：替换或删掉我",
      category: "未分类",
      category_icon: "",
      type: null,
      priority: null,
      status: "planned",
      status_note: null,
      handoff: null,
      completed_at: null,
      notes: "在编辑器里点状态 pill 改成「开发中」「已完成」，点 Handoff pill 把任务交给 AI。",
    },
  ],
};

writeFileSync(dataPath, JSON.stringify(payload, null, 2) + "\n", "utf-8");
console.log(`[init] wrote ${dataPath}`);
console.log(`[init] next: node ${new URL("./server.mjs", import.meta.url).pathname}`);
