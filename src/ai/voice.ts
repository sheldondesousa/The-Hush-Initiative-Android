// Speech in and out, using the phone's own recognizer and voice.
// Required inside functions so Expo Go (without the native code) still opens the app.
type Recognition = typeof import('expo-speech-recognition');
type Speech = typeof import('expo-speech');

const recognition = () => (require('expo-speech-recognition') as Recognition).ExpoSpeechRecognitionModule;
const speech = () => require('expo-speech') as Speech;

export type ListenHandlers = {
  onText: (text: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
};

/** Starts listening and returns a function that stops it and detaches the handlers. */
export async function listen({ onText, onError, onEnd }: ListenHandlers): Promise<() => void> {
  const module = recognition();
  const permission = await module.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Allow microphone access to speak your question.');

  const subscriptions = [
    module.addListener('result', (event) => onText(event.results[0]?.transcript ?? '')),
    module.addListener('error', (event) => {
      if (event.error !== 'aborted') onError(event.error === 'no-speech' ? 'I did not catch that. Try again.' : `Voice input failed (${event.error}).`);
    }),
    module.addListener('end', () => {
      detach();
      onEnd();
    }),
  ];
  const detach = () => subscriptions.splice(0).forEach((subscription) => subscription.remove());

  module.start({ lang: 'en-US', interimResults: true });
  return () => {
    detach();
    module.abort();
  };
}

export type Speaker = {
  /** Pass the answer as written so far: each newly completed sentence is queued. */
  push: (text: string) => void;
  /** Pass the whole answer: queues what is left, then calls onDone when the reading ends. */
  finish: (text: string) => void;
  stop: () => void;
};

export function createSpeaker(onDone: () => void): Speaker {
  const engine = speech();
  engine.stop();
  let read = 0; // characters already queued
  let waiting = 0; // sentences queued and not yet spoken
  let complete = false;
  let stopped = false;

  const settle = () => {
    if (!stopped && complete && waiting === 0) {
      stopped = true;
      onDone();
    }
  };
  const say = (part: string) => {
    const plain = part.replace(/[*_#`]/g, '').trim();
    if (!plain) return;
    waiting += 1;
    const next = () => {
      waiting -= 1;
      settle();
    };
    // The phone's voice plays queued sentences in order.
    engine.speak(plain, { onDone: next, onStopped: next, onError: next });
  };

  return {
    push(text) {
      if (stopped) return;
      const rest = text.trimStart().slice(read);
      // A sentence is complete once something follows its punctuation, so "4.5" is not split.
      const match = rest.match(/^[\s\S]*[.!?]["')\]]?(?=\s)/);
      if (!match) return;
      read += match[0].length;
      say(match[0]);
    },
    finish(text) {
      if (stopped) return;
      say(text.trimStart().slice(read));
      complete = true;
      settle();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      engine.stop();
      onDone();
    },
  };
}
