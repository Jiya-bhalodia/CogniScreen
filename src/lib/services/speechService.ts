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

function validAnalysisResult(value: unknown): value is SpeechAnalysisResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<SpeechAnalysisResult>;
  return (
    typeof result.transcript === "string" &&
    typeof result.score === "number" &&
    Number.isFinite(result.score) &&
    typeof result.feedback === "string" &&
    typeof result.word_count === "number" &&
    typeof result.unique_words === "number" &&
    (result.markers === null ||
      (typeof result.markers === "object" &&
        typeof result.markers.speech_rate === "number" &&
        typeof result.markers.long_pauses === "number" &&
        typeof result.markers.repetitions === "number" &&
        typeof result.markers.filler_words === "number" &&
        typeof result.markers.avg_pause === "number" &&
        typeof result.markers.total_pauses === "number"))
  );
}

function audioFileName(type: string) {
  const mime = type.toLowerCase().split(";")[0];
  const extension =
    mime === "audio/ogg" || mime === "application/ogg"
      ? "ogg"
      : mime === "audio/mp4" || mime === "audio/m4a"
        ? "mp4"
        : mime === "audio/wav" || mime === "audio/x-wav"
          ? "wav"
          : "webm";
  return `recording.${extension}`;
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
    if (!(input instanceof Blob) || input.size === 0)
      throw new Error("No audio was recorded. Please record again or type instead.");
    const allowedTypes = [
      "audio/webm",
      "audio/ogg",
      "application/ogg",
      "audio/mp4",
      "audio/wav",
      "audio/x-wav",
    ];
    const mime = input.type.toLowerCase().split(";")[0] ?? "";
    if (!allowedTypes.includes(mime))
      throw new Error("This audio format isn't supported. Please record again or type instead.");

    const { getSupabase } = await import("@/lib/supabase");
    const { data, error: sessionError } = await getSupabase().auth.getSession();
    if (sessionError) throw new Error("We couldn't verify your sign-in. Please sign in again.");
    const session = data.session;
    if (!session?.access_token) throw new Error("Please sign in again, then try recording.");
    const form = new FormData();
    form.set("audio", input, audioFileName(mime));
    form.set("lang", "en");
    let response: Response;
    const signal = AbortSignal.timeout(35_000);
    try {
      response = await fetch("/api/speech", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: form,
        signal,
      });
    } catch (error) {
      if (signal.aborted || (error instanceof DOMException && error.name === "TimeoutError"))
        throw new Error("Speech analysis took too long. Please try again or type instead.");
      throw new Error("The speech service could not be reached. Check your connection and try again.");
    }
    if (response.status === 401)
      throw new Error("Your session expired. Please sign in again or type instead.");
    if (response.status === 429)
      throw new Error(
        "You have reached the recording limit for this hour. Please type instead or try later.",
      );
    if (response.status === 413)
      throw new Error("This recording is too large. Please record a shorter answer or type instead.");
    let result: unknown;
    try {
      result = await response.json();
    } catch {
      if (signal.aborted)
        throw new Error("Speech analysis took too long. Please try again or type instead.");
      throw new Error("We received an unexpected response. Please try again.");
    }
    const errorMessage =
      result && typeof result === "object" && "error" in result &&
      typeof (result as { error?: unknown }).error === "string"
        ? (result as { error: string }).error
        : "";
    if (!response.ok) {
      throw new Error(
        response.status === 422 || errorMessage === "No speech detected"
          ? "No speech detected. Please try again or type instead."
          : errorMessage === "Invalid audio file"
            ? "This audio format isn't supported. Please record again or type instead."
          : response.status === 502 || response.status === 504
            ? "The speech service is temporarily unavailable. Please try again or type instead."
            : errorMessage || "Speech analysis failed. Please type instead.",
      );
    }
    if (!validAnalysisResult(result))
      throw new Error("We received an incomplete speech analysis. Please try again.");
    return result;
  },
};

export const speechService: SpeechService = localSpeechService;
