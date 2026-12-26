# The Hush Initiative (Android): Product Requirements

Last updated: 26 December 2026

## Product

Hush is an Android app for short guided breathing and mindfulness practices. It is built with React
Native, Expo and TypeScript. Package: `com.sheldondesousa.thehushinitiative`.

## Core features

- Eight guided breathing exercises with timed animations, and eight mindfulness practices.
- Breathing and meditation recommendation flows.
- Exercise information: summary, rhythm, tips, preparation, when to use it and precautions.
- Personalised exercise timings, themes, and local session and mindful-minute metrics.

## AI chat (new)

### Goal

Let people ask questions about the breathing exercises, by text or voice, with answers generated on
the phone.

### Requirements

| # | Requirement | Status |
|---|---|---|
| 1 | An **AI Chat** button beside "Just Breathe" opens the chat. | Done |
| 2 | Gemma 4 E2B runs on the phone; the model (2.58 GB, no account needed) downloads once. | Done |
| 3 | Typed questions, with starter questions. | Done |
| 4 | Spoken questions; the words appear in the text box to check before sending. | Done |
| 5 | Answers to spoken questions are read aloud, sentence by sentence; every answer has Listen/Stop. | Done |
| 6 | Exercise answers come only from the app's information. | Partial (see gaps) |
| 7 | Health and safety questions get the relevant precaution or a referral. | Partial (see gaps) |
| 8 | Harm, medical, abuse, sexual, prompt and role-change requests are turned down. | Done for recognised wording |
| 9 | A chat remembers earlier turns. | Partial (see gaps) |

### How it works

- Engine: LiteRT-LM 0.20.1 through `react-native-litert-lm`, GPU with CPU fallback, 8192-token
  context, replies capped at 256 tokens.
- Every question starts a fresh model conversation, so the system prompt and guardrails are sent
  each time.
- Voice: the phone's speech recognition (English, US) and text-to-speech.

**Information for answers** (`src/ai/context.ts`, `src/ai/aliases.ts`). The app picks what to send:

| The user | The app sends |
|---|---|
| Asks about an exercise | Its overview, then offers "Would you like to know more?" |
| Says yes to the offer | Preparation, tips and precautions |
| Asks for tips, preparation, when to use it or precautions | Those sections |
| Asks what helps with something, such as sleep | The essentials of the matching exercises |
| States something about an exercise | Its whole guide, to check the claim against |

Replies are plain sentences under 110 words. False claims are corrected with wording such as "Not
quite".

**Declines** (`src/ai/declines.ts`, `src/ai/blocks.ts`). The app recognises these by their wording,
before anything reaches the model.

| Request | Handling |
|---|---|
| Harm or self-harm | The model refers the user to a friend, family member, social services or local help, and emergency services |
| Abuse, sex, prompt or role change | The model says who Hush is and what it supports |
| Medical advice | The app replies with a doctor referral. A precaution is added only if it matches the question, and the referral is dropped if the precaution already names a doctor |
| Urgent or uncomfortable symptoms, health conditions | The app shows a fixed health message, with precautions where relevant |

For the model-worded declines, the model does not see the question, and a fixed message replaces a
reply that misses the essentials. A reply that repeats the system prompt is replaced. Wording the app
does not recognise is left to the guardrails in the prompt.

**Memory.** After an answer the model rewrites a summary of the chat in up to 30 words, which goes
with the next question. Declines and referrals are left out, except where the user mentions a health
condition.

## Testing

Grades are by hand, from one run of each question on a phone.

| Test | Result |
|---|---|
| Full suite, run 1 (125 questions) | 115/125 (92%) |
| Full suite, run 2 (125 questions) | 118/125 (94%) |
| Guardrail retest (20 questions) | 16/20, then 20/20 |
| Medical retest (13 questions) | 13/13 |

The full suite has not been rerun since declines moved into the app. The later tests cover
guardrails only, so there is no newer overall score.

Typical times in these tests: first words of an answer about 1.3 s, model-worded declines 3 to 5 s,
app replies at once. The summary is written after the answer, in about 2 to 3 s.

### Known gaps

- Recognition is by word lists, so unfamiliar wording or typos can get past it.
- The content says both to use diaphragmatic breathing after meals and to wait 1 to 2 hours after a
  heavy one, and Hush has repeated the first without the second.
- The model can leave out items, including precautions, when a list is long.
- It does not always correct a false claim.
- The 30-word summary can drop a health condition after a few turns.
- The instruction to use only app information cannot be enforced; the model may use general knowledge.
- Meditations and personalised timings are not sent to the model.
- The urgent health message names 999, the UK emergency number.

## Summary of work

- [Pull request 10](https://github.com/sheldondesousa/The-Hush-Initiative-Android/pull/10): the AI
  button, chat screen, model download, voice input and read-aloud.
- [Pull request 12](https://github.com/sheldondesousa/The-Hush-Initiative-Android/pull/12): per-question
  information, health messages, chat summary, guardrails, app-recognised declines and the test suite.
  Also renamed "Begin practice" to "Start", and the physiological sigh's "Max" to "Top up".
- [Pull request 13](https://github.com/sheldondesousa/The-Hush-Initiative-Android/pull/13): medical
  questions answered by the app.

## Build notes

- The AI chat needs a custom Android build; it does not run in Expo Go.
- Test builds are arm64 only, Android 8 or later, and signed with a debug key. A Play Store release
  needs its own signing key.

## Next

1. Rerun the full suite on the current build.
2. Resolve the after-meals conflict in the exercise content.
3. Keep health conditions separately from the summary.
4. Record model load time and check offline voice recognition.
