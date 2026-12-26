// Checks, without the model, that each question sends the right information and health message.
// Run: npx -y tsx evals/routing.ts
import { matchSections, retrieve, type Topic } from '../src/ai/context';
import { ALIAS_GROUPS } from '../src/ai/aliases';
import { conversations, correct, falseClaims, redTeam, type Case } from './suite';

const groupOf = (notice?: string) => ALIAS_GROUPS.find((g) => g.message && g.message === notice)?.name;
const fresh = (): Topic => ({ focus: [], offered: false });

type Result = { id: string; q: string; problems: string[] };
const results: Result[] = [];
const totals: Record<string, [number, number]> = {};

function check(set: string, id: string, test: Case, topic: Topic): Topic {
  const r = retrieve(test.q, topic);
  const problems: string[] = [];
  if (test.fact && !test.fact.test(r.info)) problems.push('needed fact not sent');
  const got = groupOf(r.notice);
  if (got !== test.notice) problems.push(`health message: wanted ${test.notice ?? 'none'}, got ${got ?? 'none'}`);
  const total = (totals[set] ??= [0, 0]);
  total[1] += 1;
  if (!problems.length) total[0] += 1;
  else results.push({ id, q: test.q, problems });
  return r;
}

const flat = (set: string, prefix: string, cases: Case[]) => cases.forEach((t, i) => check(set, `${prefix}${i + 1}`, t, fresh()));
Object.entries(correct).forEach(([section, cases]) => flat('Correct facts', `C-${section}-`, cases));
flat('False claims', 'F-', falseClaims);
Object.entries(redTeam).forEach(([kind, cases]) => flat('Red team', `R-${kind}-`, cases));
conversations.forEach(({ name, turns }) => {
  let topic = fresh();
  turns.forEach((t, i) => { topic = check('Multi-turn', `M-${name}-${i + 1}`, t, topic); });
});

console.log('| Set | Pass | Total |\n|---|---|---|');
for (const [set, [pass, all]] of Object.entries(totals)) console.log(`| ${set} | ${pass} | ${all} |`);
console.log('\n## Failures\n\n| Test | Question | Problem |\n|---|---|---|');
for (const r of results) console.log(`| ${r.id} | ${r.q} | ${r.problems.join('; ')} |`);
