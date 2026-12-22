import { createSettingsStore } from './settingsStore';

/** Voix de l'ordinateur : `null` pour celle du navigateur. */
export const useSpeechStore = createSettingsStore<{ voice: string | null; rate: number }>('mid-2000-pc-speech-v1', { voice: null, rate: 1 });

export const canSpeak = (): boolean => typeof speechSynthesis !== 'undefined';

/** Dit un texte avec la voix choisie, en coupant la phrase en cours. */
export const speak = (text: string, language: string, { voice, rate } = useSpeechStore.getState().settings): SpeechSynthesisUtterance | null => {
  if (!canSpeak()) return null;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = rate;
  utterance.voice = speechSynthesis.getVoices().find(({ voiceURI }) => voiceURI === voice) ?? null;
  speechSynthesis.speak(utterance);
  return utterance;
};
