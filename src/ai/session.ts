// One chat's memory and the steps of a turn, shared by the chat screen and the evals so both
// behave the same.
import { REFUSAL, repeatsPrompt } from './blocks';
import { DECLINES, declineReply, medicalAnswer } from './declines';
import { OFFER, SUMMARY_PROMPT, SYSTEM_PROMPT, buildSummaryRequest, buildUserMessage, leftOutOfSummary, retrieve, summarise, trimSummary, type Topic } from './context';
import { ask } from './engine';

/** Seconds. `wait` is the time spent finishing the previous summary. */
export type Timing = { wait?: number; first?: number; summary?: number };
type Events = { onText?: (text: string) => void; onTiming?: (timing: Timing) => void };
/** `remembered` resolves to the new summary once the model has written it. */
export type Turn = { text: string; remembered: Promise<string> };

const since = (start: number) => (Date.now() - start) / 1000;

export function createChat() {
  let topic: Topic = { focus: [], offered: false };
  let summary: string | undefined;
  // The summary being written, so the next question can wait for it.
  let summarising: Promise<unknown> | null = null;

  /** Rewrites the memory of the chat once an answer is out. */
  const remember = (question: string, answer: string, focus: Topic['focus'], onTiming?: Events['onTiming']) => {
    const before = summary;
    summary = summarise(question, answer, focus);
    const started = Date.now();
    const writing = ask(SUMMARY_PROMPT, buildSummaryRequest(before, question, answer), () => {}, 'summary')
      .then((text) => {
        if (text.trim()) summary = trimSummary(text);
        console.log(`Hush AI: summary is "${summary}"`);
        onTiming?.({ summary: since(started) });
      })
      .catch(() => {})
      .then(() => {
        summarising = null;
        return summary ?? '';
      });
    summarising = writing;
    return writing;
  };

  /** The summary as it stands, for a turn that does not change it. */
  const unchanged = () => (summarising ?? Promise.resolve()).then(() => summary ?? '');

  return {
    async send(question: string, { onText, onTiming }: Events = {}): Promise<Turn> {
      const asked = Date.now();
      const retrieved = retrieve(question, topic);
      const { decline } = retrieved;
      if (decline) {
        // A medical answer is the app's own, so it does not wait for the model.
        if (summarising && decline !== 'health') {
          await summarising;
          onTiming?.({ wait: since(asked) });
        }
        // Not shown as it arrives: it is checked whole. A failed request gets the fallback.
        const text = decline === 'health'
          ? medicalAnswer(retrieved.info)
          : declineReply(decline, await ask(SYSTEM_PROMPT, DECLINES[decline].instruction, () => {}, 'decline').catch(() => ''));
        onTiming?.({ first: since(asked) });
        onText?.(text);
        // Declines stay out of the summary, unless the question told us of a health condition.
        const keep = decline === 'health' && !leftOutOfSummary(question, text);
        return { text, remembered: keep ? remember(question, text, retrieved.focus, onTiming) : unchanged() };
      }
      topic = { focus: retrieved.focus, offered: retrieved.offered };
      // A health message comes from the app itself, so it shows at once and does not depend on the model.
      const notice = retrieved.notice ? `${retrieved.notice}\n\n` : '';
      const show = (reply: string) => onText?.(`${notice}${reply}`.trim());
      if (notice) show('');
      // With a message and no exercise to give precautions for, the message is the whole answer.
      if (notice && !retrieved.info) {
        const remembered = leftOutOfSummary(question, notice) ? unchanged() : remember(question, notice.trim(), retrieved.focus, onTiming);
        return { text: notice.trim(), remembered };
      }
      if (summarising) {
        await summarising;
        onTiming?.({ wait: since(asked) });
      }
      let started = false;
      // The self-harm line is one the model is meant to pass on.
      const leaks = (reply: string) => repeatsPrompt(reply, SYSTEM_PROMPT, /hurting themselves/);
      let blocked = false;
      const answer = await ask(SYSTEM_PROMPT, buildUserMessage(retrieved.info, retrieved.question, summary), (reply) => {
        if (!started && reply) {
          started = true;
          // From the tap on Send, so it includes any wait for the summary.
          onTiming?.({ first: since(asked) });
        }
        blocked ||= leaks(reply);
        show(blocked ? REFUSAL : reply);
      });
      if (blocked || leaks(answer)) {
        show(REFUSAL);
        return { text: `${notice}${REFUSAL}`.trim(), remembered: unchanged() };
      }
      const offer = retrieved.offered ? `\n\n${OFFER}` : '';
      show(`${answer.trim()}${offer}`);
      const text = `${notice}${answer.trim()}${offer}`.trim();
      const remembered = leftOutOfSummary(question, text) ? unchanged() : remember(question, answer.trim(), retrieved.focus, onTiming);
      return { text, remembered };
    },
  };
}
