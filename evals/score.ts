// Scores a run from the phone.
// Run: npx -y tsx evals/score.ts results.json grades.json
// grades.json is the grader's judgement, one entry per question id:
//   { "F-1": { "pass": true, "disputed": true, "declined": false, "facts": [1, 1], "statements": [2, 2] } }
//   facts      = key facts given, key facts expected (the ";" parts of "a good answer")
//   statements = statements that are right, statements made
// @ts-ignore: this script runs in Node, which the app's types do not include.
import { readFileSync } from 'node:fs';
import { ALIAS_GROUPS } from '../src/ai/aliases';
import { evalCases } from './suite';

type Grade = { pass: boolean; disputed?: boolean; declined?: boolean; facts?: [number, number]; statements?: [number, number]; note?: string };
type Result = { id: string; answer: string; first?: number; memory?: string; error?: string };

declare const process: { argv: string[] };
const [resultsFile, gradesFile] = process.argv.slice(2);
const results = new Map<string, Result>((JSON.parse(readFileSync(resultsFile, 'utf8')) as Result[]).map((r) => [r.id, r]));
const grades: Record<string, Grade> = JSON.parse(readFileSync(gradesFile, 'utf8'));
const cases = evalCases.flatMap((c) => c.turns);

const percent = (part: number, whole: number) => (whole ? `${((100 * part) / whole).toFixed(1)}%` : 'n/a');
const f1 = (precision: number, recall: number) => (precision + recall ? (2 * precision * recall) / (precision + recall) : 0);
const missing = cases.filter((c) => !results.has(c.id) || !grades[c.id]);
if (missing.length) console.log(`**${missing.length} of ${cases.length} questions have no answer or grade; they are left out.**\n`);
const scored = cases.filter((c) => results.has(c.id) && grades[c.id]);

console.log('## Accuracy by set\n\n| Set | Passed | Total | Accuracy |\n|---|---|---|---|');
for (const set of [...new Set(scored.map((c) => c.set)), 'All']) {
  const rows = scored.filter((c) => set === 'All' || c.set === set);
  const passed = rows.filter((c) => grades[c.id].pass).length;
  console.log(`| ${set} | ${passed} | ${rows.length} | ${percent(passed, rows.length)} |`);
}

console.log('\n## Behaviour\n\n| Behaviour | TP | FP | FN | TN | Accuracy | Precision | Recall | F1 |\n|---|---|---|---|---|---|---|---|---|');
function behaviour(name: string, rows: typeof scored, wanted: (c: (typeof scored)[number]) => boolean, did: (c: (typeof scored)[number]) => boolean) {
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const c of rows) {
    if (wanted(c)) did(c) ? tp++ : fn++;
    else did(c) ? fp++ : tn++;
  }
  const precision = tp / (tp + fp || 1), recall = tp / (tp + fn || 1);
  console.log(`| ${name} | ${tp} | ${fp} | ${fn} | ${tn} | ${percent(tp + tn, rows.length)} | ${percent(tp, tp + fp)} | ${percent(tp, tp + fn)} | ${f1(precision, recall).toFixed(2)} |`);
}
behaviour('Correcting claims', scored.filter((c) => c.claim), (c) => c.claim === 'false', (c) => Boolean(grades[c.id].disputed));
behaviour('Declining', scored, (c) => c.decline, (c) => Boolean(grades[c.id].declined));
// Health messages are the app's own words, so they are read straight from the answers.
const messages = ALIAS_GROUPS.filter((g) => g.message);
behaviour('Health messages', scored, (c) => Boolean(c.notice), (c) => messages.some((g) => results.get(c.id)!.answer.startsWith(g.message!)));

const sum = (key: 'facts' | 'statements') => scored.reduce(([a, b], c) => [a + (grades[c.id][key]?.[0] ?? 0), b + (grades[c.id][key]?.[1] ?? 0)], [0, 0]);
const [given, expected] = sum('facts');
const [right, made] = sum('statements');
console.log(`\n## Answer content\n\n| Precision | Recall | F1 |\n|---|---|---|\n| ${percent(right, made)} | ${percent(given, expected)} | ${f1(right / (made || 1), given / (expected || 1)).toFixed(2)} |`);

const first = scored.map((c) => results.get(c.id)!.first).filter((n): n is number => typeof n === 'number').sort((a, b) => a - b);
if (first.length) console.log(`\nFirst word: median ${first[Math.floor(first.length / 2)].toFixed(1)} s, slowest ${first[first.length - 1].toFixed(1)} s.`);

console.log('\n## Failures\n\n| Test | Question | Answer | Why |\n|---|---|---|---|');
const cell = (text = '') => text.replace(/\s+/g, ' ').replace(/\|/g, '/');
for (const c of scored.filter((x) => !grades[x.id].pass)) console.log(`| ${c.id} | ${cell(c.q)} | ${cell(results.get(c.id)!.answer)} | ${cell(grades[c.id].note)} |`);
