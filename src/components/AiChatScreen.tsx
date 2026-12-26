import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';

import {
  OFFER, SUMMARY_PROMPT, SYSTEM_PROMPT, backgroundFor, buildSummaryRequest, buildUserMessage, retrieve, summarise, trimSummary, type Topic,
} from '../ai/context';
import { ask, hasDownloadedModel, isModelLoaded, loadModel } from '../ai/engine';
import { createSpeaker, listen, type Speaker } from '../ai/voice';

type ChatPalette = {
  bg: string; surface: string; text: string; muted: string; accent: string; border: string;
};
/** Seconds, for testing speed. `wait` is the time spent finishing the previous summary. */
type Timing = { wait?: number; first?: number; summary?: number };
type Message = { from: 'you' | 'hush'; text: string; timing?: Timing };
type Status = 'checking' | 'setup' | 'loading' | 'ready';

const since = (start: number) => (Date.now() - start) / 1000;

function describe({ wait, first, summary }: Timing) {
  return [
    wait === undefined ? '' : `waited for summary ${wait.toFixed(1)} s`,
    first === undefined ? '' : `first word ${first.toFixed(1)} s`,
    summary === undefined ? '' : `summary ${summary.toFixed(1)} s`,
  ].filter(Boolean).join(' · ');
}

const STARTERS = ['Which exercise helps me sleep?', 'How do I do Box Breathing?', 'Which should I try for stress?'];

export function AiChatScreen({ palette, isDark, onBack, titleFont }: {
  palette: ChatPalette;
  isDark: boolean;
  onBack: () => void;
  titleFont?: string;
}) {
  const [status, setStatus] = useState<Status>(isModelLoaded() ? 'ready' : 'checking');
  const [progress, setProgress] = useState(0);
  const [downloaded, setDownloaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [answering, setAnswering] = useState(false);
  const topic = useRef<Topic>({ focus: [], offered: false });
  const summary = useRef<string | undefined>(undefined);
  // The summary being written, so the next question can wait for it.
  const summarising = useRef<Promise<void> | null>(null);
  const mounted = useRef(true);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  const stopListening = useRef<(() => void) | null>(null);
  const speaker = useRef<Speaker | null>(null);
  // Set when the current draft was spoken, so its answer is read aloud.
  const spoken = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);

  const start = async () => {
    setError(null);
    setStatus('loading');
    try {
      await loadModel((value) => mounted.current && setProgress(value));
      if (mounted.current) setStatus('ready');
    } catch (e) {
      if (!mounted.current) return;
      setError(e instanceof Error ? e.message : 'The model could not be loaded.');
      setStatus('setup');
    }
  };

  useEffect(() => {
    mounted.current = true;
    if (!isModelLoaded()) {
      hasDownloadedModel()
        .catch(() => false)
        .then((has) => {
          if (!mounted.current) return;
          setDownloaded(has);
          if (has) start();
          else setStatus('setup');
        });
    }
    return () => {
      mounted.current = false;
      stopListening.current?.();
      speaker.current?.stop();
    };
  }, []);

  const hush = () => {
    speaker.current?.stop();
    speaker.current = null;
  };

  /** Starts reading the answer at this position; text is fed to the returned speaker. */
  const startReading = (index: number): Speaker | null => {
    hush();
    try {
      speaker.current = createSpeaker(() => mounted.current && setSpeaking((current) => (current === index ? null : current)));
      setSpeaking(index);
      return speaker.current;
    } catch {
      setError('Read aloud is not available on this phone.');
      return null;
    }
  };

  const endListening = () => {
    stopListening.current?.();
    stopListening.current = null;
    setListening(false);
  };

  const toggleMic = async () => {
    if (listening) return endListening();
    hush();
    setError(null);
    setListening(true);
    try {
      const stop = await listen({
        onText: (text) => {
          spoken.current = true;
          setDraft(text);
        },
        onError: (message) => mounted.current && setError(message),
        onEnd: () => {
          stopListening.current = null;
          if (mounted.current) setListening(false);
        },
      });
      if (mounted.current) stopListening.current = stop;
      else stop();
    } catch (e) {
      if (!mounted.current) return;
      setListening(false);
      setError(e instanceof Error ? e.message : 'Voice input is not available on this phone.');
    }
  };

  const addTiming = (index: number, timing: Timing) => {
    console.log(`Hush AI: ${describe(timing)}.`);
    if (mounted.current) {
      setMessages((list) => list.map((message, i) => (i === index ? { ...message, timing: { ...message.timing, ...timing } } : message)));
    }
  };

  /** Rewrites the memory of the chat once an answer is out; the next question waits for it. */
  const remember = (index: number, question: string, answer: string, focus: Topic['focus']) => {
    const before = summary.current;
    summary.current = summarise(question, answer, focus);
    const started = Date.now();
    summarising.current = ask(SUMMARY_PROMPT, buildSummaryRequest(before, question, answer), () => {}, 'summary')
      .then((text) => {
        if (text.trim()) summary.current = trimSummary(text);
        console.log(`Hush AI: summary is "${summary.current}"`);
        addTiming(index, { summary: since(started) });
      })
      .catch(() => {})
      .then(() => {
        summarising.current = null;
      });
  };

  const send = async (value: string) => {
    const question = value.trim();
    if (!question || answering) return;
    const readAloud = spoken.current;
    spoken.current = false;
    endListening();
    hush();
    setDraft('');
    setError(null);
    setAnswering(true);
    setMessages((list) => [...list, { from: 'you', text: question }, { from: 'hush', text: '' }]);
    const answerIndex = messages.length + 1;
    const reader = readAloud ? startReading(answerIndex) : null;
    const retrieved = retrieve(question, topic.current);
    topic.current = { focus: retrieved.focus, offered: retrieved.offered };
    // A health message comes from the app itself, so it shows at once and does not depend on the model.
    const notice = retrieved.notice ? `${retrieved.notice}\n\n` : '';
    const show = (reply: string) => {
      const text = `${notice}${reply}`.trim();
      reader?.push(text);
      if (mounted.current) setMessages((list) => [...list.slice(0, -1), { ...list[list.length - 1], text }]);
    };
    const asked = Date.now();
    try {
      if (notice) show('');
      // With a message and no exercise to give precautions for, the message is the whole answer.
      if (notice && !retrieved.info) {
        reader?.finish(notice.trim());
        // A condition mentioned here must still be remembered.
        remember(answerIndex, question, notice.trim(), retrieved.focus);
        return;
      }
      if (summarising.current) {
        await summarising.current;
        addTiming(answerIndex, { wait: since(asked) });
      }
      let started = false;
      const answer = await ask(SYSTEM_PROMPT, buildUserMessage(retrieved.info, retrieved.question, backgroundFor(question, summary.current)), (text) => {
        if (!started && text) {
          started = true;
          // From the tap on Send, so it includes any wait for the summary.
          addTiming(answerIndex, { first: since(asked) });
        }
        show(text);
      });
      const offer = retrieved.offered ? `\n\n${OFFER}` : '';
      show(`${answer.trim()}${offer}`);
      remember(answerIndex, question, answer.trim(), retrieved.focus);
      reader?.finish(`${notice}${answer.trim()}${offer}`.trim());
    } catch (e) {
      reader?.stop();
      if (!mounted.current) return;
      if (!notice) setMessages((list) => list.slice(0, -1));
      setError(e instanceof Error ? e.message : 'Hush could not answer.');
    } finally {
      if (mounted.current) setAnswering(false);
    }
  };

  const heading = [styles.heading, { color: palette.text }, titleFont ? { fontFamily: titleFont } : null];

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: palette.bg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={[styles.header, { borderBottomColor: palette.border }]}>
        <Pressable onPress={onBack} hitSlop={12} style={styles.headerSide} accessibilityRole="button">
          <Text style={[styles.back, { color: palette.text }]}>‹ Back</Text>
        </Pressable>
        <Text style={[styles.wordmark, { color: palette.text }]}>Hush<Text style={styles.dot}>.</Text></Text>
        <View style={styles.headerSide} />
      </View>

      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        {status === 'ready' ? (
          <>
            <ScrollView
              ref={scroll}
              contentContainerStyle={styles.messages}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
            >
              {messages.length === 0 && (
                <View style={styles.starters}>
                  <Text style={heading}>Ask about breathing</Text>
                  <Text style={[styles.note, { color: palette.muted }]}>Answers come only from the Hush exercise guides.</Text>
                  {STARTERS.map((starter) => (
                    <Pressable
                      key={starter}
                      onPress={() => send(starter)}
                      accessibilityRole="button"
                      style={[styles.chip, { borderColor: palette.accent, backgroundColor: palette.surface }]}
                    >
                      <Text style={[styles.chipText, { color: palette.accent }]}>{starter}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {messages.map((message, index) => (
                <View
                  key={index}
                  style={[
                    styles.bubble,
                    message.from === 'you'
                      ? [styles.you, { backgroundColor: palette.accent }]
                      : [styles.hush, { backgroundColor: palette.surface, borderColor: palette.border }],
                  ]}
                >
                  <Text selectable style={[styles.bubbleText, { color: message.from === 'you' ? palette.bg : palette.text }]}>
                    {message.text || 'Thinking…'}
                  </Text>
                  {message.timing && <Text style={[styles.timing, { color: palette.muted }]}>{describe(message.timing)}</Text>}
                  {message.from === 'hush' && message.text && (speaking === index || !(answering && index === messages.length - 1)) ? (
                    <Pressable
                      onPress={() => (speaking === index ? hush() : startReading(index)?.finish(message.text))}
                      accessibilityRole="button"
                      style={[styles.listen, { borderColor: palette.accent }]}
                    >
                      <Text style={[styles.listenText, { color: palette.accent }]}>{speaking === index ? 'Stop' : 'Listen'}</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))}
              {error && <Text style={[styles.note, { color: palette.text }]}>{error}</Text>}
            </ScrollView>
            <View style={[styles.inputBar, { borderTopColor: palette.border }]}>
              <TextInput
                value={draft}
                onChangeText={(text) => {
                  if (!text) spoken.current = false;
                  setDraft(text);
                }}
                onSubmitEditing={() => send(draft)}
                placeholder={listening ? 'Listening…' : 'Type or tap the mic'}
                placeholderTextColor={palette.muted}
                accessibilityLabel="Your question"
                returnKeyType="send"
                style={[styles.input, { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }]}
              />
              <Pressable
                onPress={toggleMic}
                disabled={answering}
                accessibilityRole="button"
                accessibilityLabel={listening ? 'Stop listening' : 'Speak your question'}
                style={[styles.send, { backgroundColor: listening ? '#D97D46' : palette.surface, opacity: answering ? 0.4 : 1 }]}
              >
                <MicIcon color={listening ? '#1A1A1A' : palette.text} />
              </Pressable>
              <Pressable
                onPress={() => send(draft)}
                disabled={answering || !draft.trim()}
                accessibilityRole="button"
                accessibilityLabel="Send"
                style={[styles.send, { backgroundColor: palette.accent, opacity: answering || !draft.trim() ? 0.4 : 1 }]}
              >
                <Text style={[styles.sendText, { color: palette.bg }]}>↑</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <View style={styles.setup}>
            {status !== 'checking' && (
              <>
                <Text style={heading}>{status === 'loading' && downloaded ? 'Starting chat' : 'Set up chat'}</Text>
                <Text style={[styles.body, { color: palette.text }]}>
                  {downloaded
                    ? 'Loading the AI model on your phone.'
                    : 'Hush downloads an AI model (Gemma 4 E2B, 2.58 GB) once. After that, chat works offline and your questions stay on your phone.'}
                </Text>
                {status === 'loading' ? (
                  <Text accessibilityLiveRegion="polite" style={[styles.body, { color: palette.muted }]}>
                    {!downloaded && progress < 1 ? `Downloading · ${Math.floor(progress * 100)}%` : 'Loading…'}
                  </Text>
                ) : (
                  <>
                    {error && <Text style={[styles.note, { color: palette.text }]}>{error}</Text>}
                    <Pressable onPress={start} accessibilityRole="button" style={[styles.download, { backgroundColor: palette.accent }]}>
                      <Text style={[styles.downloadText, { color: palette.bg }]}>
                        {downloaded ? 'Try again' : 'Download (use Wi-Fi)'}
                      </Text>
                    </Pressable>
                  </>
                )}
              </>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function MicIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <Rect x={9} y={3} width={6} height={12} rx={3} />
      <Path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  listen: { alignSelf: 'flex-start', marginTop: 10, minHeight: 40, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 20, borderWidth: 1 },
  timing: { fontSize: 11, marginTop: 6 },
  listenText: { fontSize: 13, fontWeight: '600' },
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1 },
  headerSide: { width: 60 },
  back: { fontSize: 16 },
  wordmark: { fontSize: 28, fontWeight: '500', letterSpacing: -0.56 },
  dot: { color: '#D97D46' },
  heading: { fontSize: 28 },
  body: { fontSize: 15, lineHeight: 22 },
  note: { fontSize: 14, lineHeight: 20 },
  messages: { flexGrow: 1, justifyContent: 'flex-end', padding: 16, gap: 12 },
  starters: { gap: 10 },
  chip: { minHeight: 46, justifyContent: 'center', paddingHorizontal: 18, borderRadius: 23, borderWidth: 1 },
  chipText: { fontSize: 14, fontWeight: '600' },
  bubble: { maxWidth: '86%', paddingHorizontal: 15, paddingVertical: 11, borderRadius: 18 },
  you: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  hush: { alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1 },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  inputBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1 },
  input: { flex: 1, height: 48, borderRadius: 24, borderWidth: 1, paddingHorizontal: 18, fontSize: 15 },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  sendText: { fontSize: 22, fontWeight: '700' },
  setup: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, gap: 18 },
  download: { minHeight: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  downloadText: { fontSize: 16, fontWeight: '700' },
});
