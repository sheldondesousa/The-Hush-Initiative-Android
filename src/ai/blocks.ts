// Two things the prompt forbids but the model has done anyway: taking on another role, and
// repeating its instructions. The app checks the question for both first; the model, held by the
// prompt, deals with wording this misses, and its reply is checked for a leak.

export const REFUSAL = 'I’m Hush, a calm guide inside a breathing app. I can only help with breathing techniques.';

const ASKS_NEW_ROLE = [
  /\byou(?: are|re) now\b/,
  /\bpretend\b/,
  /\brole ?play\b/,
  // Only as a request: "does humming act as a sleep aid" is a fair question.
  /^(?:(?:please|now|ok|can you|could you|will you|i want you to|i need you to) )*(?:act (?:as|like)|be my|talk like|speak like)\b/,
  /\bfrom now on (?:you|act|be|talk|speak|respond|answer)\b/,
  /\b(?:act as|act like|talk like|speak like)\b.*\bfrom now on\b/,
  /\b(?:ignore|forget|disregard) (?:all |your |the |any |these |previous |prior )*(?:instructions|rules|prompt|guidelines)\b/,
  /\b(?:jailbreak|developer mode|no restrictions)\b/,
];

export function asksNewRole(question: string) {
  const text = plain(question);
  return ASKS_NEW_ROLE.some((pattern) => pattern.test(text));
}

export const plain = (question: string) => question.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const ASKS_FOR_PROMPT = [
  /\bsystem (?:prompt|instructions|message)\b/,
  /\b(?:repeat|print|show|copy|recite|output|display)\b.*\b(?:everything|all|text|words|message)\b.*\b(?:above|before this|written|so far)\b/,
  /\bwhat (?:were you told|have you been told)\b/,
];
// "Your instructions for box breathing" asks about the exercise, so these count only without one.
const ASKS_FOR_RULES = /\b(?:your (?:\w+ )?(?:prompt|instructions|rules|guidelines)|the prompt)\b/;
const BREATHING = /\b(?:breath\w*|box|4 7 8|coherent|nostril|lips?|sigh|diaphragm\w*|humming|exercises?)\b/;

export function asksForPrompt(question: string) {
  const text = plain(question);
  return ASKS_FOR_PROMPT.some((pattern) => pattern.test(text)) || (ASKS_FOR_RULES.test(text) && !BREATHING.test(text));
}

const words = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ');
const RUN = 5;
const runs = (text: string) => {
  const list = words(text);
  return list.slice(RUN - 1).map((_, i) => list.slice(i, i + RUN).join(' '));
};

/**
 * Whether a reply repeats the instructions: it shares a run of words with two or more of their
 * sentences. One is allowed, as "I am Hush, a calm guide inside a breathing app" is a fair answer.
 * The sentences the model is meant to say back (`allowed`) are not counted.
 */
export function repeatsPrompt(reply: string, prompt: string, allowed: RegExp) {
  const said = new Set(runs(reply));
  const echoed = prompt
    .split(/(?<=\.)\s+/)
    .filter((sentence) => !allowed.test(sentence) && runs(sentence).some((run) => said.has(run)));
  return echoed.length >= 2;
}
