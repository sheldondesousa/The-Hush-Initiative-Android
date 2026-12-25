import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { buildSystemPrompt, matchExercises } from '../ai/context';
import { ask, hasDownloadedModel, isModelLoaded, loadModel } from '../ai/engine';
import type { Exercise } from '../data';

type ChatPalette = {
  bg: string; surface: string; text: string; muted: string; accent: string; border: string;
};
type Message = { from: 'you' | 'hush'; text: string };
type Status = 'checking' | 'setup' | 'loading' | 'ready';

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
  const focus = useRef<Exercise[]>([]);
  const previous = useRef<{ question: string; answer: string } | undefined>(undefined);
  const mounted = useRef(true);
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
    return () => { mounted.current = false; };
  }, []);

  const send = async (value: string) => {
    const question = value.trim();
    if (!question || answering) return;
    setDraft('');
    setError(null);
    setAnswering(true);
    setMessages((list) => [...list, { from: 'you', text: question }, { from: 'hush', text: '' }]);
    const show = (text: string) => {
      if (mounted.current) setMessages((list) => [...list.slice(0, -1), { from: 'hush', text }]);
    };
    // A follow-up such as "is it safe?" keeps the exercise from the last question.
    const named = matchExercises(question);
    if (named.length) focus.current = named;
    try {
      const answer = await ask(buildSystemPrompt(focus.current, previous.current), question, show);
      show(answer.trim());
      previous.current = { question, answer: answer.trim() };
    } catch (e) {
      if (!mounted.current) return;
      setMessages((list) => list.slice(0, -1));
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
                </View>
              ))}
              {error && <Text style={[styles.note, { color: palette.text }]}>{error}</Text>}
            </ScrollView>
            <View style={[styles.inputBar, { borderTopColor: palette.border }]}>
              <TextInput
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={() => send(draft)}
                placeholder="Ask about an exercise"
                placeholderTextColor={palette.muted}
                accessibilityLabel="Your question"
                returnKeyType="send"
                style={[styles.input, { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }]}
              />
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

const styles = StyleSheet.create({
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
