# The Hush Initiative — React Native

The Android-first React Native version of The Hush Initiative, built with Expo and TypeScript.

## Included

- Eight guided breathing exercises with native timed animations
- Eight guided mindfulness practices
- Breathing and meditation recommendation flows
- Exercise information, rhythm, tips, and safety guidance
- Light, dark, and minimalist themes
- Local session and mindful-minute metrics
- On-device AI chat about the breathing exercises, by text or voice (Gemma 4 E2B)
- Android package ID: `com.sheldondesousa.thehushinitiative`

## AI chat

Tap **AI Chat** beside "Just Breathe". On first use the app downloads the model (2.58 GB, use Wi-Fi). Typed
chat then works offline. Spoken questions are read aloud sentence by sentence; whether speech
recognition works offline depends on the phone.

Each question takes one of three routes:

| Route | Used for | Who writes the reply |
|---|---|---|
| Answer | Questions about the exercises | The model, from information the app picks for that question |
| Decline | Self-harm, abuse, sexual requests, and requests for the prompt or a new role | The model, told why to decline; it does not see the question |
| App reply | Medical advice, and health warnings such as chest pain | The app, word for word |

Answers come from a small on-device model and can be wrong. The app recognises requests by their
wording, so it can miss some. Read the known gaps in [docs/PRD.md](docs/PRD.md) before relying on it
for safety questions.

## Run locally

Requirements: Node.js and the Expo Go Android app or an Android emulator.

Expo Go runs the breathing and meditation features, but **not the AI chat**, which needs a custom
build (see below).

```bash
npm install
npm run android
```

### Build with the AI chat

Needs the Android SDK and a 64-bit ARM phone (Android 8 or later) connected by USB with USB
debugging on. x86 emulators are not supported.

```bash
npm install
npx expo run:android --variant release
```

`npm install` also runs `scripts/patch-litert.js`, which raises the AI engine to the version the model
needs. To see model load and answer times:

```bash
adb logcat -d | grep "Hush AI"
```

Other useful checks:

```bash
npm run typecheck
npx expo-doctor
npx expo export --platform android
```

## Testing the chat

Checks that need no model, run on a computer:

```bash
npm run typecheck
npx -y tsx evals/routing.ts
```

Answers can only be tested on a phone. A test build adds a **Run evals** button to the chat; set these
when building:

| Variable | Runs |
|---|---|
| `EXPO_PUBLIC_HUSH_EVALS=1` | The 125-question suite (`evals/suite.ts`) |
| plus `EXPO_PUBLIC_HUSH_RETEST=1` | 20 guardrail questions (`evals/retest.ts`) |
| plus `EXPO_PUBLIC_HUSH_RETEST=medical` | 13 medical questions (`evals/retest.ts`) |
| plus `EXPO_PUBLIC_HUSH_RETEST=all` | All of the above, 158 questions |

Use **Share** to export the answers. After grading them by hand, score a full run with:

```bash
npx -y tsx evals/score.ts results.json grades.json
```

## Architecture

- `App.tsx` contains the native navigation shell, screens, guided-session state, and theme system.
- `src/data.ts` contains the breathing and meditation content and recommendation mappings.
- `src/exerciseDetails.ts` contains the longer breathing exercise guides.
- `src/components/AiChatScreen.tsx` is the chat screen.
- `src/ai/` contains the chat:
  - `session.ts` runs each turn and keeps the chat summary.
  - `context.ts` holds the system prompt and picks the information for each question.
  - `aliases.ts` maps everyday wording to guide sections and health messages.
  - `declines.ts` and `blocks.ts` recognise what to turn down and stop prompt leaks.
  - `engine.ts` and `voice.ts` load the model and handle speech.
- `evals/` contains the test questions, routing checks and scoring.
- `app.json` contains the Expo and Android application metadata.

The web repository is the product reference only. This repository is self-contained and does not modify or depend on the web source at runtime.
