#!/usr/bin/env node
/**
 * Antigravity 規則檔預算守門員（原 checkAgentsSize.mjs 升級版）
 *
 * 為什麼需要這支腳本：
 *   1. Antigravity 單一規則檔上限為 24,000 bytes（超出即從尾端截斷）。
 *   2. 根目錄的 GEMINI.md / AGENTS.md 與無 model_decision 的 .agents/rules/*.md
 *      全部屬於常駐載入（always_on），每次對話一開口就會吃掉記憶容量。
 *   3. 2026-11-28 已廢止根目錄 AGENTS.md 與 CODEBUDDY.md，收斂為：
 *      - 常駐層：GEMINI.md + .agents/rules/00-local-paths.md
 *      - 按需層：.agents/rules/*.md（帶 trigger: model_decision）
 *
 * 用法：npm run check:agents
 * 退出碼：0 = 正常或僅警告；1 = 超過失敗門檻或發現已退役之遺留規則檔復活。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PER_FILE_HARD_CAP = 24000; // Antigravity 單一規則檔硬上限

const envInt = (key, fallback) => {
  const v = Number(process.env[key]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
};

// 單檔門檻與常駐總和門檻（支援環境變數覆寫供刻意破壞驗證）
const FILE_WARN_AT = envInt('RULE_FILE_WARN_AT', 16000);
const FILE_FAIL_AT = envInt('RULE_FILE_FAIL_AT', 21000);
const ALWAYS_WARN_AT = envInt('RULE_ALWAYS_WARN_AT', 12000);
const ALWAYS_FAIL_AT = envInt('RULE_ALWAYS_FAIL_AT', 16000);

const RETIRED_FILES = ['AGENTS.md', 'CODEBUDDY.md', '.agents/rules/00-start-here.md', '.agents/rules/10-code-rules.md'];

const num = (n) => n.toLocaleString('en-US');
const pct = (n, cap) => `${((n / cap) * 100).toFixed(1)}%`;

const retiredFound = RETIRED_FILES.filter((rel) => fs.existsSync(path.resolve(ROOT, rel)));
if (retiredFound.length > 0) {
  console.error('');
  console.error('發現已退役的舊版規則檔復活（會造成重複載入與記憶膨脹）：');
  for (const f of retiredFound) console.error(`  - ${f}`);
  console.error('請將常駐核心寫入 GEMINI.md，特定領域細則放入 .agents/rules/（設 trigger: model_decision）。');
  console.error('');
  process.exit(1);
}

const geminiPath = path.resolve(ROOT, 'GEMINI.md');
if (!fs.existsSync(geminiPath)) {
  console.error('找不到根目錄核心規範 GEMINI.md');
  process.exit(1);
}

const entries = [];
const inspectFile = (relPath, forceAlwaysOn = false) => {
  const full = path.resolve(ROOT, relPath);
  if (!fs.existsSync(full)) return;
  const raw = fs.readFileSync(full);
  const bytes = raw.byteLength; // 嚴禁用 string.length（UTF-16 字元數會低估中文約 2/3）
  const text = raw.toString('utf8');
  const isOnDemand = !forceAlwaysOn && /^---\r?\n[\s\S]*?trigger:\s*model_decision[\s\S]*?\r?\n---/.test(text);
  entries.push({
    relPath,
    bytes,
    mode: isOnDemand ? 'on_demand' : 'always_on',
  });
};

inspectFile('GEMINI.md', true);

const rulesDir = path.resolve(ROOT, '.agents', 'rules');
if (fs.existsSync(rulesDir)) {
  const files = fs
    .readdirSync(rulesDir)
    .filter((f) => f.endsWith('.md'))
    .sort();
  for (const f of files) {
    inspectFile(`.agents/rules/${f}`, false);
  }
}

const alwaysBytes = entries.filter((e) => e.mode === 'always_on').reduce((s, e) => s + e.bytes, 0);
const onDemandBytes = entries.filter((e) => e.mode === 'on_demand').reduce((s, e) => s + e.bytes, 0);

console.log('');
console.log(`Antigravity 規則預算稽核 —— 單檔上限 ${num(PER_FILE_HARD_CAP)} bytes ｜ 常駐失敗門檻 ${num(ALWAYS_FAIL_AT)} bytes`);
console.log('');
console.log(`  常駐自動載入（always_on）合計：${num(alwaysBytes).padStart(7)} bytes（門檻的 ${pct(alwaysBytes, ALWAYS_FAIL_AT)}）`);
console.log(`  按需條件載入（on_demand）合計：${num(onDemandBytes).padStart(7)} bytes（平時不佔全文預算）`);
console.log('');

for (const e of entries) {
  const tag = e.mode === 'always_on' ? '[常駐]' : '[按需]';
  const bar = '#'.repeat(Math.max(1, Math.round((e.bytes / PER_FILE_HARD_CAP) * 30)));
  console.log(
    `  ${tag} ${num(e.bytes).padStart(7)} bytes  (${pct(e.bytes, PER_FILE_HARD_CAP).padStart(5)})  ${bar.padEnd(30)} ${e.relPath}`
  );
}
console.log('');

const overFailFiles = entries.filter((e) => e.bytes > FILE_FAIL_AT);
const overWarnFiles = entries.filter((e) => e.bytes > FILE_WARN_AT && e.bytes <= FILE_FAIL_AT);

let failed = false;
if (overFailFiles.length > 0) {
  console.error(`單檔超出失敗門檻 ${num(FILE_FAIL_AT)} bytes（逼近 24 KB 截斷線）：`);
  for (const e of overFailFiles) console.error(`  - ${e.relPath}: ${num(e.bytes)} bytes`);
  failed = true;
}

if (alwaysBytes > ALWAYS_FAIL_AT) {
  console.error(
    `常駐規則總和 ${num(alwaysBytes)} bytes 超出失敗門檻 ${num(ALWAYS_FAIL_AT)} bytes！請將非每次必用的細則移入 .agents/rules/ 並設 trigger: model_decision。`
  );
  failed = true;
}

if (failed) {
  console.error('');
  process.exit(1);
}

if (overWarnFiles.length > 0 || alwaysBytes > ALWAYS_WARN_AT) {
  if (overWarnFiles.length > 0) {
    console.warn(`單檔超過警告門檻 ${num(FILE_WARN_AT)} bytes：`);
    for (const e of overWarnFiles) console.warn(`  - ${e.relPath}: ${num(e.bytes)} bytes`);
  }
  if (alwaysBytes > ALWAYS_WARN_AT) {
    console.warn(`常駐規則總和 ${num(alwaysBytes)} bytes 已超過警告門檻 ${num(ALWAYS_WARN_AT)} bytes。`);
  }
  console.warn('');
  process.exit(0);
}

console.log(`全數健康：常駐規則還有 ${num(ALWAYS_WARN_AT - alwaysBytes)} bytes 才達警告線。`);
console.log('');
