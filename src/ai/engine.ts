import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LiteRTLMInstance } from 'react-native-litert-lm';

const DOWNLOADED_KEY = 'hush.ai-model-downloaded.v1';

// One engine for the whole app session: loading it takes a while.
let model: LiteRTLMInstance | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<(progress: number) => void>();

const seconds = (since: number) => `${((Date.now() - since) / 1000).toFixed(1)} s`;

export const isModelLoaded = () => model !== null;

export async function hasDownloadedModel() {
  return (await AsyncStorage.getItem(DOWNLOADED_KEY)) === 'true';
}

/** Downloads the model on first use, then loads it. */
export function loadModel(onProgress: (progress: number) => void): Promise<void> {
  if (model) return Promise.resolve();
  listeners.add(onProgress);
  loading ??= (async () => {
    // Required here, not at the top, so Expo Go (without the native code) still opens the app.
    const litert = require('react-native-litert-lm') as typeof import('react-native-litert-lm');
    const instance = litert.createLLM();
    // Same approach as UnCork: GPU first, then CPU. forceLoad skips the library's memory
    // estimate, which refuses this model on phones that can in fact run it.
    const load = (backend: 'gpu' | 'cpu') => instance.loadModel(
      litert.GEMMA_4_E2B_IT,
      { backend, forceLoad: true, maxContextTokens: 8192, maxOutputTokens: 256 },
      (progress) => listeners.forEach((listener) => listener(progress)),
    );
    const started = Date.now();
    let backend = 'GPU';
    try {
      // The time includes the download on the first run.
      await load('gpu').catch((error) => {
        console.warn('Hush AI: GPU load failed, trying CPU.', String(error));
        backend = 'CPU';
        return load('cpu');
      });
      console.log(`Hush AI: model loaded on ${backend} in ${seconds(started)}.`);
    } catch (error) {
      console.warn('Hush AI: model load failed.', String(error));
      instance.close();
      throw error;
    }
    model = instance;
    await AsyncStorage.setItem(DOWNLOADED_KEY, 'true');
  })().finally(() => {
    loading = null;
    listeners.clear();
  });
  return loading;
}

// The model holds one conversation at a time, so requests take turns.
let turn: Promise<unknown> = Promise.resolve();

export function ask(systemPrompt: string, question: string, onText: (text: string) => void, label = 'answer') {
  const run = turn.then(async () => {
    if (!model) throw new Error('The model is not loaded.');
    model.resetConversation(undefined, systemPrompt);
    let text = '';
    const started = Date.now();
    const reply = await model.execute([{ type: 'text', text: question }], (token) => {
      if (!text && token) console.log(`Hush AI: ${label}, first words after ${seconds(started)}.`);
      text += token;
      onText(text);
    });
    console.log(`Hush AI: ${label} finished after ${seconds(started)}.`);
    return reply;
  });
  turn = run.catch(() => undefined);
  return run;
}
