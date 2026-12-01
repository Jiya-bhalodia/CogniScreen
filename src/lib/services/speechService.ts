export interface SpeechMarkers {
  speech_rate: number;
  long_pauses: number;
  repetitions: number;
  filler_words: number;
  avg_pause: number;
  total_pauses: number;
}

export interface SpeechAnalysisResult {
  transcript: string;
  score: number;
  feedback: string;
  word_count: number;
  unique_words: number;
  markers: SpeechMarkers | null;
}

export interface SpeechService {
  isRecognitionSupported(): boolean;
  isSynthesisSupported(): boolean;
  speak(text: string, lang?: string): void;
  cancelSpeech(): void;
  analyze(input: Blob | string): Promise<SpeechAnalysisResult>;
}

function analyseTypedText(text: string): SpeechAnalysisResult {
  const words = text
    .toLocaleLowerCase()
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean);
  const word_count = words.length;
  const unique_words = new Set(words).size;
  const sentences = text
    .split(/[.!?]+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean).length;
  const lengthPoints = word_count >= 50 ? 30 : word_count >= 30 ? 20 : word_count >= 15 ? 10 : 0;
  const varietyPoints = word_count ? Math.round((unique_words / word_count) * 40) : 0;
  const sentencePoints = sentences >= 5 ? 30 : sentences * 6;
  const score = Math.min(100, lengthPoints + varietyPoints + sentencePoints);
  const feedback =
    word_count >= 30
      ? "A good, detailed response."
      : "A short response. A little more detail can help.";

  return {
    transcript: text,
    score,
    feedback,
    word_count,
    unique_words,
    markers: null,
  };
}

// TODO: connect backend
export const localSpeechService: SpeechService = {
  isRecognitionSupported() {
    if (typeof window === "undefined") return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w["SpeechRecognition"] || w["webkitSpeechRecognition"]);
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
  async analyze(input) {
    if (typeof input === "string") return analyseTypedText(input);

    // TODO: replace with POST /speech (speech-to-text with word timestamps)
    return {
      transcript: "",
      score: 0,
      feedback: "Your recording is ready.",
      word_count: 0,
      unique_words: 0,
      markers: {
        speech_rate: 0,
        long_pauses: 0,
        repetitions: 0,
        filler_words: 0,
        avg_pause: 0,
        total_pauses: 0,
      },
    };
  },
};

export const speechService: SpeechService = localSpeechService;
