// The words and phrases a user might use to ask for each section of an exercise's guide.
// They match whole words. Write them in lower case, without apostrophes or hyphens.
// Precautions comes first: its phrases are not counted again for another section.
export const SECTION_ALIASES: Record<string, string[]> = {
  // Precautions
  precautions: [
    'safe', 'side effects', 'dizzy', 'faint', 'epilepsy', 'pregnant', 'driving', 'safety', 'unsafe',
    'dangerous', 'danger', 'risk', 'risks', 'warning', 'warnings', 'precaution', 'precautions',
    'harmful', 'who should avoid', 'should i avoid', 'when should i not', 'when should i stop',
    'when not to', 'makes me anxious', 'making me anxious', 'feel worse', 'feeling worse',
    'makes it worse', 'feel panicky', 'panic attack', 'dizziness', 'lightheaded', 'light headed',
    'fainting', 'pass out', 'tingling', 'numb', 'epileptic', 'seizures', 'history of seizures',
    'pregnancy', 'asthma', 'copd', 'heart condition', 'heart problem', 'blood pressure',
    'medical condition', 'medication', 'surgery', 'ask my doctor', 'drive', 'in the car',
    'swimming', 'in water', 'in the bath', 'operating machinery',
  ],
  // Preparation
  preparation: [
    'get ready', 'before i start', 'how do i sit', 'lie down', 'how do i prep', 'prepare',
    'preparation', 'prep', 'set up', 'setup', 'getting started', 'before i begin', 'what do i need',
    'position', 'posture', 'sitting', 'seated', 'lying down', 'lay down', 'standing', 'stand up',
    'on my back', 'chair', 'where do i put my hands', 'eyes closed', 'eyes open', 'empty stomach',
    'after eating',
  ],
  // Try this when
  when: [
    'when should i', 'best time', 'when to use', 'when do i use', 'when is this good',
    'what is this for', 'what does this help with', 'good for', 'time of day', 'how often',
    'morning', 'at night', 'before bed', 'cant sleep', 'before a meeting', 'stressed', 'anxious',
    'overwhelmed', 'need to focus', 'wind down',
  ],
  // Tips
  tips: [
    'advice', 'mistakes', 'too hard', 'i cant hold that long', 'tip', 'tips', 'tricks', 'hints',
    'suggestions', 'common mistakes', 'am i doing this right', 'doing it wrong', 'get better',
    'improve', 'difficult', 'struggling', 'make it easier', 'easier version', 'beginner',
    'cant hold my breath', 'hold is too long', 'running out of breath', 'too fast', 'too slow',
    'lose count', 'keep losing focus', 'mind wanders', 'through my nose', 'through my mouth',
    'cant breathe through my nose',
  ],
};
