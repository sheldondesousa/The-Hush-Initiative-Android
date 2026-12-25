# The Hush Initiative (Android): Product Requirements

Last updated: 25 December 2026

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
| 1 | An **AI** button beside "Just Breathe" opens the chat. Other screens are unchanged. | Done |
| 2 | Gemma 4 E2B runs on the phone; the model (2.58 GB, no account needed) downloads once. | Done |
| 3 | Typed questions, with starter questions. | Done |
| 4 | Spoken questions; the words appear in the text box to check before sending. | Done |
| 5 | Answers to spoken questions are read aloud, sentence by sentence; every answer has Listen/Stop. | Done |
| 6 | Answers come only from the app's exercise information. | Partial (see gaps) |
| 7 | Health and safety questions always include the relevant precaution. | Partial (see gaps) |

### How it works

- Engine: LiteRT-LM 0.20.1 through `react-native-litert-lm`, GPU with CPU fallback, 8192-token
  context, replies capped at 256 tokens.
- Prompt: a list of all eight breathing exercises, plus the full guide for up to two exercises named
  in the question, plus the previous question and answer (`src/ai/context.ts`).
- Voice: the phone's speech recognition (English, US) and text-to-speech.

### Known gaps

- A question that names no exercise gets no tips or precautions, including safety questions.
- Meditations and personalised timings are not sent to the model.
- The instruction to use only app information cannot be enforced; the model may use general knowledge.

### Not yet measured

- Model load time and answer speed (logged under `Hush AI`).
- Offline voice recognition.

## Summary of work

Merged in [pull request 10](https://github.com/sheldondesousa/The-Hush-Initiative-Android/pull/10).

- Added the AI button, chat screen, model download and loading, voice input and read-aloud.
- Fixed model loading: the library's memory check was skipped and its engine raised from 0.19.1 to
  0.20.1 (`scripts/patch-litert.js`), which the model requires.
- Fixed a launch crash caused by code shrinking (keep rules in `app.json`).
- Chat, voice and sentence-by-sentence reading were confirmed working on a phone.

## Build notes

- The AI chat needs a custom Android build; it does not run in Expo Go.
- Test builds are arm64 only, Android 8 or later, and signed with a debug key. A Play Store release
  needs its own signing key.

## Next

1. Send precautions with every question, and pick guides from needs such as "sleep" or "stress".
2. Measure load and answer times.
3. Decide whether chat should cover meditations.
