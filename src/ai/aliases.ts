// The words a user might use to ask for each section of an exercise's guide.
// Each entry matches from the start of a word, so "prepar" covers "prepare" and "preparation".
export const SECTION_ALIASES: Record<string, string[]> = {
  tips: [
    'tips?\\b', 'advice', 'pointers?\\b', 'mistakes?\\b', 'improve', 'get better at', 'do it (better|properly|correctly)',
    'beginner', 'struggl', 'difficult', 'too (hard|long|fast|slow)', "(can't|cannot) hold", 'how long should i hold',
  ],
  preparation: [
    'prepar', 'get(ting)? ready', 'set(ting)? ?up', 'before (i |you )?(start|begin)', 'how (do|should) i (sit|start|begin)',
    'posture', 'position', 'sit(ting)?\\b', 'l(ie|ying) down', 'where should i',
  ],
  when: [
    'try this when', 'when (should|to|can|do|would|is)\\b', 'what time', 'best time', 'good time',
    'situations?\\b', 'occasions?\\b',
  ],
  precautions: [
    'precaution', 'caution', 'safe', 'unsafe', 'risk', 'danger', 'warning', 'side effect', 'harm', 'health',
    'avoid', 'should(n\'t| not)', 'is it (ok|okay|alright)', 'can i (do|try|use) (it|this|that)? ?(if|while|when|with)',
    'dizz', 'light.?headed', 'faint', 'numb', 'tingl', 'headache', 'nause', 'chest (pain|tight)', 'short(ness)? of breath',
    'uncomfortable', 'hurts?\\b', 'pain\\b',
    'pregnan', 'asthma', 'copd', 'lung', 'epilep', 'seizure', 'blood pressure', 'hypertension',
    'heart (condition|disease|problem|attack)', 'diabet', 'surgery', 'medication', 'driv', 'in (the )?water', 'swim',
    'child', 'kids?\\b',
  ],
};
