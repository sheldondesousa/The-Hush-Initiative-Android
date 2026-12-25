// The on-device model is native only. This keeps the web preview building.
export const isModelLoaded = () => false;
export const hasDownloadedModel = async () => false;
export const loadModel = async (_onProgress: (progress: number) => void): Promise<void> => {
  throw new Error('AI chat runs only in the installed Hush app.');
};
export const ask = async (_systemPrompt: string, _question: string, _onText: (text: string) => void): Promise<string> => {
  throw new Error('AI chat runs only in the installed Hush app.');
};
