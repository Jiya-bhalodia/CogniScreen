import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Mic, MicOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type RecognitionResult = { 0?: { transcript?: string } };
type RecognitionEvent = { results: ArrayLike<RecognitionResult> };
type SpeechRecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onend: (() => void) | null;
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

export function SpeechInputButton({ onTranscript }: { onTranscript: (text: string) => void }) {
  const [available, setAvailable] = useState(false);
  const [listening, setListening] = useState(false);
  const recognition = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    setAvailable(Boolean(getSpeechRecognition()));
    return () => recognition.current?.stop();
  }, []);

  if (!available) return null;

  const toggle = () => {
    if (listening) {
      recognition.current?.stop();
      return;
    }
    const Constructor = getSpeechRecognition();
    if (!Constructor) return;
    const instance = new Constructor();
    instance.lang = "en-IN";
    instance.interimResults = false;
    instance.continuous = false;
    instance.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (transcript) onTranscript(transcript);
    };
    instance.onend = () => setListening(false);
    instance.onerror = () => setListening(false);
    recognition.current = instance;
    instance.start();
    setListening(true);
  };

  return (
    <Button
      type="button"
      variant="outline"
      onClick={toggle}
      aria-pressed={listening}
      aria-label={listening ? "Stop listening" : "Speak your answer"}
    >
      {listening ? <MicOff aria-hidden /> : <Mic aria-hidden />}
      <span>{listening ? "Stop listening" : "Speak"}</span>
    </Button>
  );
}

export function WordChipsField({
  value,
  onChange,
  disabled = false,
  label = "Your words",
}: {
  value: string[];
  onChange: (words: string[]) => void;
  disabled?: boolean;
  label?: string;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    if (disabled) return;
    const additions = raw
      .split(/[\s,;]+/)
      .map((word) => word.trim())
      .filter(Boolean);
    const seen = new Set(value.map((word) => word.toLocaleLowerCase()));
    const uniqueAdditions = additions.filter((word) => {
      const normalized = word.toLocaleLowerCase();
      if (seen.has(normalized)) return false;
      seen.add(normalized);
      return true;
    });
    if (uniqueAdditions.length) onChange([...value, ...uniqueAdditions]);
    setDraft("");
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  return (
    <div className="space-y-3">
      <label htmlFor={id} className="text-base font-medium">
        {label}
      </label>
      <div className="flex flex-wrap gap-3">
        <Input
          id={id}
          value={draft}
          disabled={disabled}
          onChange={(event) =>
            event.target.value.endsWith(",")
              ? add(event.target.value)
              : setDraft(event.target.value)
          }
          onKeyDown={onKeyDown}
          onBlur={() => draft && add(draft)}
          autoComplete="off"
          aria-describedby={`${id}-count`}
          className="h-14 min-w-0 flex-1 text-lg"
        />
        {!disabled && <SpeechInputButton onTranscript={add} />}
      </div>
      <ul className="flex flex-wrap gap-2" aria-label="Words added">
        {value.map((word) => (
          <li
            key={word}
            className="inline-flex items-center gap-1 rounded-full bg-secondary py-1.5 pl-4 pr-1.5 text-base text-secondary-foreground"
          >
            {word}
            {!disabled && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onChange(value.filter((item) => item !== word))}
                aria-label={`Remove ${word}`}
              >
                <X aria-hidden />
              </Button>
            )}
          </li>
        ))}
      </ul>
      <p id={`${id}-count`} className="text-sm text-muted-foreground" aria-live="polite">
        {value.length} {value.length === 1 ? "word" : "words"}
      </p>
    </div>
  );
}

export function TimerRing({
  seconds,
  running,
  onDone,
}: {
  seconds: number;
  running: boolean;
  onDone: () => void;
}) {
  const [remaining, setRemaining] = useState(seconds);
  const onDoneRef = useRef(onDone);
  const finished = useRef(false);
  onDoneRef.current = onDone;

  useEffect(() => {
    if (!running || remaining <= 0) return;
    const timer = window.setTimeout(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [remaining, running]);

  useEffect(() => {
    if (remaining === 0 && !finished.current) {
      finished.current = true;
      onDoneRef.current();
    }
  }, [remaining]);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const minuteText = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;

  return (
    <div
      className="inline-grid place-items-center"
      role="timer"
      aria-label={`Time left: ${Math.floor(remaining / 60)} minutes ${remaining % 60} seconds`}
    >
      <svg width="120" height="120" viewBox="0 0 100 100" className="-rotate-90" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          className="text-muted"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - remaining / seconds)}
          className="text-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span
        className="col-start-1 row-start-1 font-display text-2xl font-semibold tabular-nums"
        aria-hidden="true"
      >
        {minuteText}
      </span>
    </div>
  );
}
