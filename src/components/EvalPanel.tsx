// Test builds only: runs the eval suite on the phone and shares the answers for grading.
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';

import { medical, retest } from '../../evals/retest';
import { evalCases } from '../../evals/suite';
import { createChat, type Timing } from '../ai/session';

// A retest build runs one short set instead, or "all": the full suite and then both short sets.
// Each is saved apart from a plain full run.
const single = (set: typeof retest) => set.map(([id, q]) => ({ turns: [{ id, q }] }));
const SETS: Record<string, { turns: { id: string; q: string }[] }[]> = {
  '1': single(retest),
  medical: single(medical),
  all: [...evalCases, ...single(retest), ...single(medical)],
};
const SET = process.env.EXPO_PUBLIC_HUSH_RETEST ?? '';
const CASES = SETS[SET] ?? evalCases;
const KEY = SETS[SET] ? `hush.retest-results.${SET}` : 'hush.eval-results.v1';
type Result = { id: string; q: string; answer: string; memory?: string; error?: string } & Timing;

export function EvalPanel({ color, muted }: { color: string; muted: string }) {
  const [results, setResults] = useState<Result[]>([]);
  const [running, setRunning] = useState(false);
  const stop = useRef(false);
  const total = CASES.reduce((sum, item) => sum + item.turns.length, 0);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((saved) => saved && setResults(JSON.parse(saved)));
    return () => {
      stop.current = true;
    };
  }, []);

  /** Carries on from the last finished conversation, so a run can be stopped and resumed. */
  const run = async () => {
    stop.current = false;
    setRunning(true);
    const done = [...results];
    for (const conversation of CASES) {
      if (stop.current) break;
      if (conversation.turns.every((turn) => done.some((result) => result.id === turn.id))) continue;
      const chat = createChat();
      const batch: Result[] = [];
      for (const turn of conversation.turns) {
        if (stop.current) break;
        const result: Result = { id: turn.id, q: turn.q, answer: '' };
        try {
          const reply = await chat.send(turn.q, { onTiming: (timing) => Object.assign(result, timing) });
          result.answer = reply.text;
          result.memory = await reply.remembered;
        } catch (error) {
          result.error = String(error);
        }
        // Also in logcat, as a backup to the share button.
        console.log(`Hush EVAL ${JSON.stringify(result)}`);
        batch.push(result);
      }
      // A half-finished conversation is run again from the start.
      if (batch.length < conversation.turns.length) break;
      done.push(...batch);
      setResults([...done]);
      await AsyncStorage.setItem(KEY, JSON.stringify(done));
    }
    setRunning(false);
  };

  const button = (label: string, onPress: () => void) => (
    <Pressable onPress={onPress} accessibilityRole="button" style={[styles.button, { borderColor: color }]}>
      <Text style={{ color }}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.panel}>
      <Text style={{ color: muted }}>Evals: {results.length} of {total} answered{running ? ', running...' : ''}</Text>
      {running
        ? button('Stop', () => { stop.current = true; })
        : button(results.length ? 'Resume evals' : 'Run evals', run)}
      {!running && results.length > 0 && button('Share results', () => Share.share({ message: JSON.stringify(results) }))}
      {!running && results.length > 0 && button('Clear results', () => { setResults([]); AsyncStorage.removeItem(KEY); })}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { marginTop: 24, gap: 8 },
  button: { borderWidth: 1, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 14, alignSelf: 'flex-start' },
});
