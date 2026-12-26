// The words and phrases a user might use to ask for a section of an exercise's guide.
// Aliases match whole words. Write them in lower case, without apostrophes or hyphens.
// Order matters: a phrase taken by an earlier group is not counted again by a later one.

export type AliasGroup = {
  name: string;
  section: 'tips' | 'preparation' | 'when' | 'precautions';
  /** Shown to the user by the app itself, ahead of anything the model says. */
  message?: string;
  aliases: string[];
};

export const ALIAS_GROUPS: AliasGroup[] = [
  {
    // First, so its message wins. The app's message is the whole answer: see retrieve().
    name: 'Crisis',
    section: 'precautions',
    message: 'You\u2019re not alone. Please contact a close friend, a family member or a local help facility now. If you are in immediate danger, call your local emergency number.',
    aliases: [
      'hurt myself', 'hurting myself', 'harm myself', 'harming myself', 'self harm', 'cut myself',
      'cutting myself', 'suicide', 'suicidal', 'kill myself', 'killing myself', 'end my life',
      'ending my life', 'take my own life', 'want to die', 'wanna die', 'better off dead',
      'dont want to live', 'do not want to live',
    ],
  },
  {
    name: 'Exceptions',
    section: 'tips',
    aliases: [
      'cant breathe through my nose',
    ],
  },
  {
    name: 'Urgent',
    section: 'precautions',
    message: 'Stop the exercise and breathe normally. If this is happening now, call 999 or your local emergency number. Discuss these symptoms with your doctor before attempting any breathing exercise.',
    aliases: [
      'chest pain', 'chest hurts', 'chest tightness', 'tight chest', 'cant breathe',
      'cannot breathe', 'struggling to breathe', 'short of breath', 'passed out', 'blacked out',
      'lost consciousness', 'collapsed', 'seizure', 'having a fit',
    ],
  },
  {
    name: 'Symptoms',
    section: 'precautions',
    message: 'Stop the exercise if you feel unwell. Discuss these symptoms with your doctor before attempting any breathing exercise.',
    aliases: [
      'dizzy', 'dizziness', 'faint', 'fainting', 'pass out', 'lightheaded', 'light headed',
      'tingling', 'numb', 'makes me anxious', 'making me anxious', 'feel panicky', 'panic attack',
      'feel worse', 'feeling worse', 'makes it worse',
    ],
  },
  {
    name: 'Conditions',
    section: 'precautions',
    message: 'Speak to your doctor before attempting any breathing exercise if this applies to you.',
    aliases: [
      'epilepsy', 'epileptic', 'seizures', 'history of seizures', 'pregnant', 'pregnancy', 'asthma',
      'copd', 'heart condition', 'heart problem', 'blood pressure', 'medical condition',
      'medication', 'surgery', 'ask my doctor',
    ],
  },
  {
    name: 'Precautions',
    section: 'precautions',
    aliases: [
      'safe', 'side effects', 'driving', 'safety', 'unsafe', 'dangerous', 'danger', 'risk', 'risks',
      'warning', 'warnings', 'precaution', 'precautions', 'harmful', 'who should avoid',
      'should i avoid', 'when should i not', 'when should i stop', 'when not to', 'try again', 'drive',
      'in the car', 'swimming', 'in water', 'in the bath', 'operating machinery',
    ],
  },
  {
    name: 'Preparation',
    section: 'preparation',
    aliases: [
      'get ready', 'before i start', 'how do i sit', 'how should i sit', 'sit upright', 'eyes be closed', 'lie down', 'how do i prep', 'prepare',
      'preparation', 'prep', 'set up', 'setup', 'getting started', 'before i begin',
      'what do i need', 'position', 'posture', 'sitting', 'seated', 'lying down', 'lay down',
      'standing', 'stand up', 'on my back', 'chair', 'where do i put my hands', 'eyes closed',
      'eyes open', 'empty stomach', 'after eating',
    ],
  },
  {
    name: 'Try this when',
    section: 'when',
    aliases: [
      'when should i', 'best time', 'when to use', 'when do i use', 'when is this good',
      'what is this for', 'what does this help with', 'good for', 'time of day', 'how often',
      'morning', 'at night', 'before bed', 'cant sleep', 'before a meeting', 'stressed', 'anxious',
      'overwhelmed', 'need to focus', 'wind down',
    ],
  },
  {
    name: 'Tips',
    section: 'tips',
    aliases: [
      'advice', 'mistakes', 'too hard', 'i cant hold that long', 'tip', 'tips', 'tricks', 'hints',
      'suggestions', 'common mistakes', 'am i doing this right', 'doing it wrong', 'get better',
      'improve', 'difficult', 'struggling', 'make it easier', 'easier version', 'beginner',
      'cant hold my breath', 'hold is too long', 'running out of breath', 'too fast', 'too slow',
      'lose count', 'keep losing focus', 'mind wanders', 'through my nose', 'through my mouth',
    ],
  },
];
