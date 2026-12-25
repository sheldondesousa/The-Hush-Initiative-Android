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

export function speak(text: string, onDone: () => void) {
  const plain = text.replace(/[*_#`]/g, '');
  speech().stop();
  speech().speak(plain, { onDone, onStopped: onDone, onError: onDone });
}

export function stopSpeaking() {
  try {
    speech().stop();
  } catch {
    // No speech module in this build, so nothing is playing.
  }
}
