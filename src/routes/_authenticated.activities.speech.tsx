import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  Clock3,
  Gauge,
  List,
  LoaderCircle,
  MessageCircle,
  Mic,
  MicOff,
  Pause,
  Repeat2,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  QuestionCard,
  ReadAloudButton,
  SpeechInputButton,
  StepProgress,
} from "@/components/activities";
import { sessionStore, useActivitySession } from "@/lib/activity-session";
import { getSupabase } from "@/lib/supabase";
import { speechService } from "@/lib/services";
import type { SpeechAnalysisResult, SpeechMarkers } from "@/lib/services/speechService";

const prompts = [
  "Describe what you did yesterday morning in as much detail as possible.",
  "Tell me about your favourite meal and how it is prepared.",
  "Describe a memorable journey or trip you have taken.",
  "Talk about your daily routine, from morning to evening.",
  "Describe someone important in your life and why they matter to you.",
];
const defaultPrompt =
  prompts[0] ?? "Describe what you did yesterday morning in as much detail as possible.";

type RecorderStatus = "Ready" | "Listening" | "Analysing" | "Done";

export const Route = createFileRoute("/_authenticated/activities/speech")({
  head: () => ({
    meta: [
      { title: "Speaking — Cogniscreen" },
      { name: "description", content: "Step 3: speak about a familiar topic." },
      { property: "og:title", content: "Speaking — Cogniscreen" },
      { property: "og:description", content: "Step 3: speak about a familiar topic." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SpeechPage,
});

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function countWords(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function StatCard({
  label,
  value,
  suffix,
  success = false,
}: {
  label: string;
  value: string | number;
  suffix?: string;
  success?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface-raised p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd
        className={`mt-1 font-display text-2xl font-semibold tabular-nums ${success ? "text-success" : "text-foreground"}`}
      >
        {value}
        {suffix && <span className="ml-1 text-base text-muted-foreground">{suffix}</span>}
      </dd>
    </div>
  );
}

function MarkerCard({
  label,
  value,
  suffix,
  icon: Icon,
  warning,
}: {
  label: string;
  value: number;
  suffix?: string | undefined;
  icon: typeof Activity;
  warning: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 ${warning ? "border-border bg-secondary text-secondary-foreground" : "border-success/25 bg-success/10 text-success"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <dt className="text-sm">{label}</dt>
        <Icon className="size-5 shrink-0" aria-hidden="true" />
      </div>
      <dd className="mt-2 font-display text-xl font-semibold tabular-nums">
        {value}
        {suffix && <span className="ml-1 text-sm font-medium">{suffix}</span>}
      </dd>
    </div>
  );
}

function SpeechResultView({
  result,
  onRecordAgain,
  onContinue,
}: {
  result: SpeechAnalysisResult;
  onRecordAgain: () => void;
  onContinue: () => void;
}) {
  const markers = result.markers;
  const markerItems: {
    key: keyof SpeechMarkers;
    label: string;
    suffix?: string;
    icon: typeof Activity;
    warning: (value: number) => boolean;
  }[] = [
    {
      key: "speech_rate",
      label: "Speech rate",
      suffix: "wpm",
      icon: Gauge,
      warning: (value) => value < 110,
    },
    { key: "long_pauses", label: "Long pauses", icon: Pause, warning: (value) => value >= 1 },
    { key: "repetitions", label: "Repetitions", icon: Repeat2, warning: (value) => value >= 2 },
    {
      key: "filler_words",
      label: "Filler words",
      icon: MessageCircle,
      warning: (value) => value >= 5,
    },
    {
      key: "avg_pause",
      label: "Average pause",
      suffix: "s",
      icon: Clock3,
      warning: (value) => value > 1.5,
    },
    { key: "total_pauses", label: "Total pauses", icon: List, warning: () => false },
  ];

  return (
    <section
      className="space-y-6 rounded-3xl border border-border bg-surface p-6 shadow-soft md:p-10"
      aria-labelledby="speech-results-heading"
    >
      <div>
        <p className="text-sm font-medium text-muted-foreground">Your speaking results</p>
        <h2
          id="speech-results-heading"
          className="mt-2 font-display text-2xl font-semibold tracking-tight md:text-3xl"
        >
          Here is a clear look at your response
        </h2>
      </div>
      <div className="rounded-2xl border border-border bg-primary-soft p-5">
        <p className="text-sm font-medium text-muted-foreground">Transcript</p>
        <p className="mt-2 whitespace-pre-wrap text-lg leading-relaxed">
          {result.transcript || "No transcript was captured."}
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-primary-soft p-5">
        <p className="text-sm font-medium text-muted-foreground">Feedback</p>
        <p className="mt-2 text-lg">{result.feedback}</p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Words" value={result.word_count} />
        <StatCard label="Unique words" value={result.unique_words} />
        <StatCard label="Score" value={result.score} suffix="%" success />
      </dl>
      {markers !== null && (
        <div className="space-y-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Recording markers</p>
            <h3 className="mt-1 font-display text-xl font-semibold">How the speech sounded</h3>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {markerItems.map((item) => {
              const value = markers[item.key];
              return (
                <MarkerCard
                  key={item.key}
                  label={item.label}
                  value={value}
                  suffix={item.suffix}
                  icon={item.icon}
                  warning={item.warning(value)}
                />
              );
            })}
          </dl>
          <p className="text-sm text-muted-foreground">
            These describe how the speech sounded in this recording. They are not a diagnosis.
          </p>
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-6">
        <Button type="button" variant="outline" onClick={onRecordAgain}>
          Record again
        </Button>
        <Button type="button" size="lg" onClick={onContinue}>
          Continue
        </Button>
      </div>
    </section>
  );
}

function SpeechPage() {
  const navigate = useNavigate();
  const [session, setSession] = useActivitySession();
  const [status, setStatus] = useState<RecorderStatus>(session.speechResult ? "Done" : "Ready");
  const [elapsed, setElapsed] = useState(0);
  const [typedAnswer, setTypedAnswer] = useState(session.speechResult?.transcript ?? "");
  const [showTyped, setShowTyped] = useState(false);
  const [recordingAvailable, setRecordingAvailable] = useState(true);
  const [speechConsent, setSpeechConsent] = useState(false);
  const [error, setError] = useState("");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordingBlobRef = useRef<Blob | null>(null);
  const transcriptRef = useRef("");
  const elapsedRef = useRef(0);
  const analysisInProgressRef = useRef(false);
  const unmountedRef = useRef(false);

  useEffect(() => {
    void (async () => {
      try {
        const {
          data: { user },
        } = await getSupabase().auth.getUser();
        if (!user) return;
        const { data } = await getSupabase()
          .from("profiles")
          .select("preferences")
          .eq("id", user.id)
          .maybeSingle();
        setSpeechConsent(data?.preferences?.speech_processing_consent === true);
      } catch {
        setSpeechConsent(false);
      }
    })();
  }, []);
  const allowSpeech = async (checked: boolean) => {
    setSpeechConsent(checked);
    try {
      const {
        data: { user },
      } = await getSupabase().auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const { data, error: readError } = await getSupabase()
        .from("profiles")
        .select("preferences")
        .eq("id", user.id)
        .single();
      if (readError) throw readError;
      const { error } = await getSupabase()
        .from("profiles")
        .update({
          preferences: { ...(data.preferences ?? {}), speech_processing_consent: checked },
        })
        .eq("id", user.id);
      if (error) throw error;
    } catch {
      setSpeechConsent(!checked);
      setError("We couldn't save your consent. Please try again.");
    }
  };
  useEffect(() => {
    if (!session.speechPrompt) {
      const prompt = prompts[Math.floor(Math.random() * prompts.length)] ?? defaultPrompt;
      setSession({ speechPrompt: prompt });
    }
  }, [session.speechPrompt, setSession]);

  useEffect(() => {
    const canRecord =
      typeof window !== "undefined" &&
      "MediaRecorder" in window &&
      Boolean(navigator.mediaDevices?.getUserMedia);
    setRecordingAvailable(canRecord);
    unmountedRef.current = false;
    if (!canRecord) {
      setShowTyped(true);
      setError("We couldn't use the microphone. You can type your answer instead.");
    }
    return () => {
      unmountedRef.current = true;
      recorderRef.current?.stop();
      recognitionRef.current?.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    if (status !== "Listening") return;
    const timer = window.setInterval(() => {
      setElapsed((value) => {
        const next = value + 1;
        elapsedRef.current = next;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const clearStoredAnswer = () => {
    const current = sessionStore.get();
    if (current.speechResult || current.scores.speech !== null) {
      setSession({
        speechResult: null,
        speechSkipped: false,
        scores: { ...current.scores, speech: null },
      });
    }
  };

  const analyseAnswer = async (input: Blob | string) => {
    if (unmountedRef.current || analysisInProgressRef.current) return;
    if (typeof input !== "string" && input.size === 0) {
      setError("No audio was recorded. Please record again or type instead.");
      setStatus("Ready");
      setShowTyped(true);
      return;
    }
    analysisInProgressRef.current = true;
    setError("");
    setStatus("Analysing");
    try {
      const result = await speechService.analyze(input);
      if (unmountedRef.current) return;
      setSession({
        speechResult: result,
        speechSkipped: false,
        scores: { ...sessionStore.get().scores, speech: result.score },
      });
      setTypedAnswer(result.transcript);
      setStatus("Done");
    } catch (cause) {
      if (unmountedRef.current) return;
      setError(cause instanceof Error ? cause.message : "Speech analysis failed. Please try again.");
      setStatus("Ready");
      if (typeof input !== "string") recordingBlobRef.current = input;
    } finally {
      analysisInProgressRef.current = false;
      if (!unmountedRef.current && status === "Analysing") setStatus("Ready");
    }
  };

  const finishRecording = () => {
    const recorder = recorderRef.current;
    if (!recorder) return;
    setStatus("Analysing");
    recognitionRef.current?.stop();
    if (recorder.state !== "inactive") recorder.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const startRecording = async () => {
    if (!speechConsent) {
      setError("Please read and accept the recording notice before recording, or type instead.");
      setShowTyped(true);
      return;
    }
    if (!recordingAvailable) {
      setShowTyped(true);
      return;
    }
    try {
      clearStoredAnswer();
      setTypedAnswer("");
      setError("");
      setElapsed(0);
      elapsedRef.current = 0;
      transcriptRef.current = "";
      chunksRef.current = [];
      recordingBlobRef.current = null;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      const supportedType = preferredTypes.find((type) => MediaRecorder.isTypeSupported?.(type));
      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);
      streamRef.current = stream;
      recorderRef.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        if (unmountedRef.current) return;
        const audio = new Blob(chunksRef.current, {
          type: recorder.mimeType || chunksRef.current[0]?.type || "",
        });
        recordingBlobRef.current = audio;
        if (!audio.size) {
          setError("No audio was captured. Please check your microphone and record again, or type instead.");
          setStatus("Ready");
          setShowTyped(true);
          return;
        }
        void analyseAnswer(audio);
      };

      const Constructor = getSpeechRecognition();
      if (Constructor) {
        const recognition = new Constructor();
        recognition.lang = "en-IN";
        recognition.interimResults = false;
        recognition.continuous = true;
        recognition.onresult = (event) => {
          transcriptRef.current = Array.from(event.results)
            .map((result) => result[0]?.transcript ?? "")
            .join(" ")
            .trim();
        };
        recognition.onerror = () => undefined;
        recognitionRef.current = recognition;
        recognition.start();
      }
      recorder.start();
      setStatus("Listening");
    } catch (cause) {
      setRecordingAvailable(false);
      setShowTyped(true);
      setStatus("Ready");
      setError(
        cause instanceof DOMException && cause.name === "NotAllowedError"
          ? "Microphone access was denied. Allow microphone access in your browser settings, or type instead."
          : cause instanceof DOMException && cause.name === "NotSupportedError"
            ? "This browser doesn't support a recording format we can use. You can type instead."
            : "We couldn't start the microphone. Please check your microphone or type instead.",
      );
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const toggleRecording = () => {
    if (status === "Listening") finishRecording();
    else if (status === "Ready" || status === "Done") void startRecording();
  };

  const updateTypedAnswer = (value: string) => {
    clearStoredAnswer();
    setTypedAnswer(value);
    setStatus("Ready");
  };

  const analyseTypedAnswer = () => {
    if (countWords(typedAnswer) < 5) return;
    void analyseAnswer(typedAnswer);
  };

  const recordAgain = () => {
    clearStoredAnswer();
    setStatus("Ready");
    setElapsed(0);
    elapsedRef.current = 0;
    transcriptRef.current = "";
    recordingBlobRef.current = null;
    setTypedAnswer("");
    setError("");
  };

  const skip = () => {
    setSession({
      speechResult: null,
      speechSkipped: true,
      scores: { ...sessionStore.get().scores, speech: null },
    });
    navigate({ to: "/activities/delayed-recall" });
  };

  const prompt = session.speechPrompt ?? defaultPrompt;
  const wordCount = countWords(typedAnswer);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <StepProgress step={3} label="Speaking" />
      <QuestionCard eyebrow="Speak about this" question={prompt}>
        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface-raised px-4 py-3">
            <p className="text-muted-foreground">Aim for about 30 seconds. Speak naturally.</p>
            <ReadAloudButton text={prompt} />
          </div>

          {!speechConsent && (
            <div className="rounded-2xl border border-border bg-secondary/50 p-4 text-sm">
              <p>
                Your recording is sent securely to our speech service (Groq) to be turned into text
                and measured. We don't keep the audio.
              </p>
              <label className="mt-3 flex items-start gap-2">
                <input
                  type="checkbox"
                  required
                  checked={speechConsent}
                  onChange={(e) => void allowSpeech(e.target.checked)}
                />
                <span>I understand and consent to processing this recording.</span>
              </label>
            </div>
          )}
          <div className="flex flex-col items-center gap-5">
            <div className="flex items-center gap-3" aria-live="polite">
              <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
                {status === "Analysing" && (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                )}
                {status === "Analysing" ? "Analysing your speech…" : status}
              </span>
              <span
                className="font-display text-2xl font-semibold tabular-nums"
                aria-label={`Recording time ${formatDuration(elapsed)}`}
              >
                {formatDuration(elapsed)}
              </span>
            </div>
            <button
              type="button"
              className="grid size-32 place-items-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={toggleRecording}
              disabled={status === "Analysing"}
              aria-pressed={status === "Listening"}
              aria-label={status === "Listening" ? "Stop recording" : "Start recording"}
            >
              {status === "Listening" ? (
                <MicOff className="size-10" aria-hidden="true" />
              ) : (
                <Mic className="size-10" aria-hidden="true" />
              )}
            </button>
            <div
              className="flex h-8 items-center gap-1"
              aria-label={status === "Listening" ? "Audio waveform" : "Audio waveform inactive"}
              role="img"
            >
              {[18, 30, 42, 26, 36, 22, 44, 28, 38, 20, 32].map((height, index) => (
                <span
                  key={index}
                  className={`w-1.5 rounded-full bg-primary/70 motion-safe:animate-pulse ${status !== "Listening" ? "opacity-35" : ""}`}
                  style={{ height: `${height}px`, animationDelay: `${index * 70}ms` }}
                />
              ))}
            </div>
          </div>

          {error && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-secondary px-4 py-3 text-muted-foreground" role="alert">
              <p>{error}</p>
              {recordingBlobRef.current?.size ? (
                <Button type="button" variant="outline" disabled={status === "Analysing"} onClick={() => void analyseAnswer(recordingBlobRef.current!)}>
                  Retry analysis
                </Button>
              ) : null}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            {!session.speechResult && status === "Done" && (
              <Button type="button" variant="outline" onClick={recordAgain}>
                Record again
              </Button>
            )}
            <Button type="button" variant="link" onClick={() => setShowTyped((value) => !value)}>
              {showTyped ? "Hide typed answer" : "Type instead"}
            </Button>
          </div>

          {showTyped && (
            <div className="space-y-3 rounded-2xl border border-border bg-surface-raised p-4">
              <label htmlFor="typed-speaking-answer" className="font-medium">
                Your answer
              </label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <Textarea
                  id="typed-speaking-answer"
                  value={typedAnswer}
                  onChange={(event) => updateTypedAnswer(event.target.value)}
                  className="min-h-36 flex-1 text-lg"
                />
                <SpeechInputButton
                  onTranscript={(text) => updateTypedAnswer(`${typedAnswer} ${text}`.trim())}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {wordCount} {wordCount === 1 ? "word" : "words"} · at least 5 words
                </p>
                <Button
                  type="button"
                  size="lg"
                  onClick={analyseTypedAnswer}
                  disabled={wordCount < 5 || status === "Analysing"}
                >
                  Analyse
                </Button>
              </div>
            </div>
          )}

          {!session.speechResult && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
              <Button type="button" variant="link" onClick={skip}>
                Skip this step
              </Button>
              <Button
                type="button"
                size="lg"
                onClick={() => navigate({ to: "/activities/delayed-recall" })}
                disabled={status !== "Done"}
              >
                Continue
              </Button>
            </div>
          )}
        </div>
      </QuestionCard>
      {session.speechResult && (
        <SpeechResultView
          result={session.speechResult}
          onRecordAgain={recordAgain}
          onContinue={() => navigate({ to: "/activities/delayed-recall" })}
        />
      )}
    </div>
  );
}

type RecognitionResult = { 0?: { transcript?: string } };
type RecognitionEvent = { results: ArrayLike<RecognitionResult> };
type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognition(): SpeechRecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const speechWindow = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
}
