export interface SpeechService {
  isRecognitionSupported(): boolean;
  isSynthesisSupported(): boolean;
  speak(text: string, lang?: string): void;
  cancelSpeech(): void;
}

// TODO: connect backend
export const localSpeechService: SpeechService = {
  isRecognitionSupported() {
    if (typeof window === "undefined") return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w['SpeechRecognition'] || w['webkitSpeechRecognition']);
  },
  isSynthesisSupported() {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  },
  speak(text, lang = "en-IN") {
    if (!this.isSynthesisSupported()) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  },
  cancelSpeech() {
    if (this.isSynthesisSupported()) window.speechSynthesis.cancel();
  },
};

export const speechService: SpeechService = localSpeechService;
